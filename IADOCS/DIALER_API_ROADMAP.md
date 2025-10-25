# 🎯 Asterisk Dialer API - Roadmap Completo

**Proyecto:** API REST con eventos WebSocket en tiempo real  
**Stack:** Node.js 20 + Fastify + Asterisk AMI + PJSIP  
**Objetivo:** Sistema de dialer con gestión de agentes, colas y campañas

---

## 📋 Tabla de Contenidos

1. [Arquitectura General](#arquitectura-general)
2. [Estructura de Carpetas](#estructura-de-carpetas)
3. [Comandos AMI Necesarios](#comandos-ami-necesarios)
4. [Endpoints de la API](#endpoints-de-la-api)
5. [Instalación y Setup](#instalación-y-setup)
6. [Implementación Paso a Paso](#implementación-paso-a-paso)
7. [Schemas y Validación](#schemas-y-validación)
8. [Documentación con Scalar](#documentación-con-scalar)
9. [Testing](#testing)
10. [Roadmap de Desarrollo](#roadmap-de-desarrollo)

---

## 🏗️ Arquitectura General

```
┌─────────────────┐
│   Frontend      │
│   (HTML/React)  │
└────────┬────────┘
         │
         │ HTTP REST (CRUD)
         ├──────────────────────┐
         │                      │ WebSocket (eventos)
         ↓                      ↓
┌─────────────────────────────────┐
│      Fastify API Server         │
│                                 │
│  ┌──────────┐  ┌────────────┐  │
│  │  Routes  │  │  Services  │  │
│  └────┬─────┘  └─────┬──────┘  │
│       │              │          │
│  ┌────┴──────────────┴──────┐  │
│  │    AMI Actions Plugin    │  │
│  └────────────┬──────────────┘  │
└───────────────┼─────────────────┘
                │
                │ AMI Protocol
                ↓
┌─────────────────────────────────┐
│      Asterisk PBX (AMI)         │
│                                 │
│  • Colas (Queues)               │
│  • Endpoints PJSIP              │
│  • Agentes                      │
│  • Llamadas                     │
└─────────────────────────────────┘
```

**Flujo de Datos:**

1. **REST → AMI**: Cliente HTTP → Fastify → Comando AMI → Asterisk
2. **AMI → WebSocket**: Asterisk → Evento AMI → EventBus → WebSocket → Cliente
3. **Validación**: Fastify valida requests con JSON Schema automáticamente
4. **Documentación**: Generada automáticamente desde los schemas

---

## 📁 Estructura de Carpetas

```
asterisk-api-ami/
├── package.json
├── .env
├── .gitignore
│
├── src/
│   ├── app.js                          # ✅ Ya existe - Configuración Fastify
│   ├── server.js                       # ✅ Ya existe - Entry point
│   │
│   ├── config/
│   │   ├── env.js                      # Variables de entorno
│   │   └── swagger.js                  # 🆕 Configuración Scalar/Swagger
│   │
│   ├── plugins/
│   │   ├── ami-client.js               # ✅ Ya existe - Cliente AMI base
│   │   ├── ami-actions.js              # 🆕 Wrapper promisificado para AMI
│   │   ├── swagger.js                  # 🆕 Plugin de documentación
│   │   └── cors.js                     # 🆕 Configuración CORS
│   │
│   ├── routes/
│   │   ├── health.js                   # ✅ Ya existe - Health check
│   │   │
│   │   ├── ws/
│   │   │   └── events.js               # ✅ Ya existe - WebSocket eventos
│   │   │
│   │   ├── queues/
│   │   │   └── index.js                # 🆕 Rutas de colas
│   │   │
│   │   ├── endpoints/
│   │   │   └── index.js                # 🆕 Rutas de endpoints PJSIP
│   │   │
│   │   ├── agents/
│   │   │   └── index.js                # 🆕 Rutas de agentes (login/logout/pause)
│   │   │
│   │   └── campaigns/
│   │       └── index.js                # 🆕 Rutas de campañas
│   │
│   ├── schemas/
│   │   ├── agent.schema.js             # 🆕 Schemas de agentes
│   │   ├── queue.schema.js             # 🆕 Schemas de colas
│   │   ├── endpoint.schema.js          # 🆕 Schemas de endpoints
│   │   └── campaign.schema.js          # 🆕 Schemas de campañas
│   │
│   ├── services/
│   │   ├── queue.service.js            # 🆕 Lógica de colas
│   │   ├── agent.service.js            # 🆕 Lógica de agentes
│   │   ├── endpoint.service.js         # 🆕 Lógica de endpoints
│   │   └── campaign.service.js         # 🆕 Lógica de campañas
│   │
│   └── utils/
│       ├── logger.js                   # Utilidades de logging
│       └── errors.js                   # 🆕 Errores personalizados
│
├── tests/
│   ├── routes/
│   │   ├── agents.test.js
│   │   ├── queues.test.js
│   │   └── campaigns.test.js
│   └── services/
│       └── agent.service.test.js
│
└── docs/
    ├── AMI_COMMANDS.md                 # 🆕 Referencia de comandos AMI
    └── API_EXAMPLES.md                 # 🆕 Ejemplos de uso

✅ = Ya implementado
🆕 = Por implementar
```

---

## 🔌 Comandos AMI Necesarios

### Referencia de Comandos

| Funcionalidad | Comando AMI | Parámetros | Eventos de Respuesta |
|--------------|-------------|------------|---------------------|
| **Listar colas** | `QueueStatus` | `Queue` (opcional) | `QueueParams`, `QueueMember`, `QueueEntry`, `QueueStatusComplete` |
| **Resumen de colas** | `QueueSummary` | `Queue` (opcional) | `QueueSummary` |
| **Listar endpoints** | `PJSIPShowEndpoints` | - | `EndpointList`, `EndpointListComplete` |
| **Detalle endpoint** | `PJSIPShowEndpoint` | `Endpoint` | `EndpointDetail` |
| **Login agente** | `QueueAdd` | `Interface`, `Queue`, `Penalty` | `Response: Success` |
| **Logout agente** | `QueueRemove` | `Interface`, `Queue` | `Response: Success` |
| **Pausar agente** | `QueuePause` | `Interface`, `Queue`, `Paused`, `Reason` | `Response: Success` |
| **Estado cola** | `QueueStatus` | `Queue`, `Member` | `QueueParams`, `QueueMember` |
| **Originar llamada** | `Originate` | `Channel`, `Context`, `Exten`, `Priority` | `OriginateResponse` |
| **Estado canales** | `CoreShowChannels` | - | `CoreShowChannel`, `CoreShowChannelsComplete` |

### Ejemplos de Comandos AMI

```javascript
// 1. Listar todas las colas
{
  action: 'QueueStatus'
}

// 2. Login de agente
{
  action: 'QueueAdd',
  interface: 'PJSIP/1002',
  queue: 'cola-ventas',
  penalty: 0,
  membername: 'Agente Juan'
}

// 3. Pausar agente
{
  action: 'QueuePause',
  interface: 'PJSIP/1002',
  queue: 'cola-ventas',
  paused: 'true',
  reason: 'Break'
}

// 4. Listar endpoints PJSIP
{
  action: 'PJSIPShowEndpoints'
}

// 5. Originar llamada
{
  action: 'Originate',
  channel: 'PJSIP/1002',
  context: 'salientes',
  exten: '51999888777',
  priority: 1,
  callerid: 'Dialer <2000>',
  timeout: 30000,
  async: 'true'
}
```

---

## 🛣️ Endpoints de la API

### Base URL
```
http://localhost:3000/api
```

### 1. Health Check

```http
GET /health
```

**Response 200:**
```json
{
  "status": "ok",
  "timestamp": 1234567890,
  "uptime": 3600,
  "ami": {
    "connected": true
  }
}
```

---

### 2. Colas (Queues)

#### Listar todas las colas
```http
GET /api/queues
```

**Response 200:**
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

#### Obtener detalle de una cola
```http
GET /api/queues/:name
```

**Response 200:**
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
        "paused": "0",
        "callstaken": 15,
        "lastcall": 1234567890,
        "penalty": 0
      }
    ],
    "entries": []
  }
}
```

---

### 3. Endpoints PJSIP

#### Listar endpoints
```http
GET /api/endpoints
```

**Response 200:**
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

#### Obtener detalle de endpoint
```http
GET /api/endpoints/:id
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "endpoint": "1002",
    "transport": "transport-udp",
    "aors": "1002",
    "deviceState": "Not in use",
    "activeChannels": 0
  }
}
```

---

### 4. Agentes

#### Listar agentes (miembros de colas)
```http
GET /api/agents
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "interface": "PJSIP/1002",
      "queue": "cola-ventas",
      "status": "available",
      "paused": false,
      "callsTaken": 15,
      "lastCall": 1234567890
    }
  ]
}
```

#### Login de agente
```http
POST /api/agents/login
Content-Type: application/json

{
  "interface": "PJSIP/1002",
  "queue": "cola-ventas",
  "penalty": 0,
  "memberName": "Agente Juan"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Agente conectado exitosamente",
  "data": {
    "interface": "PJSIP/1002",
    "queue": "cola-ventas",
    "timestamp": 1234567890
  }
}
```

**Response 400:**
```json
{
  "success": false,
  "error": "El agente ya está conectado a la cola"
}
```

#### Logout de agente
```http
POST /api/agents/logout
Content-Type: application/json

{
  "interface": "PJSIP/1002",
  "queue": "cola-ventas"
}
```

#### Pausar agente
```http
POST /api/agents/:interface/pause
Content-Type: application/json

{
  "queue": "cola-ventas",
  "paused": true,
  "reason": "Break"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Agente pausado",
  "data": {
    "interface": "PJSIP/1002",
    "queue": "cola-ventas",
    "paused": true,
    "reason": "Break"
  }
}
```

---

### 5. Campañas

#### Listar campañas
```http
GET /api/campaigns
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": "campaign_001",
      "name": "cola-ventas Telefonía",
      "queue": "cola-ventas",
      "status": "stopped",
      "totalCalls": 0,
      "successfulCalls": 0,
      "agents": 0,
      "createdAt": 1234567890
    }
  ]
}
```

#### Iniciar campaña
```http
POST /api/campaigns/:id/start
Content-Type: application/json

