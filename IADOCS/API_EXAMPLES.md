# 📖 Ejemplos de Uso - Asterisk Dialer API

Este documento contiene ejemplos prácticos de cómo usar la API.

---

## 🏥 Health Check

### Verificar estado del servidor

```bash
curl http://localhost:3000/health
```

**Respuesta:**
```json
{
  "status": "ok",
  "timestamp": 1698765432100,
  "uptime": 3600,
  "ami": {
    "connected": true
  }
}
```

---

## 👥 Agentes

### 1. Listar todos los agentes

```bash
curl http://localhost:3000/api/agents
```

**Respuesta:**
```json
{
  "success": true,
  "data": [
    {
      "interface": "PJSIP/1002",
      "queue": "cola-ventas",
      "status": "available",
      "paused": false,
      "pausedReason": "",
      "callsTaken": 15,
      "lastCall": 1698765400,
      "penalty": 0,
      "memberName": "Juan Pérez"
    }
  ]
}
```

### 2. Filtrar agentes por cola

```bash
curl "http://localhost:3000/api/agents?queue=cola-ventas"
```

### 3. Filtrar por estado

```bash
curl "http://localhost:3000/api/agents?status=available"
```

### 4. Login de agente

```bash
curl -X POST http://localhost:3000/api/agents/login \
  -H "Content-Type: application/json" \
  -d '{
    "interface": "PJSIP/1002",
    "queue": "cola-ventas",
    "penalty": 0,
    "memberName": "Juan Pérez"
  }'
```

**Respuesta exitosa:**
```json
{
  "success": true,
  "message": "Agente conectado exitosamente",
  "data": {
    "interface": "PJSIP/1002",
    "queue": "cola-ventas",
    "timestamp": 1698765432100
  }
}
```

**Error (agente ya conectado):**
```json
{
  "success": false,
  "error": "El agente ya está conectado a la cola"
}
```

### 5. Logout de agente

```bash
curl -X POST http://localhost:3000/api/agents/logout \
  -H "Content-Type: application/json" \
  -d '{
    "interface": "PJSIP/1002",
    "queue": "cola-ventas"
  }'
```

### 6. Pausar agente

**Nota:** El interface debe estar URI-encoded (`PJSIP/1002` → `PJSIP%2F1002`)

```bash
curl -X POST "http://localhost:3000/api/agents/PJSIP%2F1002/pause" \
  -H "Content-Type: application/json" \
  -d '{
    "queue": "cola-ventas",
    "paused": true,
    "reason": "Break"
  }'
```

### 7. Despausar agente

```bash
curl -X POST "http://localhost:3000/api/agents/PJSIP%2F1002/pause" \
  -H "Content-Type: application/json" \
  -d '{
    "queue": "cola-ventas",
    "paused": false
  }'
```

### 8. Obtener estadísticas de agente

```bash
curl "http://localhost:3000/api/agents/PJSIP%2F1002/stats?queue=cola-ventas"
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "interface": "PJSIP/1002",
    "queue": "cola-ventas",
    "status": "available",
    "paused": false,
    "pausedReason": "",
    "callsTaken": 15,
    "lastCall": 1698765400,
    "lastPause": 0,
    "penalty": 0,
    "wrapuptime": 0
  }
}
```

### 9. Verificar agentes disponibles

```bash
curl "http://localhost:3000/api/agents/available/cola-ventas"
```

**Respuesta:**
```json
{
  "success": true,
  "queue": "cola-ventas",
  "hasAvailable": true,
  "count": 3
}
```

---

## 📞 Colas

### 1. Listar todas las colas

```bash
curl http://localhost:3000/api/queues
```

**Respuesta:**
```json
{
  "success": true,
  "data": [
    {
      "queue": "cola-ventas",
      "max": 0,
      "strategy": "ringall",
      "calls": 2,
      "holdtime": 45,
      "talktime": 120,
      "completed": 45,
      "abandoned": 3,
      "servicelevel": 20,
      "servicelevelperf": 95.5,
      "weight": 0
    }
  ]
}
```

