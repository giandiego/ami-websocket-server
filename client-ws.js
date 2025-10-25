import { WebSocket } from 'ws';

// Cliente WebSocket en el frontend
const ws = new WebSocket('ws://localhost:3000/ws/events');

ws.onopen = () => {
  console.log('Conectado al servidor');
  
  // Opcional: suscribirse a eventos específicos
  ws.send(JSON.stringify({
    type: 'subscribe',
    channels: ['ami:call', 'ami:queue']
  }));
};

function updateCallStatus(event) {
  const { type, data, timestamp } = event || {};
  const ts = timestamp ? new Date(timestamp).toISOString() : new Date().toISOString();
  console.log(`[AMI] Evento: ${type} @ ${ts}`);
  if (data) {
    const summary = {
      channel: data.channel,
      state: data.channelstatedesc || data.channelstate,
      caller: data.calleridnum,
      exten: data.exten,
      context: data.context,
      uniqueid: data.uniqueid
    };
    console.log('Detalles de llamada:', summary);
  }
}

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Evento recibido:', data);
  
  // Actualizar tu UI aquí
  if (data.channel === 'ami' || data.channel === 'ami:call') {
    // Manejar evento AMI
    updateCallStatus(data.event);
  }
};

ws.onerror = (error) => {
  console.error('Error WebSocket:', error);
};

ws.onclose = () => {
  console.log('Desconectado');
  // Implementar reconexión automática si es necesario
};