{
  "numbers": [
    "51999888777",
    "51999888778"
  ],
  "context": "salientes",
  "priority": 1,
  "timeout": 30000
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Campaña iniciada",
  "data": {
    "campaignId": "campaign_001",
    "status": "running",
    "queuedCalls": 2,
    "startedAt": 1234567890
  }
}
```

**Response 400:**
```json
{
  "success": false,
  "error": "No hay agentes disponibles en la cola"
}
```

#### Detener campaña
```http
POST /api/campaigns/:id/stop
```

#### Estadísticas de campaña
```http
GET /api/campaigns/:id/stats
```

**Response 200:**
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

### 6. WebSocket (Ya implementado ✅)

```javascript
const ws = new WebSocket('ws://localhost:3000/ws/events');

// Recibe todos los eventos AMI en tiempo real
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Evento:', data);
};
```

**Tipos de eventos:**
- Eventos de colas: `QueueMemberStatus`, `QueueMemberAdded`, `QueueMemberRemoved`, `QueueMemberPause`
- Eventos de llamadas: `Newchannel`, `Hangup`, `DialBegin`, `DialEnd`
- Eventos de campañas: `OriginateResponse`

---

## 📦 Instalación y Setup

### 1. Dependencias nuevas

```bash
# Documentación API
pnpm add @fastify/swagger @scalar/fastify-api-reference

