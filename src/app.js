import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';

// Plugins
import amiClientPlugin from './plugins/ami-client.js';
import amiActionsPlugin from './plugins/ami-actions.js';
import swaggerPlugin from './plugins/swagger.js';
import dialerPlugin from './plugins/dialer.js';

// Routes
import healthRoutes from './routes/health.js';
import wsEventsRoutes from './routes/ws/events.js';
import agentRoutes from './routes/agents/index.js';
import queueRoutes from './routes/queues/index.js';
import channelsRoutes from './routes/channels/index.js';
import endpointsRoutes from './routes/endpoints/index.js';
import dialerRoutes from './routes/dialer/index.js';

export async function build() {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true
        }
      }
    },
    ajv: {
      customOptions: {
        strict: false
      }
    }
  });

  // Registrar plugins
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || '*'
  });

  await app.register(websocket, {
    options: {
      maxPayload: 1048576, // 1MB
      verifyClient: (info, next) => {
        next(true);
      }
    }
  });

  // Plugin personalizado para AMI
  await app.register(amiClientPlugin);
  await app.register(amiActionsPlugin);
  await app.register(dialerPlugin);

  // Documentación (Swagger + Scalar)
  if (process.env.ENABLE_DOCS !== 'false') {
    await app.register(swaggerPlugin);
  }

  // Registrar rutas
  await app.register(healthRoutes);
  await app.register(wsEventsRoutes, { prefix: '/ws' });
  await app.register(agentRoutes, { prefix: '/api/agents' });
  await app.register(queueRoutes, { prefix: '/api/queues' });
  await app.register(channelsRoutes, { prefix: '/api/channels' });
  await app.register(endpointsRoutes, { prefix: '/api/endpoints' });
  await app.register(dialerRoutes, { prefix: '/api/dialer' });

  return app;
}