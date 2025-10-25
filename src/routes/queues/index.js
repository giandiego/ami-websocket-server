export default async function queueRoutes(fastify, options) {
  // Helpers para humanizar y mapear códigos
  const toInt = (v) => (v == null ? 0 : Number.parseInt(v) || 0);
  const toBool = (v) => String(v) === '1';
  const secondsToHuman = (s) => (s == null ? null : `${Math.floor(s / 60)}m ${s % 60}s`);
  const toISO = (s) => (s ? new Date(Number(s) * 1000).toISOString() : null);
  const deviceStateDesc = (s) => ({
    0: 'Desconocido',
    1: 'Libre',
    2: 'En uso',
    3: 'Ocupado',
    4: 'Inválido',
    5: 'No disponible',
    6: 'Timbrando',
    7: 'Timbrando/en uso',
    8: 'En espera'
  }[s] || 'Desconocido');
  const strategyDesc = (st) => ({
    rrmemory: 'Round Robin (memoria)',
    rrordered: 'Round Robin (ordenado)',
    leastrecent: 'Menos reciente',
    fewestcalls: 'Menos llamadas',
    random: 'Aleatorio',
    linear: 'Lineal',
    ringall: 'Timbrar todos'
  }[String(st).toLowerCase()] || st);

  /**
   * GET /api/queues
   * Listar estado de todas las colas (o una específica con ?name=QUEUE)
   */
  fastify.get('/', {
    schema: {
      description: 'Listar estado de colas (params, miembros y entradas)',
      tags: ['Colas'],
      querystring: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Nombre de la cola (opcional)' }
        }
      }
    }
  }, async (request, reply) => {
    try {
      const { name } = request.query || {};
      const events = await fastify.amiActions.queueStatus(name || null);

      const queuesMap = new Map();

      for (const e of events) {
        const qName = e.queue || name || 'unknown';
        if (!queuesMap.has(qName)) {
          queuesMap.set(qName, {
            name: qName,
            params: null,
            members: [],
            entries: []
          });
        }
        const q = queuesMap.get(qName);

        if (e.event === 'QueueParams') {
          q.params = {
            queue: e.queue,
            max: toInt(e.max),
            strategy: e.strategy,
            strategyDesc: strategyDesc(e.strategy),
            calls: toInt(e.calls),
            holdtimeSeconds: toInt(e.holdtime),
            holdtimeHuman: secondsToHuman(toInt(e.holdtime)),
            talktimeSeconds: toInt(e.talktime),
            talktimeHuman: secondsToHuman(toInt(e.talktime)),
            completed: toInt(e.completed),
            abandoned: toInt(e.abandoned),
            servicelevel: toInt(e.servicelevel),
            servicelevelPerf: parseFloat(e.servicelevelperf) || 0,
            servicelevelPerf2: parseFloat(e.servicelevelperf2) || 0,
            weight: toInt(e.weight)
          };
        } else if (e.event === 'QueueMember') {
          q.members.push({
            location: e.location || e.name,
            memberName: e.membername || e.name || '',
            status: toInt(e.status),
            statusDesc: deviceStateDesc(toInt(e.status)),
            paused: toBool(e.paused),
            pausedReason: e.pausedreason || '',
            incall: toBool(e.incall),
            membership: e.membership || '',
            interface: e.stateinterface || '',
            callsTaken: toInt(e.callstaken),
            lastCall: toInt(e.lastcall),
            lastCallIso: toISO(e.lastcall),
            lastPause: toInt(e.lastpause),
            lastPauseIso: toISO(e.lastpause),
            logintime: toInt(e.logintime),
            logintimeIso: toISO(e.logintime),
            wrapupTime: toInt(e.wrapuptime),
            penalty: toInt(e.penalty)
          });
        } else if (e.event === 'QueueEntry') {
          q.entries.push({
            callerid: e.calleridnum || e.callerid || '',
            position: toInt(e.position) || null,
            wait: toInt(e.wait) || null,
            waitHuman: secondsToHuman(toInt(e.wait)),
            channel: e.channel || ''
          });
        }
      }

      const queues = Array.from(queuesMap.values()).map((q) => ({
        ...q,
        stats: {
          membersInCall: q.members.filter((m) => m.incall).length,
          membersAvailable: q.members.filter((m) => m.status === 1 && !m.paused).length,
          callersInQueue: q.entries.length
        }
      }));

      return reply.code(200).send({ success: true, count: queues.length, data: { queues } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(503).send({ success: false, error: error.message || 'Error al obtener colas' });
    }
  });

  /**
   * GET /api/queues/summary
   * Listar resumen de colas
   */
  fastify.get('/summary', {
    schema: {
      description: 'Listar resumen de colas',
      tags: ['Colas']
    }
  }, async (request, reply) => {
    try {
      const events = await fastify.amiActions.queueSummary();
      const summaries = events
        .filter(e => e.event === 'QueueSummary')
        .map(e => ({
          queue: e.queue,
          loggedIn: parseInt(e.loggedin) || 0,
          available: parseInt(e.available) || 0,
          callers: parseInt(e.callers) || 0,
          holdtime: parseInt(e.holdtime) || 0
        }));

      return reply.code(200).send({ success: true, count: summaries.length, data: { summaries } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(503).send({ success: false, error: error.message || 'Error al obtener resumen de colas' });
    }
  });
}