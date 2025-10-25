import fp from 'fastify-plugin';
import AsteriskManager from 'asterisk-manager';
import EventEmitter from 'events';

class AMIEventBus extends EventEmitter {}

async function amiClientPlugin(fastify, options) {
  const amiEventBus = new AMIEventBus();
  
  const ami = new AsteriskManager(
    process.env.AMI_PORT || 5038,
    process.env.AMI_HOST || 'localhost',
    process.env.AMI_USER || 'admin',
    process.env.AMI_PASSWORD || 'secret',
    true // eventos activados
  );

  // Conectar al iniciar
  ami.keepConnected();

  // Escuchar eventos de AMI y reemitirlos
  ami.on('managerevent', (event) => {
    // fastify.log.info({ event: event.event }, 'AMI Event received');
    
    // Emitir evento para que otros lo escuchen
    amiEventBus.emit('ami:event', {
      type: event.event,
      data: event,
      timestamp: Date.now()
    });
  });

  // Eventos específicos que podrías querer capturar
  const interestingEvents = [
    'Newchannel',
    'Hangup',
    'Bridge',
    'QueueMemberStatus',
    'PeerStatus'
  ];

  interestingEvents.forEach(eventType => {
    ami.on(eventType.toLowerCase(), (event) => {
      amiEventBus.emit(`ami:${eventType.toLowerCase()}`, {
        type: eventType,
        data: event,
        timestamp: Date.now()
      });
    });
  });

  // Manejar desconexiones
  ami.on('disconnect', () => {
    fastify.log.error('AMI disconnected');
  });

  ami.on('connect', () => {
    fastify.log.info('AMI connected');
  });

  // Decorar Fastify con el cliente AMI y el event bus
  fastify.decorate('ami', ami);
  fastify.decorate('amiEvents', amiEventBus);

  // Cerrar conexión cuando se cierra el servidor
  fastify.addHook('onClose', async (instance) => {
    ami.disconnect();
  });
}

export default fp(amiClientPlugin, {
  name: 'ami-client',
  dependencies: []
});