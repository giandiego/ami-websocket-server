import fp from 'fastify-plugin';
import DialerService from '../services/dialer.service.js';

async function dialerPlugin(fastify, options) {
  const dialer = new DialerService(fastify);
  fastify.decorate('dialer', dialer);

  fastify.addHook('onClose', async () => {
    dialer.close();
  });

  fastify.log.info('Dialer plugin loaded');
}

export default fp(dialerPlugin, {
  name: 'dialer',
  dependencies: ['ami-client', 'ami-actions']
});