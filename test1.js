// Import the framework and instantiate it
import Fastify from 'fastify'
const fastify = Fastify({
  logger: true
})

import AsteriskManager from 'asterisk-manager';

// }}

// connect to ami
const ami = new AsteriskManager(
    process.env.AMI_PORT || 5038,
    process.env.AMI_HOST || 'localhost',
    process.env.AMI_USER || 'panel_web',
    process.env.AMI_PASSWORD || 'Panel2025Secure!',
    true // eventos activados
);

// Connect on start
ami.keepConnected();

ami.on('connect', () => {
  fastify.log.info('AMI connected');
});

ami.on('disconnect', () => {
  fastify.log.error('AMI disconnected');
});

// Listen for any/all AMI events.
ami.on('managerevent', function(evt) {
    // fastify.log.info({ event: evt }, 'AMI Event received');
    // console.log(JSON.stringify(evt, null, 2));
    if (evt.event === 'Newchannel') {
      // vamos a decirle el estado de la llamada
      // {
        //   "event": "Newchannel",
        //   "privilege": "call,all",
        //   "timestamp": "1761414730.471018",
        //   "channel": "PJSIP/1002-00000020",
        //   "channelstate": "4",
        //   "channelstatedesc": "Ring",
        //   "calleridnum": "1002",
        //   "calleridname": "María García - cola-ventas",
        //   "connectedlinenum": "<unknown>",
        //   "connectedlinename": "<unknown>",
        //   "language": "en",
        //   "accountcode": "",
        //   "context": "cat2",
        //   "exten": "*72",
        //   "priority": "1",
        //   "uniqueid": "1761414730.200",
        //   "linkedid": "1761414730.200"
        // }
      // por ejemplo: el usuario 1002, esta marcando la extension x72
      // y la extension x72, esta marcando el usuario 1002
      // por lo tanto, la llamada es una llamada de voz
      console.log(`Nuevo evento Newchannel: ${evt.channel}`)
      console.log(`estado ${evt.channelstatedesc}`)
      console.log(`llamada de voz: ${evt.calleridnum} -> ${evt.exten}`)
      console.log(`llamada a ${evt.connectedlinenum}`)
      console.log(`exten ${evt.exten}`)
      console.log(`uniqueid ${evt.uniqueid}`)
    }

});

// Declare a route
fastify.get('/', async function handler (request, reply) {
  return { hello: 'world' }
})

// Run the server!
try {
  await fastify.listen({ port: 3000 })
} catch (err) {
  fastify.log.error(err)
  process.exit(1)
}