# CORS
pnpm add @fastify/cors

# Utilidades
pnpm add fastify-plugin

# Development
pnpm add -D @types/node
```

### 2. Variables de entorno

Actualizar `.env`:

```env
# Server
PORT=3000
HOST=0.0.0.0
LOG_LEVEL=info

# CORS
CORS_ORIGIN=http://localhost:5173

# Asterisk AMI
AMI_HOST=localhost
AMI_PORT=5038
AMI_USER=admin
AMI_PASSWORD=secret

# API
API_PREFIX=/api

# Documentación
ENABLE_DOCS=true
DOCS_PATH=/docs
```

### 3. Actualizar package.json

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
  },
  "devDependencies": {
    "@types/node": "^22.10.2"
  }
}
```

---

## 🔨 Implementación Paso a Paso

### Fase 1: Plugin AMI Actions (Wrapper Promisificado)

**Archivo:** `src/plugins/ami-actions.js`

```javascript
import fp from 'fastify-plugin';

async function amiActionsPlugin(fastify, options) {
  
  // Helper: Ejecutar acción AMI y esperar respuesta
  const executeAction = (action) => {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('AMI action timeout'));
      }, 10000);

      fastify.ami.action(action, (err, res) => {
        clearTimeout(timeout);
        if (err) return reject(err);
        
        // Verificar si hubo error en la respuesta
        if (res.response === 'Error') {
          return reject(new Error(res.message || 'AMI action failed'));
        }
        
        resolve(res);
      });
    });
  };

  // Helper: Ejecutar acción y esperar eventos
  const executeActionWithEvents = (action, eventMatch) => {
    return new Promise((resolve, reject) => {
      const events = [];
      const timeout = setTimeout(() => {
        reject(new Error('AMI action timeout'));
      }, 15000);

      const listener = (event) => {
        if (eventMatch(event)) {
          events.push(event);
        }
        
        // Detectar evento de completado
        if (event.event && event.event.includes('Complete')) {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          resolve(events);
        }
      };

      fastify.ami.on('managerevent', listener);
      
      fastify.ami.action(action, (err, res) => {
        if (err) {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          return reject(err);
        }
        
        if (res.response === 'Error') {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          return reject(new Error(res.message || 'AMI action failed'));
        }
      });
    });
  };

  // Decorar con acciones específicas
  fastify.decorate('amiActions', {
    
    // ===== COLAS =====
    
    async queueStatus(queueName = null) {
      const action = { action: 'QueueStatus' };
      if (queueName) action.queue = queueName;
      
      return executeActionWithEvents(
        action,
        (event) => event.event && (
          event.event === 'QueueParams' ||
          event.event === 'QueueMember' ||
          event.event === 'QueueEntry'
        )
      );
    },

    async queueSummary(queueName = null) {
      const action = { action: 'QueueSummary' };
      if (queueName) action.queue = queueName;
      
      return executeActionWithEvents(
        action,
        (event) => event.event === 'QueueSummary'
      );
    },

    // ===== AGENTES =====
    
    async queueAdd({ interface, queue, penalty = 0, memberName = '' }) {
      return executeAction({
        action: 'QueueAdd',
        interface,
        queue,
        penalty,
        membername: memberName
      });
    },

    async queueRemove({ interface, queue }) {
      return executeAction({
        action: 'QueueRemove',
        interface,
        queue
      });
    },

    async queuePause({ interface, queue, paused, reason = '' }) {
      return executeAction({
        action: 'QueuePause',
        interface,
        queue,
        paused: paused ? 'true' : 'false',
        reason
      });
    },

    // ===== ENDPOINTS PJSIP =====
    
    async pjsipShowEndpoints() {
      return executeActionWithEvents(
        { action: 'PJSIPShowEndpoints' },
        (event) => event.event === 'EndpointList'
      );
    },

    async pjsipShowEndpoint(endpoint) {
      return executeActionWithEvents(
        { action: 'PJSIPShowEndpoint', endpoint },
        (event) => event.event === 'EndpointDetail'
      );
    },

    // ===== LLAMADAS =====
    
    async originate({ 
      channel, 
      context, 
      exten, 
      priority = 1, 
      timeout = 30000,
      callerid = '',
      variable = {},
      async = true
    }) {
      const action = {
        action: 'Originate',
        channel,
        context,
        exten,
        priority,
        timeout,
        async: async ? 'true' : 'false'
      };
      
      if (callerid) action.callerid = callerid;
      
      // Añadir variables
      Object.keys(variable).forEach((key, index) => {
        action[`Variable${index > 0 ? index : ''}`] = `${key}=${variable[key]}`;
      });
      
      return executeAction(action);
    },

    async hangup(channel) {
      return executeAction({
        action: 'Hangup',
        channel
      });
    },

    // ===== CANALES =====
    
    async coreShowChannels() {
      return executeActionWithEvents(
        { action: 'CoreShowChannels' },
        (event) => event.event === 'CoreShowChannel'
      );
    }
  });
}

export default fp(amiActionsPlugin, {
  name: 'ami-actions',
  dependencies: ['ami-client']
});
```

