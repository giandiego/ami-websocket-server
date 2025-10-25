import fp from 'fastify-plugin';
import fastifySwagger from '@fastify/swagger';
import ScalarApiReference from '@scalar/fastify-api-reference';

/**
 * Plugin de documentación API con Scalar
 * Genera documentación interactiva automáticamente desde los schemas
 */
async function swaggerPlugin(fastify, options) {
  
  // Configuración de OpenAPI
  const swaggerConfig = {
    openapi: {
      info: {
        title: 'Asterisk Dialer API',
        description: `
API REST para gestión de dialer con Asterisk AMI y PJSIP.

## Características

- 🎯 **Gestión de Colas**: Listar y monitorear colas de Asterisk
- 👥 **Gestión de Agentes**: Login, logout, pausa/despausa
- 📞 **Endpoints PJSIP**: Consultar estado de extensiones
- 📊 **Campañas**: Iniciar y controlar campañas de marcado
- ⚡ **WebSocket**: Eventos en tiempo real de Asterisk

## Autenticación

Actualmente la API no requiere autenticación (development mode).
En producción se implementará JWT tokens.

## Rate Limiting

No hay límite de requests en development.
En producción: 100 requests/minuto por IP.

## WebSocket

Conectar a: \`ws://localhost:3000/ws/events\`

Recibirás todos los eventos AMI en tiempo real.
        `,
        version: '1.0.0',
        contact: {
          name: 'API Support',
          email: 'support@example.com'
        },
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT'
        }
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Development server'
        },
        {
          url: 'http://localhost:3000',
          description: 'Local server'
        }
      ],
      tags: [
        { 
          name: 'Health', 
          description: 'Health check y estado del servidor' 
        },
        { 
          name: 'Colas', 
          description: 'Gestión de colas de Asterisk (Queues)' 
        },
        { 
          name: 'Agentes', 
          description: 'Gestión de agentes de call center' 
        },
        { 
          name: 'Endpoints', 
          description: 'Endpoints PJSIP (extensiones SIP)' 
        },
        { 
          name: 'Campañas', 
          description: 'Gestión de campañas de marcado predictivo/progresivo' 
        }
      ],
      components: {
        schemas: {
          Error: {
            type: 'object',
            properties: {
              success: { 
                type: 'boolean', 
                example: false 
              },
              error: { 
                type: 'string',
                example: 'Descripción del error'
              }
            }
          },
          SuccessResponse: {
            type: 'object',
            properties: {
              success: { 
                type: 'boolean', 
                example: true 
              },
              message: { 
                type: 'string',
                example: 'Operación exitosa'
              },
              data: {
                type: 'object',
                description: 'Datos de la respuesta'
              }
            }
          }
        },
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'JWT token para autenticación (no implementado aún)'
          }
        }
      },
      externalDocs: {
        description: 'Documentación de Asterisk AMI',
        url: 'https://wiki.asterisk.org/wiki/display/AST/Asterisk+Manager+Interface+%28AMI%29'
      }
    }
  };

  // Registrar Swagger
  await fastify.register(fastifySwagger, swaggerConfig);

  // Registrar Scalar UI (interfaz moderna)
  await fastify.register(ScalarApiReference, {
    routePrefix: '/docs',
    configuration: {
      // Tema
      theme: 'purple', // opciones: default, alternate, moon, purple, solarized, bluePlanet, saturn, kepler, mars, deepSpace
      
      // Layout
      layout: 'modern', // opciones: modern, classic
      
      // Mostrar todas las secciones expandidas por defecto
      defaultOpenAllTags: true,
      
      // Mostrar el sidebar
      showSidebar: true,
      
      // Configuración adicional
      spec: {
        url: '/docs/json'
      },
      
      // Personalización
      customCss: `
        .scalar-api-reference {
          --scalar-radius: 8px;
          --scalar-spacing: 16px;
        }
      `,
      
      // Metadata
      metaData: {
        title: 'Asterisk Dialer API - Documentación',
        description: 'Documentación interactiva de la API',
        ogDescription: 'API REST para gestión de dialer con Asterisk',
        ogTitle: 'Asterisk Dialer API',
        twitterCard: 'summary_large_image'
      }
    }
  });

  // Ruta para obtener el spec JSON
  fastify.get('/docs/json', async () => {
    return fastify.swagger();
  });

  // Log de rutas de documentación
  fastify.log.info('📚 Documentación disponible en: /docs');
  fastify.log.info('📄 OpenAPI spec en: /docs/json');
}

export default fp(swaggerPlugin, {
  name: 'swagger',
  dependencies: []
});
