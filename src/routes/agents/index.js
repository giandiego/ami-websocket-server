import { 
  agentLoginSchema, 
  agentLogoutSchema, 
  agentPauseSchema,
  listAgentsSchema
} from '../../schemas/agent.schema.js';
import { AgentService } from '../../services/agent.service.js';

/**
 * Rutas de Agentes
 * Prefijo: /api/agents
 */
export default async function agentRoutes(fastify, options) {
  const agentService = new AgentService(fastify);

  /**
   * GET /api/agents
   * Listar todos los agentes
   */
  fastify.get('/', {
    schema: listAgentsSchema
  }, async (request, reply) => {
    try {
      const filters = {
        queue: request.query.queue,
        status: request.query.status
      };
      
      const result = await agentService.listAgents(filters);
      return reply.code(200).send(result);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error.message || 'Error al listar agentes'
      });
    }
  });

  /**
   * GET /api/agents/:interface/stats
   * Obtener estadísticas de un agente
   */
  fastify.get('/:interface/stats', {
    schema: {
      description: 'Obtener estadísticas de un agente específico',
      tags: ['Agentes'],
      params: {
        type: 'object',
        properties: {
          interface: {
            type: 'string',
            description: 'Interface del agente (URI-encoded)',
            example: 'PJSIP%2F1002'
          }
        }
      },
      querystring: {
        type: 'object',
        properties: {
          queue: {
            type: 'string',
            description: 'Filtrar por cola específica'
          }
        }
      }
    }
  }, async (request, reply) => {
    try {
      const { interface: iface } = request.params;
      const { queue } = request.query;
      
      // Decodificar interface (por si viene con %2F en lugar de /)
      const decodedInterface = decodeURIComponent(iface);
      
      const result = await agentService.getAgentStats(decodedInterface, queue);
      return reply.code(200).send(result);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({
        success: false,
        error: error.message || 'Agente no encontrado'
      });
    }
  });

  /**
   * POST /api/agents/login
   * Conectar agente a una cola
   */
  fastify.post('/login', {
    schema: agentLoginSchema
  }, async (request, reply) => {
    try {
      const result = await agentService.loginAgent(request.body);
      return reply.code(200).send(result);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(400).send({
        success: false,
        error: error.message || 'Error al conectar agente'
      });
    }
  });

  /**
   * POST /api/agents/logout
   * Desconectar agente de una cola
   */
  fastify.post('/logout', {
    schema: agentLogoutSchema
  }, async (request, reply) => {
    try {
      const result = await agentService.logoutAgent(request.body);
      return reply.code(200).send(result);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(400).send({
        success: false,
        error: error.message || 'Error al desconectar agente'
      });
    }
  });

  /**
   * POST /api/agents/:interface/pause
   * Pausar o despausar agente
   */
  fastify.post('/:interface/pause', {
    schema: agentPauseSchema
  }, async (request, reply) => {
    try {
      const { interface: iface } = request.params;
      const decodedInterface = decodeURIComponent(iface);
      
      const result = await agentService.pauseAgent({
        interface: decodedInterface,
        ...request.body
      });
      
      return reply.code(200).send(result);
    } catch (error) {
      fastify.log.error(error);
      return reply.code(400).send({
        success: false,
        error: error.message || 'Error al pausar/despausar agente'
      });
    }
  });

  /**
   * GET /api/agents/available/:queue
   * Verificar si hay agentes disponibles en una cola
   */
  fastify.get('/available/:queue', {
    schema: {
      description: 'Verificar disponibilidad de agentes en una cola',
      tags: ['Agentes'],
      params: {
        type: 'object',
        properties: {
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
            queue: { type: 'string' },
            hasAvailable: { type: 'boolean' },
            count: { type: 'integer' }
          }
        }
      }
    }
  }, async (request, reply) => {
    try {
      const { queue } = request.params;
      const count = await agentService.countAvailableAgents(queue);
      
      return reply.code(200).send({
        success: true,
        queue,
        hasAvailable: count > 0,
        count
      });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error.message
      });
    }
  });
}