---

### Fase 2: Schemas de Validación

**Archivo:** `src/schemas/agent.schema.js`

```javascript
export const agentLoginSchema = {
  description: 'Login de agente a una cola',
  tags: ['Agentes'],
  body: {
    type: 'object',
    required: ['interface', 'queue'],
    properties: {
      interface: {
        type: 'string',
        description: 'Interface PJSIP del agente',
        example: 'PJSIP/1002'
      },
      queue: {
        type: 'string',
        description: 'Nombre de la cola',
        example: 'cola-ventas'
      },
      penalty: {
        type: 'integer',
        default: 0,
        minimum: 0,
        description: 'Penalización del agente'
      },
      memberName: {
        type: 'string',
        default: '',
        description: 'Nombre del agente'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            interface: { type: 'string' },
            queue: { type: 'string' },
            timestamp: { type: 'number' }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        error: { type: 'string' }
      }
    }
  }
};

export const agentLogoutSchema = {
  description: 'Logout de agente de una cola',
  tags: ['Agentes'],
  body: {
    type: 'object',
    required: ['interface', 'queue'],
    properties: {
      interface: {
        type: 'string',
        description: 'Interface PJSIP del agente'
      },
      queue: {
        type: 'string',
        description: 'Nombre de la cola'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' }
      }
    }
  }
};

export const agentPauseSchema = {
  description: 'Pausar o despausar agente',
  tags: ['Agentes'],
  params: {
    type: 'object',
    properties: {
      interface: {
        type: 'string',
        description: 'Interface del agente'
      }
    }
  },
  body: {
    type: 'object',
    required: ['queue', 'paused'],
    properties: {
      queue: {
        type: 'string',
        description: 'Nombre de la cola'
      },
      paused: {
        type: 'boolean',
        description: 'true para pausar, false para despausar'
      },
      reason: {
        type: 'string',
        default: '',
        description: 'Razón de la pausa'
      }
    }
  }
};
```

