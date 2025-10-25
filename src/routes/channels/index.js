export default async function channelsRoutes(fastify, options) {
  // Helpers para tiempos
  const toInt = (v) => (v == null ? 0 : Number.parseInt(v) || 0);
  const secondsToHuman = (s) => (s == null ? null : `${Math.floor(s / 60)}m ${s % 60}s`);
  const durationToSeconds = (d) => {
    if (!d) return null;
    if (typeof d === 'string' && d.includes(':')) {
      const [hh, mm, ss] = d.split(':').map((x) => Number(x));
      if ([hh, mm, ss].some((n) => Number.isNaN(n))) return null;
      return hh * 3600 + mm * 60 + ss;
    }
    return toInt(d);
  };

  /**
   * GET /api/channels
   * Listar canales activos
   */
  fastify.get('/', {
    schema: {
      description: 'Listar canales activos (CoreShowChannel)',
      tags: ['Canales']
    }
  }, async (request, reply) => {
    try {
      const events = await fastify.amiActions.coreShowChannels();
      // console.log('coreShowChannels:', events); // remover ruido de logs
      const channels = events
        .filter(e => e.event === 'CoreShowChannel')
        .map(e => {
          const durSec = durationToSeconds(e.duration || e.seconds);
          return {
            channel: e.channel,
            uniqueid: e.uniqueid,
            calleridnum: e.calleridnum || e.callerid,
            calleridname: e.calleridname || '',
            connectedlinenum: e.connectedlinenum || '',
            connectedlinename: e.connectedlinename || '',
            accountcode: e.accountcode || '',
            bridgedchannel: e.bridgedchannel || '',
            durationSeconds: durSec,
            durationHuman: secondsToHuman(durSec),
            channelstate: toInt(e.channelstate),
            channelstatedesc: e.channelstatedesc,
            context: e.context,
            exten: e.exten,
            priority: toInt(e.priority),
            application: e.application,
            applicationdata: e.applicationdata,
            bridgeid: e.bridgeid
          };
        });

      return reply.code(200).send({ success: true, count: channels.length, data: { channels } });
    } catch (error) {
      fastify.log.error(error);
      return reply.code(503).send({ success: false, error: error.message || 'Error al obtener canales' });
    }
  });
}