### 2. Obtener detalle de una cola

```bash
curl http://localhost:3000/api/queues/cola-ventas
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "queue": "cola-ventas",
    "calls": 2,
    "members": [
      {
        "name": "PJSIP/1002",
        "location": "PJSIP/1002",
        "status": "1",
        "paused": false,
        "callsTaken": 15,
        "lastCall": 1698765400,
        "penalty": 0
      }
    ],
    "entries": []
  }
}
```

---

## 🎯 Endpoints PJSIP

### 1. Listar endpoints

```bash
curl http://localhost:3000/api/endpoints
```

**Respuesta:**
```json
{
  "success": true,
  "data": [
    {
      "objectType": "endpoint",
      "objectName": "1002",
      "transport": "transport-udp",
      "aors": "1002",
      "auths": "1002",
      "deviceState": "Not in use"
    }
  ]
}
```

### 2. Detalle de endpoint

```bash
curl http://localhost:3000/api/endpoints/1002
```

---

## 🚀 Campañas

### 1. Iniciar campaña

```bash
curl -X POST http://localhost:3000/api/campaigns/campaign_001/start \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": [
      "51999888777",
      "51999888778",
      "51999888779"
    ],
    "context": "salientes",
    "priority": 1,
    "timeout": 30000
  }'
```

**Respuesta exitosa:**
```json
{
  "success": true,
  "message": "Campaña iniciada",
  "data": {
    "campaignId": "campaign_001",
    "status": "running",
    "queuedCalls": 3,
    "startedAt": 1698765432100
  }
}
```

**Error (sin agentes):**
```json
{
  "success": false,
  "error": "No hay agentes disponibles en la cola"
}
```

### 2. Detener campaña

```bash
curl -X POST http://localhost:3000/api/campaigns/campaign_001/stop
```

### 3. Estadísticas de campaña

```bash
curl http://localhost:3000/api/campaigns/campaign_001/stats
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "campaignId": "campaign_001",
    "status": "running",
    "totalCalls": 50,
    "successfulCalls": 35,
    "failedCalls": 10,
    "pendingCalls": 5,
    "avgDuration": 120,
    "activeAgents": 3
  }
}
```

---

## ⚡ WebSocket

### Conectar y recibir eventos

```javascript
// En el navegador o Node.js
const ws = new WebSocket('ws://localhost:3000/ws/events');

ws.onopen = () => {
  console.log('✅ Conectado');
  
  // Suscribirse a canales específicos (opcional)
  ws.send(JSON.stringify({
    type: 'subscribe',
    channels: ['ami:call', 'ami:queue']
  }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('📨 Evento:', data);
  
  if (data.channel === 'ami') {
    console.log('Tipo:', data.event.type);
    console.log('Data:', data.event.data);
  }
};

ws.onerror = (error) => {
  console.error('❌ Error:', error);
};

ws.onclose = () => {
  console.log('🔌 Desconectado');
};
```

### Eventos que recibirás

**Nuevo canal (llamada entrante):**
```json
{
  "channel": "ami",
  "event": {
    "type": "Newchannel",
    "data": {
      "event": "Newchannel",
      "channel": "PJSIP/1002-00000001",
      "calleridnum": "1002",
      "exten": "2002",
      "context": "internal",
      "uniqueid": "1698765432.1"
    },
    "timestamp": 1698765432100
  }
}
```

**Agente pausado:**
```json
{
  "channel": "ami",
  "event": {
    "type": "QueueMemberPause",
    "data": {
      "event": "QueueMemberPause",
      "queue": "cola-ventas",
      "location": "PJSIP/1002",
      "paused": "1",
      "reason": "Break"
    },
    "timestamp": 1698765432100
  }
}
```

---

## 🧪 Scripts de Testing

### Script completo de prueba de agentes