**Archivo:** `src/schemas/queue.schema.js`

```javascript
export const getQueuesSchema = {
  description: 'Obtener lista de todas las colas',
  tags: ['Colas'],
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              queue: { type: 'string' },
              max: { type: 'number' },
              strategy: { type: 'string' },
              calls: { type: 'number' },
              holdtime: { type: 'number' },
              talktime: { type: 'number' },
              completed: { type: 'number' },
              abandoned: { type: 'number' },
              servicelevel: { type: 'number' },
              servicelevelperf: { type: 'number' },
              weight: { type: 'number' }
            }
          }
        }
      }
    }
  }
};

export const getQueueByNameSchema = {
  description: 'Obtener detalle de una cola específica',
  tags: ['Colas'],
  params: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Nombre de la cola'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            queue: { type: 'string' },
            calls: { type: 'number' },
            members: {
              type: 'array',
              items: {
                type: 'object'
              }
            },
            entries: {
              type: 'array',
              items: {
                type: 'object'
              }
            }
          }
        }
      }
    }
  }
};
```

---

### Fase 3: Services (Lógica de Negocio)

**Archivo:** `src/services/agent.service.js`

```javascript
export class AgentService {
  constructor(fastify) {
    this.fastify = fastify;
    this.amiActions = fastify.amiActions;
  }

  async loginAgent({ interface, queue, penalty = 0, memberName = '' }) {
    try {
      // Verificar si el agente ya está en la cola
      const queueStatus = await this.amiActions.queueStatus(queue);
      const members = queueStatus.filter(e => e.event === 'QueueMember');
      
      const alreadyExists = members.some(m => m.location === interface);
      if (alreadyExists) {
        throw new Error('El agente ya está conectado a la cola');
      }

      // Añadir agente a la cola
      await this.amiActions.queueAdd({
        interface,
        queue,
        penalty,
        memberName
      });

      return {
        success: true,
        message: 'Agente conectado exitosamente',
        data: {
          interface,
          queue,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }

  async logoutAgent({ interface, queue }) {
    try {
      await this.amiActions.queueRemove({ interface, queue });
      
      return {
        success: true,
        message: 'Agente desconectado exitosamente'
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }

  async pauseAgent({ interface, queue, paused, reason = '' }) {
    try {
      await this.amiActions.queuePause({
        interface,
        queue,
        paused,
        reason
      });

      return {
        success: true,
        message: paused ? 'Agente pausado' : 'Agente despausado',
        data: {
          interface,
          queue,
          paused,
          reason
        }
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }

  async listAgents() {
    try {
      const events = await this.amiActions.queueStatus();
      const members = events.filter(e => e.event === 'QueueMember');

      return {
        success: true,
        data: members.map(m => ({
          interface: m.location,
          queue: m.queue,
          status: this.getStatusText(m.status),
          paused: m.paused === '1',
          pausedReason: m.pausedreason || '',
          callsTaken: parseInt(m.callstaken) || 0,
          lastCall: parseInt(m.lastcall) || 0,
          penalty: parseInt(m.penalty) || 0
        }))
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }

  getStatusText(status) {
    const statusMap = {
      '0': 'unknown',
      '1': 'available',
      '2': 'ringing',
      '3': 'busy',
      '4': 'invalid',
      '5': 'unavailable',
      '6': 'onhold'
    };
    return statusMap[status] || 'unknown';
  }
}
```

**Archivo:** `src/services/queue.service.js`

