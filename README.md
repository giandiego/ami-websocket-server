# Asterisk Dialer API

Solución de marcación automática sobre Asterisk AMI, construida con Fastify. Gestiona campañas, origina llamadas a anexos internos mediante canales `Local`, enruta llamadas a colas, y expone API REST y WebSocket para monitoreo en tiempo real.

## Resumen
- Campañas con métricas y estados de leads (`pending`, `dialing`, `answered`, `failed`, etc.).
- Consulta de disponibilidad de agentes vía `QueueStatus` y cálculo de ratio de marcación.
- Originate hacia anexos internos con `Local/<exten>@anexos-dialer/n` y contexto post-answer `dialer-queue`.
- Variables AMI enviadas como objeto y con prefijo `__` para herencia entre patas del canal Local.
- API para crear, actualizar, eliminar campañas; cargar leads; iniciar/detener; listar colas, endpoints y agentes.
- WebSocket para eventos AMI en tiempo real.

## Requisitos
- Asterisk con AMI habilitado (`/etc/asterisk/manager.conf`).
- Node.js 18+.
- pnpm o npm.

## Instalación
```bash
pnpm install
pnpm dev
# o
pnpm start
```
Servidor por defecto en `http://localhost:3000`.

## Variables de entorno
Crear `.env` (ver `IADOCS/INSTALACION.md`):
```
PORT=3000
HOST=0.0.0.0
LOG_LEVEL=info
AMI_HOST=localhost
AMI_PORT=5038
AMI_USER=admin
AMI_PASSWORD=secret
API_PREFIX=/api
ENABLE_DOCS=true
DIALER_LOOP_MS=1000
# Opcionales para contexto post-answer
DIALER_CONTEXT=dialer-queue
DIALER_EXTEN=s
```

## Dialplan requerido
Ejemplo mínimo en `IADOCS/extensions.conf`:
```
[anexos-dialer]
exten => _X.,1,NoOp(=== LLAMADA DESDE DIALER AL ANEXO ${EXTEN} ===)
same => n,Set(TIMEOUT=${IF($["${__DIAL_TIMEOUT_SEC}" != ""]?${__DIAL_TIMEOUT_SEC}:30)})
same => n,Dial(PJSIP/${EXTEN},${TIMEOUT})
same => n,Hangup()

[dialer-queue]
exten => s,1,NoOp(=== INGRESO A COLA ${QUEUE_NAME} DESDE DIALER, CAMPAIGN_ID=${CAMPAIGN_ID} ===)
; Fallback si no llega QUEUE_NAME: usa DEFAULT_QUEUE o 'cola-ventas'
same => n,Set(QN=${QUEUE_NAME})
same => n,ExecIf($["${QN}" = ""]?Set(QN=${IF($["${DEFAULT_QUEUE}" != ""]?${DEFAULT_QUEUE}:cola-ventas)}))
same => n,Queue(${QN},rtT)
same => n,Hangup()
```
Notas:
- Si prefieres `[anexos-internos]`, ajusta el canal `Local/<exten>@anexos-internos/n` en `src/services/dialer.service.js`.
- Usa `asterisk -rx "dialplan reload"` tras cambios.

## Flujo de llamadas
1. El dialer consulta `QueueStatus` para contar agentes disponibles (no pausados, no en llamada, `status === 1`).
2. Calcula `allowedDials = floor(available * ratio)` y compara con `currentActive`.
3. Selecciona `pending` evitando duplicar el mismo `number` si ya hay un lead en `dialing/ringing`.
4. Origina `Local/<number>@anexos-dialer/n` y envía variables heredables con prefijo `__`.
5. Al responder el anexo, `Local/...;2` ejecuta `dialer-queue` y encola al `QUEUE_NAME`.

## Variables AMI (Originate)
Se envían como objeto y con nombres heredables:
```
{
  __CAMPAIGN_ID: "1",
  __LEAD_ID: "1-1",
  __QUEUE_NAME: "cola-ventas",
  __ACCOUNT_CODE: "DIALER-VENTAS",
  __DIAL_TIMEOUT_SEC: 30
}
```
En Asterisk aparecen como múltiples `Variable: __KEY=value`. En el dialplan puedes referenciarlas como `${CAMPAIGN_ID}`, `${QUEUE_NAME}`, etc.

