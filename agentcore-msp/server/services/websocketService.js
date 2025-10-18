// WebSocket Service - Real-time communication with clients
const WebSocket = require('ws');

class WebSocketService {
  constructor(wss) {
    this.wss = wss;
    this.clients = new Map();
    this.isInitialized = false;
  }

  initialize() {
    console.log('🔌 Initializing WebSocket Service...');
    
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      
      this.clients.set(clientId, {
        ws,
        id: clientId,
        connectedAt: new Date(),
        lastActivity: new Date(),
        subscriptions: new Set()
      });

      console.log(`📱 Client ${clientId} connected. Total clients: ${this.clients.size}`);

      ws.on('message', (message) => {
        this.handleMessage(clientId, message);
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
        console.log(`📱 Client ${clientId} disconnected. Total clients: ${this.clients.size}`);
      });

      ws.on('error', (error) => {
        console.error(`WebSocket error for client ${clientId}:`, error);
        this.clients.delete(clientId);
      });

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'welcome',
        clientId,
        timestamp: new Date().toISOString()
      });
    });

    this.isInitialized = true;
    console.log('✅ WebSocket Service initialized');
  }

  handleMessage(clientId, message) {
    try {
      const data = JSON.parse(message);
      const client = this.clients.get(clientId);
      
      if (!client) return;

      client.lastActivity = new Date();

      switch (data.type) {
        case 'subscribe':
          this.handleSubscription(clientId, data.channel);
          break;
        case 'unsubscribe':
          this.handleUnsubscription(clientId, data.channel);
          break;
        case 'ping':
          this.sendToClient(clientId, { type: 'pong', timestamp: new Date().toISOString() });
          break;
        default:
          console.log(`Unknown message type from ${clientId}:`, data.type);
      }
    } catch (error) {
      console.error(`Error handling message from ${clientId}:`, error);
    }
  }

  handleSubscription(clientId, channel) {
    const client = this.clients.get(clientId);
    if (client) {
      client.subscriptions.add(channel);
      this.sendToClient(clientId, {
        type: 'subscribed',
        channel,
        timestamp: new Date().toISOString()
      });
      console.log(`📡 Client ${clientId} subscribed to ${channel}`);
    }
  }

  handleUnsubscription(clientId, channel) {
    const client = this.clients.get(clientId);
    if (client) {
      client.subscriptions.delete(channel);
      this.sendToClient(clientId, {
        type: 'unsubscribed',
        channel,
        timestamp: new Date().toISOString()
      });
      console.log(`📡 Client ${clientId} unsubscribed from ${channel}`);
    }
  }

  sendToClient(clientId, data) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(data));
    }
  }

  broadcast(data, channel = null) {
    const message = JSON.stringify(data);
    let sentCount = 0;

    for (const [clientId, client] of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        // If channel is specified, only send to subscribed clients
        if (!channel || client.subscriptions.has(channel)) {
          client.ws.send(message);
          sentCount++;
        }
      }
    }

    console.log(`📢 Broadcast sent to ${sentCount} clients${channel ? ` on channel ${channel}` : ''}`);
  }

  // Send agent insights in real-time
  broadcastAgentInsight(insight) {
    this.broadcast({
      type: 'agent_insight',
      data: insight,
      timestamp: new Date().toISOString()
    }, 'insights');
  }

  // Send agent actions in real-time
  broadcastAgentAction(action) {
    this.broadcast({
      type: 'agent_action',
      data: action,
      timestamp: new Date().toISOString()
    }, 'actions');
  }

  // Send system alerts
  broadcastAlert(alert) {
    this.broadcast({
      type: 'alert',
      data: alert,
      timestamp: new Date().toISOString()
    }, 'alerts');
  }

  // Send metric updates
  broadcastMetrics(metrics) {
    this.broadcast({
      type: 'metrics_update',
      data: metrics,
      timestamp: new Date().toISOString()
    }, 'metrics');
  }

  generateClientId() {
    return 'client_' + Math.random().toString(36).substr(2, 9);
  }

  getConnectionCount() {
    return this.clients.size;
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      connections: this.clients.size,
      channels: this.getActiveChannels()
    };
  }

  getActiveChannels() {
    const channels = new Set();
    for (const client of this.clients.values()) {
      for (const subscription of client.subscriptions) {
        channels.add(subscription);
      }
    }
    return Array.from(channels);
  }
}

module.exports = WebSocketService;