```javascript
export class QueueService {
  constructor(fastify) {
    this.fastify = fastify;
    this.amiActions = fastify.amiActions;
  }

  async listQueues() {
    try {
      const events = await this.amiActions.queueStatus();
      const queueParams = events.filter(e => e.event === 'QueueParams');

      return {
        success: true,
        data: queueParams.map(q => ({
          queue: q.queue,
          max: parseInt(q.max) || 0,
          strategy: q.strategy,
          calls: parseInt(q.calls) || 0,
          holdtime: parseInt(q.holdtime) || 0,
          talktime: parseInt(q.talktime) || 0,
          completed: parseInt(q.completed) || 0,
          abandoned: parseInt(q.abandoned) || 0,
          servicelevel: parseInt(q.servicelevel) || 0,
          servicelevelperf: parseFloat(q.servicelevelperf) || 0,
          weight: parseInt(q.weight) || 0
        }))
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }

  async getQueueByName(queueName) {
    try {
      const events = await this.amiActions.queueStatus(queueName);
      
      const queueParams = events.find(e => e.event === 'QueueParams');
      if (!queueParams) {
        throw new Error('Cola no encontrada');
      }

      const members = events.filter(e => e.event === 'QueueMember');
      const entries = events.filter(e => e.event === 'QueueEntry');

      return {
        success: true,
        data: {
          queue: queueParams.queue,
          calls: parseInt(queueParams.calls) || 0,
          members: members.map(m => ({
            name: m.name,
            location: m.location,
            status: m.status,
            paused: m.paused === '1',
            callsTaken: parseInt(m.callstaken) || 0,
            lastCall: parseInt(m.lastcall) || 0,
            penalty: parseInt(m.penalty) || 0
          })),
          entries: entries.map(e => ({
            channel: e.channel,
            callerIdNum: e.calleridnum,
            wait: parseInt(e.wait) || 0,
            position: parseInt(e.position) || 0
          }))
        }
      };
    } catch (error) {
      this.fastify.log.error(error);
      throw error;
    }
  }
}
```

---

### Fase 4: Routes

**Archivo:** `src/routes/agents/index.js`

```javascript
import { 
  agentLoginSchema, 
  agentLogoutSchema, 
  agentPauseSchema 
} from '../../schemas/agent.schema.js';
import { AgentService } from '../../services/agent.service.js';

export default async function agentRoutes(fastify, options) {
  const agentService = new AgentService(fastify);

  // GET /api/agents - Listar agentes
  fastify.get('/', {
    schema: {
      description: 'Listar todos los agentes',
      tags: ['Agentes']
    }
  }, async (request, reply) => {
    try {
      const result = await agentService.listAgents();
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(500).send({
        success: false,
        error: error.message
      });
    }
  });

  // POST /api/agents/login - Login de agente
  fastify.post('/login', {
    schema: agentLoginSchema
  }, async (request, reply) => {
    try {
      const result = await agentService.loginAgent(request.body);
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(400).send({
        success: false,
        error: error.message
      });
    }
  });

  // POST /api/agents/logout - Logout de agente
  fastify.post('/logout', {
    schema: agentLogoutSchema
  }, async (request, reply) => {
    try {
      const result = await agentService.logoutAgent(request.body);
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(400).send({
        success: false,
        error: error.message
      });
    }
  });

  // POST /api/agents/:interface/pause - Pausar/despausar agente
  fastify.post('/:interface/pause', {
    schema: agentPauseSchema
  }, async (request, reply) => {
    try {
      const { interface: iface } = request.params;
      const result = await agentService.pauseAgent({
        interface: iface,
        ...request.body
      });
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(400).send({
        success: false,
        error: error.message
      });
    }
  });
}
```

**Archivo:** `src/routes/queues/index.js`

```javascript
import { getQueuesSchema, getQueueByNameSchema } from '../../schemas/queue.schema.js';
import { QueueService } from '../../services/queue.service.js';

export default async function queueRoutes(fastify, options) {
  const queueService = new QueueService(fastify);

  // GET /api/queues - Listar colas
  fastify.get('/', {
    schema: getQueuesSchema
  }, async (request, reply) => {
    try {
      const result = await queueService.listQueues();
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(500).send({
        success: false,
        error: error.message
      });
    }
  });

  // GET /api/queues/:name - Detalle de cola
  fastify.get('/:name', {
    schema: getQueueByNameSchema
  }, async (request, reply) => {
    try {
      const result = await queueService.getQueueByName(request.params.name);
      return reply.code(200).send(result);
    } catch (error) {
      return reply.code(404).send({
        success: false,
        error: error.message
      });
    }
  });
}
```

---

### Fase 5: Documentación con Scalar

**Archivo:** `src/config/swagger.js`

```javascript
export const swaggerConfig = {
  openapi: {
    info: {
      title: 'Asterisk Dialer API',
      description: 'API REST para gestión de dialer con Asterisk AMI',
      version: '1.0.0',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    tags: [
      { name: 'Health', description: 'Health check endpoints' },
      { name: 'Colas', description: 'Gestión de colas de Asterisk' },
      { name: 'Agentes', description: 'Gestión de agentes' },
      { name: 'Endpoints', description: 'Endpoints PJSIP' },
      { name: 'Campañas', description: 'Gestión de campañas de marcado' }
    ]
  }
};
```

