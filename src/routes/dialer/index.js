export default async function dialerRoutes(fastify, options) {
  // Schemas simples
  const CampaignCreateSchema = {
    body: {
      type: 'object',
      required: ['name', 'queueName'],
      properties: {
        name: { type: 'string', description: 'Nombre de la campaña', example: 'campaña-ventas' },
        queueName: { type: 'string', description: 'Cola asociada', example: 'cola-ventas' },
        ratio: { type: 'number', description: 'Marcaciones por agente disponible', example: 1 },
        dialTimeout: { type: 'number', description: 'Timeout de llamada en ms', example: 30000 },
        callerId: { type: 'string', description: 'CallerID para las llamadas', example: 'Ventas <1000>' },
        context: { type: 'string', description: 'Contexto del dialplan', example: 'dialer-queue' },
        exten: { type: 'string', description: 'Extensión del dialplan', example: 's' },
        priority: { type: 'number', description: 'Prioridad del dialplan', example: 1 },
        accountCode: { type: 'string', description: 'Código de cuenta para tracking', example: 'DIALER-VENTAS' }
      }
    }
  };

  const CampaignUpdateSchema = {
    body: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        queueName: { type: 'string' },
        ratio: { type: 'number' },
        dialTimeout: { type: 'number' },
        callerId: { type: 'string' },
        context: { type: 'string' },
        exten: { type: 'string' },
        priority: { type: 'number' },
        accountCode: { type: 'string' },
        status: { type: 'string', enum: ['idle','running','stopped','paused'] }
      }
    }
  };

  const LeadsAddSchema = {
    body: {
      type: 'object',
      required: ['leads'],
      properties: {
        leads: {
          type: 'array',
          items: {
            type: 'object',
            required: ['number'],
            properties: {
              number: { type: 'string', description: 'Número destino', example: '1003' },
              name: { type: 'string', description: 'Nombre del lead', example: 'Cliente' }
            }
          }
        }
      }
    }
  };

  // Crear campaña
  fastify.post('/campaigns', { schema: { description: 'Crear campaña de dialer', tags: ['Campañas'], ...CampaignCreateSchema } }, async (request, reply) => {
    try {
      const campaign = fastify.dialer.createCampaign(request.body);
      return reply.code(201).send({ success: true, data: { campaign } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(400).send({ success: false, error: error.message });
    }
  });

  // Listar campañas
  fastify.get('/campaigns', { schema: { description: 'Listar campañas', tags: ['Campañas'] } }, async (request, reply) => {
    try {
      const campaigns = fastify.dialer.listCampaigns();
      return reply.code(200).send({ success: true, count: campaigns.length, data: { campaigns } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(503).send({ success: false, error: error.message });
    }
  });

  // Obtener campaña por id
  fastify.get('/campaigns/:id', { schema: { description: 'Obtener campaña', tags: ['Campañas'] } }, async (request, reply) => {
    try {
      const campaign = fastify.dialer.getCampaign(request.params.id);
      return reply.code(200).send({ success: true, data: { campaign } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });

  // Actualizar campaña
  fastify.patch('/campaigns/:id', { schema: { description: 'Actualizar campaña', tags: ['Campañas'], ...CampaignUpdateSchema } }, async (request, reply) => {
    try {
      const campaign = fastify.dialer.updateCampaign(request.params.id, request.body);
      return reply.code(200).send({ success: true, data: { campaign } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });

  // Agregar leads
  fastify.post('/campaigns/:id/leads', { schema: { description: 'Agregar leads a campaña', tags: ['Campañas'], ...LeadsAddSchema } }, async (request, reply) => {
    try {
      const res = fastify.dialer.addLeads(request.params.id, request.body.leads);
      return reply.code(200).send({ success: true, data: res });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });

  // Iniciar campaña
  fastify.post('/campaigns/:id/start', { schema: { description: 'Iniciar campaña', tags: ['Campañas'] } }, async (request, reply) => {
    try {
      const campaign = fastify.dialer.startCampaign(request.params.id);
      return reply.code(200).send({ success: true, data: { campaign } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });

  // Detener campaña
  fastify.post('/campaigns/:id/stop', { schema: { description: 'Detener campaña', tags: ['Campañas'] } }, async (request, reply) => {
    try {
      const campaign = fastify.dialer.stopCampaign(request.params.id);
      return reply.code(200).send({ success: true, data: { campaign } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });

  // Eliminar campaña
  fastify.delete('/campaigns/:id', { schema: { description: 'Eliminar campaña', tags: ['Campañas'] } }, async (request, reply) => {
    try {
      const result = fastify.dialer.deleteCampaign(request.params.id);
      return reply.code(200).send({ success: true, data: result });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(404).send({ success: false, error: error.message });
    }
  });
}