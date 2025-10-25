import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';

// Plugins personalizados
import amiClientPlugin from './plugins/ami-client.js';
import amiActionsPlugin from './plugins/ami-actions.js';
import swaggerPlugin from './plugins/swagger.js';

// Routes
import healthRoutes from './routes/health.js';
import wsEventsRoutes from './routes/ws/events.js';
import queueRoutes from './routes/queues/index.js';
import agentRoutes from './routes/agents/index.js';
// import endpointRoutes from './routes/endpoints/index.js';
// import campaignRoutes from './routes/campaigns/index.js';

/**
 * Construir y configurar la aplicación Fastify
 * @returns {Promise<FastifyInstance>}
 */
export async function build() {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
          singleLine: false
        }
      }
    },
    // Aumentar el límite de payload para WebSocket
    bodyLimit: 1048576, // 1MB
    // Timeouts
    connectionTimeout: 30000,
    keepAliveTimeout: 5000,
    // Desactivar poweredBy header
    disableRequestLogging: false
  });

  // ==================== ERROR HANDLER GLOBAL ====================
  app.setErrorHandler((error, request, reply) => {
    app.log.error({
      error,
      url: request.url,
      method: request.method
    });

    // Errores de validación de Fastify
    if (error.validation) {
      return reply.status(400).send({
        success: false,
        error: 'Error de validación',
        details: error.validation
      });
    }

    // Errores AMI
    if (error.message && error.message.includes('AMI')) {
      return reply.status(503).send({
        success: false,
        error: 'Error de comunicación con Asterisk',
        message: error.message
      });
    }

    // Error genérico
    reply.status(error.statusCode || 500).send({
      success: false,
      error: error.message || 'Error interno del servidor'
    });
  });

  // ==================== HOOKS ====================
  
  // Hook: onRequest - Log de cada request
  app.addHook('onRequest', async (request, reply) => {
    request.startTime = Date.now();
  });

  // Hook: onResponse - Log de respuestas
  app.addHook('onResponse', async (request, reply) => {
    const duration = Date.now() - request.startTime;
    app.log.info({
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      duration: `${duration}ms`
    });
  });

  // ==================== PLUGINS ====================
  
  // CORS - Configuración permisiva para desarrollo
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  });

  // WebSocket - cola-soporte para comunicación bidireccional
  await app.register(websocket, {
    options: {
      maxPayload: 1048576, // 1MB
      perMessageDeflate: false,
      clientTracking: true,
      verifyClient: (info, next) => {
        // TODO: Implementar validación de tokens aquí
        // const token = info.req.headers['sec-websocket-protocol'];
        // if (!isValidToken(token)) return next(false, 401);
        next(true);
      }
    }
  });

  // AMI Client - Conexión con Asterisk Manager Interface
  await app.register(amiClientPlugin);

  // AMI Actions - Wrapper de comandos AMI con promesas
  await app.register(amiActionsPlugin);

  // Swagger + Scalar - Documentación interactiva
  if (process.env.ENABLE_DOCS !== 'false') {
    await app.register(swaggerPlugin);
  }

  // ==================== DECORATORS ====================
  
  // Decorador para verificar conexión AMI
  app.decorate('checkAMI', async function() {
    if (!this.ami || !this.ami.isConnected()) {
      throw new Error('AMI no está conectado');
    }
  });

  // ==================== ROUTES ====================
  
  // Health check (sin prefijo, acceso directo)
  await app.register(healthRoutes, { prefix: '/health' });

  // WebSocket para eventos en tiempo real
  await app.register(wsEventsRoutes, { prefix: '/ws' });

  // API Routes - Todas bajo el prefijo /api
  const apiPrefix = process.env.API_PREFIX || '/api';
  
  await app.register(async (fastify) => {
    // Rutas de Colas
    await fastify.register(queueRoutes, { prefix: '/queues' });
    
    // Rutas de Agentes
    await fastify.register(agentRoutes, { prefix: '/agents' });
    
    // TODO: Descomentar cuando implementes estos módulos
    // await fastify.register(endpointRoutes, { prefix: '/endpoints' });
    // await fastify.register(campaignRoutes, { prefix: '/campaigns' });
    
  }, { prefix: apiPrefix });

  // ==================== ROOT ROUTES ====================
  
  // Ruta raíz - Info de la API
  app.get('/', {
    schema: {
      description: 'Información general de la API',
      tags: ['Health'],
      response: {
        200: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            version: { type: 'string' },
            status: { type: 'string' },
            docs: { type: 'string' },
            websocket: { type: 'string' },
            endpoints: {
              type: 'object',
              properties: {
                health: { type: 'string' },
                docs: { type: 'string' },
                api: { type: 'string' },
                ws: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }, async () => {
    return {
      name: 'Asterisk Dialer API',
      version: '1.0.0',
      status: 'running',
      docs: process.env.ENABLE_DOCS !== 'false' ? '/docs' : null,
      websocket: '/ws/events',
      endpoints: {
        health: '/health',
        docs: '/docs',
        api: '/api',
        ws: '/ws/events'
      }
    };
  });

  // Ruta para ver todas las rutas registradas (útil para debug)
  if (process.env.NODE_ENV === 'development') {
    app.get('/routes', {
      schema: {
        description: 'Listar todas las rutas registradas (solo desarrollo)',
        tags: ['Health']
      }
    }, async () => {
      const routes = [];
      
      app.routes.forEach((route) => {
        if (route.method !== 'HEAD') {
          routes.push({
            method: route.method,
            url: route.url,
            schema: route.schema?.description || 'Sin descripción'
          });
        }
      });
      
      return {
        success: true,
        count: routes.length,
        routes: routes.sort((a, b) => a.url.localeCompare(b.url))
      };
    });
  }

  // ==================== READY HOOK ====================
  
  app.addHook('onReady', async () => {
    app.log.info('='.repeat(50));
    app.log.info('🚀 Asterisk Dialer API iniciado correctamente');
    app.log.info('='.repeat(50));
    app.log.info(`📡 AMI conectado: ${app.ami.isConnected() ? 'Sí' : 'No'}`);
    app.log.info(`📚 Documentación: http://localhost:${process.env.PORT || 3000}/docs`);
    app.log.info(`⚡ WebSocket: ws://localhost:${process.env.PORT || 3000}/ws/events`);
    app.log.info(`🔧 API Base: http://localhost:${process.env.PORT || 3000}/api`);
    app.log.info('='.repeat(50));
  });

  // ==================== CLOSE HANDLER ====================
  
  app.addHook('onClose', async (instance) => {
    instance.log.info('Cerrando servidor...');
    // Los plugins ya manejan su cleanup (ami-client cierra la conexión)
  });

  return app;
}
