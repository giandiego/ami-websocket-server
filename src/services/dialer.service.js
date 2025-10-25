import EventEmitter from 'events';

/**
 * DialerService: gestiona campañas, leads y origina llamadas según disponibilidad
 * - Escucha eventos AMI para actualizar estados de leads
 * - Loop de evaluación periódico según ratio y agentes disponibles
 */
export default class DialerService extends EventEmitter {
  constructor(fastify) {
    super();
    this.fastify = fastify;
    this.campaigns = new Map(); // id -> campaign
    this.nextId = 1;
    this.loopIntervalMs = Number(process.env.DIALER_LOOP_MS || 1000);
    this.timer = null;

    // Suscripción a eventos AMI
    this.fastify.amiEvents.on('ami:event', (evt) => this.handleAmiEvent(evt));

    // Iniciar loop
    this.startLoop();
  }

  close() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  // ======================== Campañas ========================
  createCampaign({ name, queueName, ratio = 1, dialTimeout = 30000, callerId = '', context, exten, priority = 1, accountCode = '' }) {
    const id = String(this.nextId++);
    const campaign = {
      id,
      name,
      queueName,
      status: 'idle', // idle | running | stopped | paused
      ratio: Number(ratio) || 1,
      dialTimeout: Number(dialTimeout) || 30000,
      callerId: callerId || '',
      context: context || process.env.DIALER_CONTEXT || 'dialer-queue',
      exten: exten || process.env.DIALER_EXTEN || 's',
      priority: Number(priority) || 1,
      accountCode: accountCode || '',
      leads: [], // { id, number, name, state, attempts, lastAttemptAt, channel }
      active: new Map(), // leadId -> { channel, uniqueid }
      metrics: { total: 0, pending: 0, dialing: 0, answered: 0, failed: 0 }
    };
    this.campaigns.set(id, campaign);
    return campaign;
  }

  listCampaigns() {
    return Array.from(this.campaigns.values()).map((c) => this._stats(c));
  }

  getCampaign(id) {
    const c = this.campaigns.get(String(id));
    if (!c) throw new Error('Campaign not found');
    return this._stats(c);
  }

  updateCampaign(id, changes = {}) {
    const c = this.campaigns.get(String(id));
    if (!c) throw new Error('Campaign not found');
    const allowed = ['name','queueName','ratio','dialTimeout','callerId','context','exten','priority','accountCode','status'];
    for (const key of Object.keys(changes)) {
      if (!allowed.includes(key)) continue;
      const val = changes[key];
      if (key === 'ratio' || key === 'dialTimeout' || key === 'priority') c[key] = Number(val);
      else if (key === 'status') {
        // Permitir pausar/continuar; si se setea 'running' o 'stopped'
        c.status = String(val);
        if (c.status === 'stopped') c.active.clear();
      } else {
        c[key] = val;
      }
    }
    return this._stats(c);
  }

  addLeads(id, leads = []) {
    const c = this.campaigns.get(String(id));
    if (!c) throw new Error('Campaign not found');
    const added = [];
    for (const l of leads) {
      const leadId = `${c.id}-${c.leads.length + 1}`;
      const lead = {
        id: leadId,
        number: String(l.number),
        name: l.name || '',
        state: 'pending', // pending | dialing | ringing | answered | failed | noanswer | busy
        attempts: 0,
        lastAttemptAt: null,
        channel: null
      };
      c.leads.push(lead);
      added.push(lead);
    }
    return { count: added.length, leads: added };
  }

  startCampaign(id) {
    const c = this.campaigns.get(String(id));
    if (!c) throw new Error('Campaign not found');
    c.status = 'running';
    return this._stats(c);
  }

  stopCampaign(id) {
    const c = this.campaigns.get(String(id));
    if (!c) throw new Error('Campaign not found');
    c.status = 'stopped';
    // Limpiar activos
    c.active.clear();
    // No colgamos canales automáticamente; se asume que el dialplan gestiona
    return this._stats(c);
  }

  deleteCampaign(id) {
    const cid = String(id);
    const c = this.campaigns.get(cid);
    if (!c) throw new Error('Campaign not found');
    // Detener por seguridad
    c.status = 'stopped';
    c.active.clear();
    this.campaigns.delete(cid);
    return { id: cid, deleted: true };
  }