```bash
#!/bin/bash

BASE_URL="http://localhost:3000/api"

echo "1. Listar agentes antes..."
curl -s "$BASE_URL/agents" | jq

echo -e "\n2. Login de agente..."
curl -s -X POST "$BASE_URL/agents/login" \
  -H "Content-Type: application/json" \
  -d '{"interface":"PJSIP/1002","queue":"cola-ventas"}' | jq

echo -e "\n3. Listar agentes después..."
curl -s "$BASE_URL/agents" | jq

echo -e "\n4. Pausar agente..."
curl -s -X POST "$BASE_URL/agents/PJSIP%2F1002/pause" \
  -H "Content-Type: application/json" \
  -d '{"queue":"cola-ventas","paused":true,"reason":"Break"}' | jq

echo -e "\n5. Despausar agente..."
curl -s -X POST "$BASE_URL/agents/PJSIP%2F1002/pause" \
  -H "Content-Type: application/json" \
  -d '{"queue":"cola-ventas","paused":false}' | jq

echo -e "\n6. Logout de agente..."
curl -s -X POST "$BASE_URL/agents/logout" \
  -H "Content-Type: application/json" \
  -d '{"interface":"PJSIP/1002","queue":"cola-ventas"}' | jq
```

### Guardar como `test-agents.sh` y ejecutar:

```bash
chmod +x test-agents.sh
./test-agents.sh
```

---

## 📊 Postman Collection

Puedes importar esta colección en Postman:

```json
{
  "info": {
    "name": "Asterisk Dialer API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Agents",
      "item": [
        {
          "name": "List Agents",
          "request": {
            "method": "GET",
            "header": [],
            "url": {
              "raw": "{{base_url}}/api/agents",
              "host": ["{{base_url}}"],
              "path": ["api", "agents"]
            }
          }
        },
        {
          "name": "Login Agent",
          "request": {
            "method": "POST",
            "header": [{"key": "Content-Type", "value": "application/json"}],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"interface\": \"PJSIP/1002\",\n  \"queue\": \"cola-ventas\"\n}"
            },
            "url": {
              "raw": "{{base_url}}/api/agents/login",
              "host": ["{{base_url}}"],
              "path": ["api", "agents", "login"]
            }
          }
        }
      ]
    }
  ],
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:3000"
    }
  ]
}
```

---

## 💡 Tips

1. **jq**: Instala `jq` para formatear JSON en la terminal:
   ```bash
   # Ubuntu/Debian
   sudo apt install jq
   
   # macOS
   brew install jq
   ```

2. **URI Encoding**: Para interfaces con `/`, usa `%2F`:
   - ❌ `PJSIP/1002`
   - ✅ `PJSIP%2F1002`

3. **Documentación interactiva**: La mejor forma de probar es usar `/docs`:
   ```
   http://localhost:3000/docs
   ```

4. **WebSocket testing**: Usa la consola del navegador en `index.html`

---

## 🎯 Flujo Típico de Uso

### Escenario: Iniciar una campaña de cola-ventas

```bash
# 1. Verificar que hay colas disponibles
curl http://localhost:3000/api/queues

# 2. Conectar agentes
curl -X POST http://localhost:3000/api/agents/login \
  -H "Content-Type: application/json" \
  -d '{"interface":"PJSIP/1002","queue":"cola-ventas"}'

curl -X POST http://localhost:3000/api/agents/login \
  -H "Content-Type: application/json" \
  -d '{"interface":"PJSIP/2002","queue":"cola-ventas"}'

# 3. Verificar agentes disponibles
curl http://localhost:3000/api/agents/available/cola-ventas

# 4. Iniciar campaña
curl -X POST http://localhost:3000/api/campaigns/camp001/start \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": ["51999888777", "51999888778"],
    "context": "salientes",
    "priority": 1
  }'

# 5. Monitorear en tiempo real vía WebSocket (abrir index.html)

# 6. Ver estadísticas
curl http://localhost:3000/api/campaigns/camp001/stats
```

---

¿Más ejemplos? Revisa la documentación interactiva en `/docs` 🚀
