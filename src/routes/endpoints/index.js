export default async function endpointsRoutes(fastify, options) {
  /**
   * GET /api/endpoints
   * Listar todos los endpoints PJSIP
   */
  fastify.get('/', {
    schema: {
      description: 'Listar endpoints PJSIP (EndpointList)',
      tags: ['Endpoints']
    }
  }, async (request, reply) => {
    try {
      const events = await fastify.amiActions.pjsipShowEndpoints();
      const endpoints = events
        .filter(e => e.event === 'EndpointList')
        .map(e => ({
          objectName: e.objectname,
          aors: e.aors,
          transport: e.transport,
          contacts: e.contacts ? e.contacts.split(',').map(s => s.trim()).filter(Boolean) : [],
          status: e.status,
          statusDesc: e.status,
          registered: /available|reachable/i.test(e.status)
        }));

      return reply.code(200).send({ success: true, count: endpoints.length, data: { endpoints } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(503).send({ success: false, error: error.message || 'Error al obtener endpoints' });
    }
  });
}