## API principal
- `GET /api/queues` y `GET /api/queues/:name`.
- `GET /api/endpoints` y `GET /api/endpoints/:name`.
- `GET /api/agents`, `POST /api/agents/login`, `POST /api/agents/logout`, `POST /api/agents/:interface/pause`.
- Campañas:
  - `GET /api/dialer/campaigns` listar.
  - `POST /api/dialer/campaigns` crear: `{ name, queueName, ratio, dialTimeout, callerId, context, exten, priority, accountCode }`.
  - `PATCH /api/dialer/campaigns/:id` actualizar campos permitidos.
  - `DELETE /api/dialer/campaigns/:id` eliminar.
  - `POST /api/dialer/campaigns/:id/leads` cargar leads: `[{ number, name }]`.
  - `POST /api/dialer/campaigns/:id/start` iniciar.
  - `POST /api/dialer/campaigns/:id/stop` detener.
  - `GET /api/dialer/campaigns/:id` estado + métricas.

## Ejemplos rápidos (PowerShell)
- Crear campaña:
```powershell
$body = @{ name='campana-ventas'; queueName='cola-ventas'; ratio=1; dialTimeout=30000; callerId='Ventas <1000>' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/dialer/campaigns' -Body $body -ContentType 'application/json'
```
- Cargar leads:
```powershell
$leads = @{ leads = @(@{number='1003';name='Cliente'}, @{number='1002';name='Maria'}) } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/dialer/campaigns/1/leads' -Body $leads -ContentType 'application/json'
```
- Iniciar / Detener:
```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/dialer/campaigns/1/start' -ContentType 'application/json'
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/dialer/campaigns/1/stop' -ContentType 'application/json'
```
- Actualizar / Eliminar:
```powershell
$upd = @{ ratio=1; dialTimeout=20000; callerId='Ventas <1000>'; context='dialer-queue' } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri 'http://localhost:3000/api/dialer/campaigns/1' -Body $upd -ContentType 'application/json'
Invoke-RestMethod -Method Delete -Uri 'http://localhost:3000/api/dialer/campaigns/1'
```

## WebSocket
- `ws://localhost:3000/ws/events` emite eventos AMI en tiempo real. Puedes abrir `index.html` para verlos.

## Concurrencia y ratio
- `ratio`: multiplicador de agentes disponibles para determinar cuántas marcaciones paralelas realizar.
- Protección contra doble marcado: se evita seleccionar un lead `pending` cuyo `number` ya esté en `dialing/ringing`.
- Registro activo anticipado: se registra el lead en `active` antes del `Originate` para que el loop no lo duplique.

## Troubleshooting
- `Unsupported Media Type`: usa `-ContentType 'application/json'` en PowerShell.
- Variables no visibles en `dialer-queue`: confirma que el Originate envía `variable` como objeto y que los nombres tienen prefijo `__`. Verifica el canal `Local/.../n`.
- `Queue(''...)`: define `QUEUE_NAME` o usa `DEFAULT_QUEUE` en el dialplan.
- No hay agentes: revisa `GET /api/agents` y estado `available` (`status === 1`, `paused === false`, `incall === 0`).

## Notas de implementación
- Canal Local usa `anexos-dialer` por defecto. Si tu entorno usa otro contexto, ajusta en `src/services/dialer.service.js` o agrega una variable de entorno para parametrizarlo.
- Las métricas de campaña se derivan del estado de los leads y eventos AMI (`Newchannel`, `DialBegin`, `Bridge`, `Hangup`).
- El `accountcode` puede setearse vía variable `__ACCOUNT_CODE` y opcionalmente con `CHANNEL(accountcode)` en el dialplan.

## Documentación interactiva
- Revisa `http://localhost:3000/docs` si `ENABLE_DOCS=true`.