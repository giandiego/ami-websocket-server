export default async function wsEventsRoutes(fastify, options) {
  // Set para mantener todas las conexiones activas
  const connections = new Set();

  // Broadcast a todos los clientes conectados
  const broadcast = (data) => {
    const message = JSON.stringify(data);
    connections.forEach(socket => {
      if (socket.readyState === 1) { // OPEN
        socket.send(message);
      }
    });
  };

  // Escuchar eventos AMI y hacer broadcast
  fastify.amiEvents.on('ami:event', (eventData) => {
    broadcast({
      channel: 'ami',
      event: eventData
    });
  });

  // También puedes escuchar eventos específicos
  fastify.amiEvents.on('ami:newchannel', (eventData) => {
    broadcast({
      channel: 'ami:call',
      event: eventData
    });
  });

  // Ruta WebSocket
  fastify.get('/events', { websocket: true }, (socket, req) => {
    // Agregar conexión al set
    connections.add(socket);

    fastify.log.info(
      { clientIp: req.ip },
      `Cliente conectado. Total: ${connections.size}`
    );

    // Enviar mensaje de bienvenida
    socket.send(JSON.stringify({
      type: 'connected',
      message: 'Conectado al servidor de eventos AMI',
      timestamp: Date.now()
    }));

    // Manejar mensajes del cliente (opcional)
    socket.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        fastify.log.info({ data }, 'Mensaje recibido del cliente');

        // Puedes procesar comandos del cliente aquí
        if (data.type === 'subscribe') {
          // Suscribir a eventos específicos
          socket.send(JSON.stringify({
            type: 'subscribed',
            channels: data.channels
          }));
        }
      } catch (err) {
        fastify.log.error(err, 'Error procesando mensaje del cliente');
      }
    });

    // Manejar desconexión
    socket.on('close', () => {
      connections.delete(socket);
      fastify.log.info(
        `Cliente desconectado. Total: ${connections.size}`
      );
    });

    // Manejar errores
    socket.on('error', (err) => {
      fastify.log.error(err, 'Error en WebSocket');
      connections.delete(socket);
    });
  });
}