**Archivo:** `src/plugins/swagger.js`

```javascript
import fp from 'fastify-plugin';
import fastifySwagger from '@fastify/swagger';
import ScalarApiReference from '@scalar/fastify-api-reference';
import { swaggerConfig } from '../config/swagger.js';

async function swaggerPlugin(fastify, options) {
  // Registrar swagger
  await fastify.register(fastifySwagger, swaggerConfig);

  // Registrar Scalar UI
  await fastify.register(ScalarApiReference, {
    routePrefix: '/docs',
    configuration: {
      theme: 'purple',
      layout: 'modern',
      defaultOpenAllTags: true
    }
  });
}

export default fp(swaggerPlugin, {
  name: 'swagger',
  dependencies: []
});
```

---

### Fase 6: Actualizar app.js

**Archivo:** `src/app.js` (actualizado)

```javascript
import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';

// Plugins
import amiClientPlugin from './plugins/ami-client.js';
import amiActionsPlugin from './plugins/ami-actions.js';
import swaggerPlugin from './plugins/swagger.js';

// Routes
import healthRoutes from './routes/health.js';
import wsEventsRoutes from './routes/ws/events.js';
import queueRoutes from './routes/queues/index.js';
import agentRoutes from './routes/agents/index.js';

export async function build() {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname'
        }
      }
    }
  });

  // ===== PLUGINS =====
  
  // CORS
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  });

  // WebSocket
  await app.register(websocket, {
    options: {
      maxPayload: 1048576, // 1MB
      verifyClient: (info, next) => {
        // Aquí puedes validar tokens, etc.
        next(true);
      }
    }
  });

  // AMI Client y Actions
  await app.register(amiClientPlugin);
  await app.register(amiActionsPlugin);

  // Swagger + Scalar
  if (process.env.ENABLE_DOCS !== 'false') {
    await app.register(swaggerPlugin);
  }

  // ===== ROUTES =====
  
  // Health check (sin prefijo)
  await app.register(healthRoutes, { prefix: '/health' });

  // WebSocket
  await app.register(wsEventsRoutes, { prefix: '/ws' });

  // API Routes con prefijo /api
  const apiPrefix = process.env.API_PREFIX || '/api';
  
  await app.register(queueRoutes, { prefix: `${apiPrefix}/queues` });
  await app.register(agentRoutes, { prefix: `${apiPrefix}/agents` });
  
  // TODO: Añadir más rutas
  // await app.register(endpointRoutes, { prefix: `${apiPrefix}/endpoints` });
  // await app.register(campaignRoutes, { prefix: `${apiPrefix}/campaigns` });

  // Ruta raíz
  app.get('/', async () => {
    return {
      message: 'Asterisk Dialer API',
      version: '1.0.0',
      docs: process.env.ENABLE_DOCS !== 'false' ? '/docs' : null
    };
  });

  return app;
}
```

---

## 📝 Schemas y Validación

Fastify usa **JSON Schema** para:
1. Validar requests automáticamente
2. Generar documentación automáticamente
3. Serializar responses más rápido

### Ejemplo completo de validación:

```javascript
fastify.post('/api/agents/login', {
  schema: {
    body: {
      type: 'object',
      required: ['interface', 'queue'],
      properties: {
        interface: { type: 'string' },
        queue: { type: 'string' }
      }
    }
  }
}, async (request, reply) => {
  // Si llegas aquí, el body ya fue validado
  const { interface, queue } = request.body;
  // ...
});
```

**Si el cliente envía datos inválidos:**
```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "body must have required property 'queue'"
}
```

---

## 📚 Documentación con Scalar

### Acceder a la documentación:

```
http://localhost:3000/docs
```

**Características de Scalar:**
- Interfaz moderna y bonita
- Pruebas interactivas (como Postman)
- Generación automática desde los schemas
- cola-soporte para WebSockets
- Dark mode

### Ejemplo de cómo se ve:

```markdown
# Asterisk Dialer API

## Agentes

### POST /api/agents/login
Login de agente a una cola

#### Request Body
```json
{
  "interface": "PJSIP/1002",
  "queue": "cola-ventas",
  "penalty": 0
}
```

#### Response 200
```json
{
  "success": true,
  "message": "Agente conectado exitosamente"
}
```

[Try it out] → Botón interactivo
```

---

## 🧪 Testing

### Ejemplo de test con Node.js test runner

**Archivo:** `tests/routes/agents.test.js`

