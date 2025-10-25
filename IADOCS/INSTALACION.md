# 🚀 Guía de Instalación - Asterisk Dialer API

## Paso 1: Instalar Dependencias Nuevas

```bash
# Documentación automática
pnpm add @fastify/swagger @scalar/fastify-api-reference

# Plugin wrapper
pnpm add fastify-plugin
```

## Paso 2: Actualizar package.json

Tu `package.json` debe quedar así:

```json
{
  "name": "ami-websocket-server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "start": "node src/server.js",
    "test": "node --test tests/**/*.test.js"
  },
  "dependencies": {
    "fastify": "^5.2.0",
    "@fastify/websocket": "^11.2.0",
    "@fastify/cors": "^10.0.1",
    "@fastify/swagger": "^9.3.0",
    "@scalar/fastify-api-reference": "^1.25.96",
    "asterisk-manager": "^0.1.16",
    "fastify-plugin": "^5.0.1"
  }
}
```

## Paso 3: Crear Estructura de Carpetas

```bash
mkdir -p src/schemas
mkdir -p src/services
mkdir -p src/routes/agents
mkdir -p src/routes/queues
mkdir -p tests/routes
```

## Paso 4: Mover Archivos

Copia los archivos que te generé a las siguientes ubicaciones:

### Plugins
```
ami-actions.js           → src/plugins/ami-actions.js
swagger-plugin.js        → src/plugins/swagger.js
```

### Schemas
```
agent.schema.js          → src/schemas/agent.schema.js
```

### Services
```
agent.service.js         → src/services/agent.service.js
```

### Routes
```
agents-routes.js         → src/routes/agents/index.js
```

### App
```
app-updated.js           → src/app.js  (reemplaza el actual)
```

## Paso 5: Actualizar .env

Asegúrate de tener estas variables:

```env
# Server
PORT=3000
HOST=0.0.0.0
LOG_LEVEL=info
NODE_ENV=development

# CORS
CORS_ORIGIN=*

# Asterisk AMI
AMI_HOST=localhost
AMI_PORT=5038
AMI_USER=admin
AMI_PASSWORD=secret

# API
API_PREFIX=/api

# Documentación
ENABLE_DOCS=true
```

## Paso 6: Instalar y Probar

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor
pnpm dev
```

Deberías ver:

```
==================================================
🚀 Asterisk Dialer API iniciado correctamente
==================================================
📡 AMI conectado: Sí
📚 Documentación: http://localhost:3000/docs
⚡ WebSocket: ws://localhost:3000/ws/events
🔧 API Base: http://localhost:3000/api
==================================================
```

## Paso 7: Probar Endpoints

### 1. Ver documentación
```
http://localhost:3000/docs
```

### 2. Listar agentes
```bash
curl http://localhost:3000/api/agents
```

### 3. Login de agente
```bash
curl -X POST http://localhost:3000/api/agents/login \
  -H "Content-Type: application/json" \
  -d '{
    "interface": "PJSIP/1002",
    "queue": "cola-ventas"
  }'
```

### 4. Pausar agente
```bash
curl -X POST "http://localhost:3000/api/agents/PJSIP%2F1002/pause" \
  -H "Content-Type: application/json" \
  -d '{
    "queue": "cola-ventas",
    "paused": true,
    "reason": "Break"
  }'
```

## Paso 8: Ver Eventos en Tiempo Real

Abre tu `index.html` en el navegador y deberías ver:
- ✅ Conexión WebSocket exitosa
- 📊 Eventos AMI llegando en tiempo real
- 📈 Estadísticas actualizándose

## 🐛 Troubleshooting

### Error: Cannot find module 'fastify-plugin'
```bash
pnpm add fastify-plugin
```

### Error: AMI no está conectado
Verifica:
1. Asterisk está corriendo: `asterisk -rx "core show version"`
2. AMI está habilitado en `/etc/asterisk/manager.conf`
3. Credenciales correctas en `.env`

### Error: Module not found
Verifica que todos los archivos estén en la ubicación correcta según el paso 4.

### WebSocket no conecta
1. Verifica que el servidor esté corriendo
2. Revisa la consola del navegador (F12)
3. Asegúrate de usar `ws://` y no `wss://`

## 📝 Próximos Pasos

Ahora que tienes la base funcionando:

1. ✅ Implementa las rutas de colas (`src/routes/queues/index.js`)
2. ✅ Implementa las rutas de endpoints PJSIP
3. ✅ Implementa las rutas de campañas
4. ✅ Añade tests
5. ✅ Añade autenticación JWT

## 🎯 Verificación Final

Checklist de que todo está funcionando:

- [ ] Servidor inicia sin errores
- [ ] AMI conecta a Asterisk
- [ ] Documentación accesible en /docs
- [ ] WebSocket conecta correctamente
- [ ] Endpoint GET /api/agents funciona
- [ ] Endpoint POST /api/agents/login funciona
- [ ] Eventos AMI se ven en el HTML monitor

## 💡 Tips

1. **Hot Reload**: Con `--watch` cualquier cambio se refleja automáticamente
2. **Logs**: Usa `LOG_LEVEL=debug` para más detalle
3. **Docs**: La documentación se genera automáticamente de los schemas
4. **Testing**: Usa `curl` o la interfaz de Scalar en `/docs` para probar

## 📚 Recursos

- [Documentación Fastify](https://fastify.dev)
- [Documentación Scalar](https://scalar.com)
- [Asterisk AMI Reference](https://wiki.asterisk.org/wiki/display/AST/Asterisk+Manager+Interface)
- [JSON Schema](https://json-schema.org)

---

¿Problemas? Revisa:
1. Los logs del servidor
2. La consola del navegador
3. El archivo DIALER_API_ROADMAP.md

¡Éxito! 🎉