  // ======================== Loop ========================
  startLoop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(async () => {
      try {
        // Evaluar campañas en ejecución
        for (const c of this.campaigns.values()) {
          if (c.status !== 'running') continue;
          await this.evaluateCampaign(c);
        }
      } catch (err) {
        this.fastify.log.error({ err }, 'Dialer loop error');
      }
    }, this.loopIntervalMs);
  }

  async evaluateCampaign(campaign) {
    // 1) Obtener disponibilidad de agentes en la cola
    const events = await this.fastify.amiActions.queueStatus(campaign.queueName);
    const members = events.filter(e => e.event === 'QueueMember');
    const available = members.filter(m => String(m.status) === '1' && m.paused !== '1' && m.incall !== '1').length;

    console.log('agent:s', members);

    // 2) Calcular máximo de marcaciones concurrentes
    const allowedDials = Math.max(0, Math.floor(available * campaign.ratio));
    const currentActive = campaign.active.size;
    const toDial = allowedDials - currentActive;

    this.fastify.log.debug({ available, ratio: campaign.ratio, allowedDials, currentActive, toDial }, 'Dialer evaluate');

    if (toDial <= 0) return; // nada para marcar

    // Evitar marcar el mismo número si ya está en curso (dialing/ringing)
    const activeNumbers = new Set(
      campaign.leads
        .filter(l => l.state === 'dialing' || l.state === 'ringing')
        .map(l => l.number)
    );

    const pendingLeads = campaign.leads.filter(
      l => l.state === 'pending' && !activeNumbers.has(l.number)
    );

    const batch = pendingLeads.slice(0, toDial);

    for (const lead of batch) {
      try {
        await this.originateLead(campaign, lead);
      } catch (err) {
        this.fastify.log.error({ err, lead }, 'Originate failed');
        lead.state = 'failed';
      }
    }
  }

  async originateLead(campaign, lead) {
    lead.state = 'dialing';
    lead.attempts += 1;
    lead.lastAttemptAt = Date.now();

    const channel = `Local/${lead.number}@anexos-dialer/n`; // Deshabilita optimización y asegura ambas patas

    // Registrar activo inmediatamente para que el loop no duplique marcaciones
    campaign.active.set(lead.id, { channel: null, uniqueid: null });

    try {
      const res = await this.fastify.amiActions.originate({
        channel,
        context: campaign.context || 'dialer-queue',
        exten: 's',
        priority: campaign.priority,
        timeout: campaign.dialTimeout,
        callerid: campaign.callerId,
        variable: {
          __CAMPAIGN_ID: campaign.id,
          __LEAD_ID: lead.id,
          __QUEUE_NAME: campaign.queueName,
          __ACCOUNT_CODE: campaign.accountCode,
          __DIAL_TIMEOUT_SEC: Math.ceil(campaign.dialTimeout / 1000)
        },
        async: true
      });

      // Guardar canal si disponible
      if (res && res.channel) {
        lead.channel = res.channel;
        campaign.active.set(lead.id, { channel: res.channel, uniqueid: res.uniqueid });
      }
      return res;
    } catch (err) {
      // Revertir registro activo si falla
      campaign.active.delete(lead.id);
      lead.state = 'failed';
      throw err;
    }
  }

  // ======================== Eventos AMI ========================
  handleAmiEvent(evt) {
    const { type, data } = evt; // type: nombre del evento AMI
    // Usar número para correlacionar con lead
    const chan = data.channel || data.destchannel || '';

    // Buscar lead por canal PJSIP/<number>
    const leadMatch = this.findLeadByChannel(chan);
    if (!leadMatch) return; // ignorar eventos no relevantes

    const { campaign, lead } = leadMatch;

    if (type === 'Newchannel') {
      // canal creado, puede pasar a ringing según estado
      // sin cambio explícito
    } else if (type === 'DialBegin') {
      lead.state = 'dialing';
    } else if (type === 'DialEnd') {
      // resultado de intento
      // si answered en el bridge lo actualizaremos allí
    } else if (type === 'Bridge') {
      lead.state = 'answered';
      campaign.active.delete(lead.id);
    } else if (type === 'Hangup') {
      // mapear causa si disponible
      const causeTxt = (data['cause-txt'] || '').toLowerCase();
      if (causeTxt.includes('busy')) lead.state = 'busy';
      else if (causeTxt.includes('no answer')) lead.state = 'noanswer';
      else if (causeTxt.includes('congestion')) lead.state = 'failed';
      else if (lead.state !== 'answered') lead.state = 'failed';
      campaign.active.delete(lead.id);
    }
  }

  findLeadByChannel(channel) {
    if (!channel) return null;
    // Buscar por prefijo PJSIP/<number>
    for (const c of this.campaigns.values()) {
      for (const l of c.leads) {
        if (channel.startsWith(`PJSIP/${l.number}`)) {
          return { campaign: c, lead: l };
        }
      }
    }
    return null;
  }

  _stats(c) {
    const metrics = {
      total: c.leads.length,
      pending: c.leads.filter(l => l.state === 'pending').length,
      dialing: c.leads.filter(l => l.state === 'dialing' || l.state === 'ringing').length,
      answered: c.leads.filter(l => l.state === 'answered').length,
      failed: c.leads.filter(l => l.state === 'failed' || l.state === 'busy' || l.state === 'noanswer').length
    };
    return { ...c, metrics };
  }
}