```javascript
import { test } from 'node:test';
import assert from 'node:assert';
import { build } from '../../src/app.js';

test('POST /api/agents/login - should login agent successfully', async (t) => {
  const app = await build();
  t.after(() => app.close());

  const response = await app.inject({
    method: 'POST',
    url: '/api/agents/login',
    payload: {
      interface: 'PJSIP/1002',
      queue: 'test-queue'
    }
  });

  assert.strictEqual(response.statusCode, 200);
  const json = JSON.parse(response.payload);
  assert.strictEqual(json.success, true);
});

test('POST /api/agents/login - should return 400 for missing queue', async (t) => {
  const app = await build();
  t.after(() => app.close());

  const response = await app.inject({
    method: 'POST',
    url: '/api/agents/login',
    payload: {
      interface: 'PJSIP/1002'
      // queue falta
    }
  });

  assert.strictEqual(response.statusCode, 400);
});
```

**Ejecutar tests:**
```bash
pnpm test
```

---

## 🗺️ Roadmap de Desarrollo

### ✅ Fase 1: Base (Ya hecho)
- [x] Servidor Fastify
- [x] Cliente AMI
- [x] WebSocket eventos
- [x] HTML monitor

### 🔄 Fase 2: API REST Core (En curso)
- [x] Plugin ami-actions
- [x] Schemas de validación
- [ ] Rutas de colas ✅
- [ ] Rutas de agentes ✅
- [ ] Rutas de endpoints
- [ ] Documentación Scalar

### 📅 Fase 3: Campañas (Siguiente)
- [ ] Service de campañas
- [ ] Lógica de marcado predictivo
- [ ] Control de concurrencia
- [ ] Estado de campañas en tiempo real
- [ ] Estadísticas

### 📅 Fase 4: Optimización
- [ ] Cache con Redis (opcional)
- [ ] Rate limiting
- [ ] Autenticación JWT
- [ ] Logs estructurados
- [ ] Métricas (Prometheus)

### 📅 Fase 5: Base de Datos
- [ ] Modelo de datos
- [ ] Prisma ORM
- [ ] PostgreSQL
- [ ] Migraciones
- [ ] Historial de llamadas

---

## 🚀 Quick Start

### 1. Instalar dependencias
```bash
pnpm install
```

### 2. Configurar .env
```env
PORT=3000
AMI_HOST=localhost
AMI_PORT=5038
AMI_USER=admin
AMI_PASSWORD=secret
ENABLE_DOCS=true
```

### 3. Iniciar servidor
```bash
pnpm dev
```

### 4. Acceder a:
- API: http://localhost:3000
- Docs: http://localhost:3000/docs
- WebSocket: ws://localhost:3000/ws/events
- Monitor HTML: Abrir `index.html` en navegador

---

## 📖 Recursos Adicionales

### Documentación Asterisk AMI
- [AMI Commands Reference](https://wiki.asterisk.org/wiki/display/AST/Asterisk+Manager+Interface+%28AMI%29+Commands)
- [AMI Events](https://wiki.asterisk.org/wiki/display/AST/Asterisk+Manager+Interface+%28AMI%29+Events)
- [Queue Commands](https://wiki.asterisk.org/wiki/display/AST/Asterisk+Queue+Commands)

### Documentación Fastify
- [Fastify Official Docs](https://fastify.dev)
- [Fastify Plugins](https://fastify.dev/ecosystem)
- [JSON Schema Validation](https://json-schema.org)

### Herramientas
- [Scalar Docs](https://scalar.com)
- [Postman](https://postman.com)
- [WebSocket Client](chrome://extensions)

---

## 💡 Próximos Pasos

1. **Implementar rutas de endpoints PJSIP**
   - GET /api/endpoints
   - GET /api/endpoints/:id

2. **Implementar rutas de campañas**
   - POST /api/campaigns/:id/start
   - POST /api/campaigns/:id/stop
   - GET /api/campaigns/:id/stats

3. **Añadir autenticación**
   - JWT tokens
   - Proteger rutas sensibles
   - Validar WebSocket connections

4. **Mejorar manejo de errores**
   - Error handler global
   - Errores customizados
   - Retry logic para AMI

5. **Testing completo**
   - Unit tests
   - Integration tests
   - E2E tests

---

## 📞 cola-soporte

¿Tienes dudas? Revisa:
1. Este documento
2. La documentación en /docs
3. Los comentarios en el código
4. Los ejemplos en docs/API_EXAMPLES.md

---

**Última actualización:** Octubre 2025  
**Versión:** 1.0.0  
**Autor:** Tu equipo de desarrollo
