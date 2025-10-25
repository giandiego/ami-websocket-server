import fp from 'fastify-plugin';

/**
 * Plugin que envuelve las acciones AMI y las convierte a promesas
 * Dependencia: ami-client plugin
 */
async function amiActionsPlugin(fastify, options) {
  
  /**
   * Helper: Ejecutar acción AMI simple y esperar respuesta
   * @param {Object} action - Acción AMI a ejecutar
   * @returns {Promise<Object>} - Respuesta de Asterisk
   */
  const executeAction = (action) => {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('AMI action timeout'));
      }, 10000);

      fastify.ami.action(action, (err, res) => {
        clearTimeout(timeout);
        if (err) return reject(err);
        
        // Verificar si hubo error en la respuesta
        if (res.response === 'Error') {
          return reject(new Error(res.message || 'AMI action failed'));
        }
        
        resolve(res);
      });
    });
  };

  /**
   * Helper: Ejecutar acción y recolectar eventos
   * @param {Object} action - Acción AMI
   * @param {Function} eventMatch - Función para filtrar eventos relevantes
   * @returns {Promise<Array>} - Array de eventos
   */
  const executeActionWithEvents = (action, eventMatch) => {
    return new Promise((resolve, reject) => {
      const events = [];
      const timeout = setTimeout(() => {
        clearTimeout(timeout);
        fastify.ami.removeListener('managerevent', listener);
        reject(new Error('AMI action timeout'));
      }, 15000);

      const listener = (event) => {
        // Filtrar eventos relevantes
        if (eventMatch(event)) {
          events.push(event);
        }
        
        // Detectar evento de completado
        if (event.event && event.event.includes('Complete')) {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          resolve(events);
        }
      };

      // Escuchar eventos
      fastify.ami.on('managerevent', listener);
      
      // Ejecutar acción
      fastify.ami.action(action, (err, res) => {
        if (err) {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          return reject(err);
        }
        
        if (res.response === 'Error') {
          clearTimeout(timeout);
          fastify.ami.removeListener('managerevent', listener);
          return reject(new Error(res.message || 'AMI action failed'));
        }
      });
    });
  };

  // Decorar Fastify con acciones AMI
  fastify.decorate('amiActions', {
    
    // ==================== COLAS ====================
    
    /**
     * Obtener estado de colas
     * @param {string} queueName - Nombre de cola (opcional)
     */
    async queueStatus(queueName = null) {
      const action = { action: 'QueueStatus' };
      if (queueName) action.queue = queueName;
      
      return executeActionWithEvents(
        action,
        (event) => event.event && (
          event.event === 'QueueParams' ||
          event.event === 'QueueMember' ||
          event.event === 'QueueEntry'
        )
      );
    },

    /**
     * Obtener resumen de colas
     */
    async queueSummary(queueName = null) {
      const action = { action: 'QueueSummary' };
      if (queueName) action.queue = queueName;
      
      return executeActionWithEvents(
        action,
        (event) => event.event === 'QueueSummary'
      );
    },

    // ==================== AGENTES ====================
    
    /**
     * Añadir agente a cola
     */
    async queueAdd({ interface: agentInterface, queue, penalty = 0, memberName = '' }) {
      return executeAction({
        action: 'QueueAdd',
        interface: agentInterface,
        queue,
        penalty,
        membername: memberName
      });
    },

    /**
     * Remover agente de cola
     */
    async queueRemove({ interface: agentInterface, queue }) {
      return executeAction({
        action: 'QueueRemove',
        interface: agentInterface,
        queue
      });
    },

    /**
     * Pausar/despausar agente
     */
    async queuePause({ interface: agentInterface, queue, paused, reason = '' }) {
      return executeAction({
        action: 'QueuePause',
        interface: agentInterface,
        queue,
        paused: paused ? 'true' : 'false',
        reason
      });
    },

    // ==================== ENDPOINTS PJSIP ====================
    
    /**
     * Listar todos los endpoints PJSIP
     */
    async pjsipShowEndpoints() {
      return executeActionWithEvents(
        { action: 'PJSIPShowEndpoints' },
        (event) => event.event === 'EndpointList'
      );
    },

    /**
     * Obtener detalle de un endpoint
     */
    async pjsipShowEndpoint(endpoint) {
      return executeActionWithEvents(
        { action: 'PJSIPShowEndpoint', endpoint },
        (event) => event.event === 'EndpointDetail'
      );
    },

    // ==================== LLAMADAS ====================
    
    /**
     * Originar llamada
     */
    async originate({ 
      channel, 
      context, 
      exten, 
      priority = 1, 
      timeout = 30000,
      callerid = '',
      variable = {},
      async = true
    }) {
      const action = {
        action: 'Originate',
        channel,
        context,
        exten,
        priority,
        timeout,
        async: async ? 'true' : 'false'
      };
      
      if (callerid) action.callerid = callerid;
      
      // Añadir variables personalizadas
      Object.keys(variable).forEach((key, index) => {
        action[`Variable${index > 0 ? index : ''}`] = `${key}=${variable[key]}`;
      });
      
      return executeAction(action);
    },

    /**
     * Colgar llamada
     */
    async hangup(channel) {
      return executeAction({
        action: 'Hangup',
        channel
      });
    },

    // ==================== CANALES ====================
    
    /**
     * Listar canales activos
     */
    async coreShowChannels() {
      return executeActionWithEvents(
        { action: 'CoreShowChannels' },
        (event) => event.event === 'CoreShowChannel'
      );
    },

    // ==================== EXTENSIONES ====================
    
    /**
     * Obtener variable de canal
     */
    async getvar(channel, variable) {
      return executeAction({
        action: 'Getvar',
        channel,
        variable
      });
    },

    /**
     * Establecer variable de canal
     */
    async setvar(channel, variable, value) {
      return executeAction({
        action: 'Setvar',
        channel,
        variable,
        value
      });
    }
  });

  fastify.log.info('AMI Actions plugin loaded');
}

export default fp(amiActionsPlugin, {
  name: 'ami-actions',
  dependencies: ['ami-client']
});
