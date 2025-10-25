/**
 * Service de Agentes
 * Contiene la lógica de negocio para gestión de agentes
 */
export class AgentService {
  constructor(fastify) {
    this.fastify = fastify;
    this.amiActions = fastify.amiActions;
    this.log = fastify.log;
  }

  /**
   * Conectar agente a una cola
   */
  async loginAgent({ interface: agentInterface, queue, penalty = 0, memberName = '' }) {
    try {
      const queueStatus = await this.amiActions.queueStatus(queue);
      const members = queueStatus.filter(e => e.event === 'QueueMember');
      const alreadyExists = members.some(m => 
        m.location === agentInterface || m.name === agentInterface
      );
      if (alreadyExists) {
        throw new Error('El agente ya está conectado a la cola');
      }
      await this.amiActions.queueAdd({
        interface: agentInterface,
        queue,
        penalty,
        memberName
      });
      this.log.info({ interface: agentInterface, queue }, 'Agente conectado');
      return {
        success: true,
        message: 'Agente conectado exitosamente',
        data: {
          interface: agentInterface,
          queue,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      this.log.error({ error, interface: agentInterface, queue }, 'Error al conectar agente');
      throw error;
    }
  }

  /**
   * Desconectar agente de una cola
   */
  async logoutAgent({ interface: agentInterface, queue }) {
    try {
      const queueStatus = await this.amiActions.queueStatus(queue);
      const members = queueStatus.filter(e => e.event === 'QueueMember');
      const exists = members.some(m => 
        m.location === agentInterface || m.name === agentInterface
      );
      if (!exists) {
        throw new Error('El agente no está conectado a esta cola');
      }
      await this.amiActions.queueRemove({ interface: agentInterface, queue });
      this.log.info({ interface: agentInterface, queue }, 'Agente desconectado');
      return {
        success: true,
        message: 'Agente desconectado exitosamente'
      };
    } catch (error) {
      this.log.error({ error, interface: agentInterface, queue }, 'Error al desconectar agente');
      throw error;
    }
  }

  /**
   * Pausar o despausar agente
   */
  async pauseAgent({ interface: agentInterface, queue, paused, reason = '' }) {
    try {
      await this.amiActions.queuePause({
        interface: agentInterface,
        queue,
        paused,
        reason
      });
      this.log.info(
        { interface: agentInterface, queue, paused, reason }, 
        `Agente ${paused ? 'pausado' : 'despausado'}`
      );
      return {
        success: true,
        message: paused ? 'Agente pausado' : 'Agente despausado',
        data: {
          interface: agentInterface,
          queue,
          paused,
          reason
        }
      };
    } catch (error) {
      this.log.error({ error, interface: agentInterface, queue }, 'Error al pausar/despausar agente');
      throw error;
    }
  }

  /**
   * Listar todos los agentes
   */
  async listAgents(filters = {}) {
    try {
      const events = await this.amiActions.queueStatus(filters.queue || null);
      let members = events.filter(e => e.event === 'QueueMember');

      // Aplicar filtros
      if (filters.status) {
        members = members.filter(m => {
          const status = this.getStatusText(m.status);
          return status === filters.status;
        });
      }

      const agents = members.map(m => ({
        interface: m.location || m.name,
        queue: m.queue,
        status: this.getStatusText(m.status),
        paused: m.paused === '1',
        pausedReason: m.pausedreason || '',
        callsTaken: parseInt(m.callstaken) || 0,
        lastCall: parseInt(m.lastcall) || 0,
        penalty: parseInt(m.penalty) || 0,
        memberName: m.membername || ''
      }));

      return {
        success: true,
        data: agents
      };
    } catch (error) {
      this.log.error({ error }, 'Error al listar agentes');
      throw error;
    }
  }

  /**
   * Obtener estadísticas de un agente
   */
  async getAgentStats(agentInterface, queue = null) {
    try {
      const events = await this.amiActions.queueStatus(queue);
      const members = events.filter(e => e.event === 'QueueMember');
      const agent = members.find(m => 
        m.location === agentInterface || m.name === agentInterface
      );
      if (!agent) {
        throw new Error('Agente no encontrado');
      }
      return {
        success: true,
        data: {
          interface: agent.location || agent.name,
          queue: agent.queue,
          status: this.getStatusText(agent.status),
          paused: agent.paused === '1',
          pausedReason: agent.pausedreason || '',
          callsTaken: parseInt(agent.callstaken) || 0,
          lastCall: parseInt(agent.lastcall) || 0,
          lastPause: parseInt(agent.lastpause) || 0,
          penalty: parseInt(agent.penalty) || 0,
          wrapuptime: parseInt(agent.wrapuptime) || 0
        }
      };
    } catch (error) {
      this.log.error({ error, interface: agentInterface }, 'Error al obtener stats de agente');
      throw error;
    }
  }

  /**
   * Convertir código de estado a texto legible
   */
  getStatusText(status) {
    const statusMap = {
      '0': 'unknown',
      '1': 'available',
      '2': 'ringing',
      '3': 'busy',
      '4': 'invalid',
      '5': 'unavailable',
      '6': 'onhold'
    };
    return statusMap[status] || 'unknown';
  }

  /**
   * Verificar si hay agentes disponibles en una cola
   */
  async hasAvailableAgents(queue) {
    try {
      const result = await this.listAgents({ queue });
      const available = result.data.filter(agent => 
        agent.status === 'available' && !agent.paused
      );
      
      return available.length > 0;
    } catch (error) {
      this.log.error({ error, queue }, 'Error al verificar agentes disponibles');
      return false;
    }
  }

  /**
   * Contar agentes disponibles por cola
   */
  async countAvailableAgents(queue) {
    try {
      const result = await this.listAgents({ queue });
      const available = result.data.filter(agent => 
        agent.status === 'available' && !agent.paused
      );
      
      return available.length;
    } catch (error) {
      this.log.error({ error, queue }, 'Error al contar agentes');
      return 0;
    }
  }
}
