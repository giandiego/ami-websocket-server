/**
 * JSON Schemas para validación y documentación de endpoints de agentes
 */

export const agentLoginSchema = {
  description: 'Conectar agente a una cola',
  tags: ['Agentes'],
  body: {
    type: 'object',
    required: ['interface', 'queue'],
    properties: {
      interface: {
        type: 'string',
        description: 'Interface PJSIP del agente (ej: PJSIP/1002)',
        example: 'PJSIP/1002'
      },
      queue: {
        type: 'string',
        description: 'Nombre de la cola a la que conectar',
        example: 'cola-ventas'
      },
      penalty: {
        type: 'integer',
        default: 0,
        minimum: 0,
        maximum: 100,
        description: 'Penalización del agente (0-100, menor es mejor)'
      },
      memberName: {
        type: 'string',
        default: '',
        description: 'Nombre descriptivo del agente',
        example: 'Juan Pérez'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Agente conectado exitosamente' },
        data: {
          type: 'object',
          properties: {
            interface: { type: 'string', example: 'PJSIP/1002' },
            queue: { type: 'string', example: 'cola-ventas' },
            timestamp: { type: 'number', example: 1234567890 }
          }
        }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: 'El agente ya está conectado a la cola' }
      }
    }
  }
};

export const agentLogoutSchema = {
  description: 'Desconectar agente de una cola',
  tags: ['Agentes'],
  body: {
    type: 'object',
    required: ['interface', 'queue'],
    properties: {
      interface: {
        type: 'string',
        description: 'Interface PJSIP del agente',
        example: 'PJSIP/1002'
      },
      queue: {
        type: 'string',
        description: 'Nombre de la cola',
        example: 'cola-ventas'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Agente desconectado exitosamente' }
      }
    },
    400: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string' }
      }
    }
  }
};

export const agentPauseSchema = {
  description: 'Pausar o despausar agente en una cola',
  tags: ['Agentes'],
  params: {
    type: 'object',
    required: ['interface'],
    properties: {
      interface: {
        type: 'string',
        description: 'Interface del agente (usar formato URI-encoded si tiene /)',
        example: 'PJSIP%2F1002'
      }
    }
  },
  body: {
    type: 'object',
    required: ['queue', 'paused'],
    properties: {
      queue: {
        type: 'string',
        description: 'Nombre de la cola',
        example: 'cola-ventas'
      },
      paused: {
        type: 'boolean',
        description: 'true para pausar, false para despausar',
        example: true
      },
      reason: {
        type: 'string',
        default: '',
        description: 'Razón de la pausa',
        example: 'Break'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            interface: { type: 'string' },
            queue: { type: 'string' },
            paused: { type: 'boolean' },
            reason: { type: 'string' }
          }
        }
      }
    }
  }
};

export const listAgentsSchema = {
  description: 'Listar todos los agentes conectados a colas',
  tags: ['Agentes'],
  querystring: {
    type: 'object',
    properties: {
      queue: {
        type: 'string',
        description: 'Filtrar por nombre de cola',
        example: 'cola-ventas'
      },
      status: {
        type: 'string',
        enum: ['available', 'busy', 'paused'],
        description: 'Filtrar por estado'
      }
    }
  },
  response: {
    200: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              interface: { type: 'string', example: 'PJSIP/1002' },
              queue: { type: 'string', example: 'cola-ventas' },
              status: { type: 'string', example: 'available' },
              paused: { type: 'boolean', example: false },
              pausedReason: { type: 'string', example: '' },
              callsTaken: { type: 'integer', example: 15 },
              lastCall: { type: 'integer', example: 1234567890 },
              penalty: { type: 'integer', example: 0 }
            }
          }
        }
      }
    }
  }
};
