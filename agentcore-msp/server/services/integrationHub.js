// Integration Hub - Manages all external system integrations
const EventEmitter = require('events');

class IntegrationHub extends EventEmitter {
  constructor() {
    super();
    this.integrations = new Map();
    this.isInitialized = false;
    this.syncSchedules = new Map();
  }

  async initialize() {
    console.log('🔗 Initializing Integration Hub...');
    
    try {
      await this.loadIntegrations();
      this.setupSyncSchedules();
      
      this.isInitialized = true;
      console.log('✅ Integration Hub initialized');
      
    } catch (error) {
      console.error('❌ Integration Hub initialization failed:', error);
      throw error;
    }
  }

  async loadIntegrations() {
    try {
      const database = require('../database/database');
      
      const integrations = await database.all(`
        SELECT * FROM integrations 
        WHERE status = 'active'
        ORDER BY integration_type, name
      `);

      integrations.forEach(integration => {
        this.integrations.set(integration.id, {
          ...integration,
          lastSync: integration.last_sync ? new Date(integration.last_sync) : null,
          config: JSON.parse(integration.config || '{}')
        });
      });

      console.log(`📊 Loaded ${integrations.length} active integrations`);
      
    } catch (error) {
      console.error('Failed to load integrations:', error);
    }
  }

  setupSyncSchedules() {
    // Setup periodic sync schedules for different integration types
    const schedules = {
      'PSA': 300000,      // 5 minutes
      'RMM': 600000,      // 10 minutes  
      'CRM': 900000,      // 15 minutes
      'Financial': 1800000 // 30 minutes
    };

    for (const [type, interval] of Object.entries(schedules)) {
      this.syncSchedules.set(type, setInterval(() => {
        this.syncIntegrationType(type);
      }, interval));
    }

    console.log('📅 Integration sync schedules configured');
  }

  async syncIntegrationType(type) {
    const integrations = Array.from(this.integrations.values())
      .filter(integration => integration.integration_type === type);

    for (const integration of integrations) {
      try {
        await this.syncIntegration(integration);
      } catch (error) {
        console.error(`Sync failed for ${integration.name}:`, error);
      }
    }
  }

  async syncIntegration(integration) {
    console.log(`🔄 Syncing ${integration.name}...`);
    
    try {
      // Simulate data sync (in real implementation, this would call actual APIs)
      const syncResult = await this.performSync(integration);
      
      // Update last sync time
      const database = require('../database/database');
      await database.run(
        'UPDATE integrations SET last_sync = ? WHERE id = ?',
        [new Date().toISOString(), integration.id]
      );

      this.emit('syncComplete', {
        integrationId: integration.id,
        name: integration.name,
        type: integration.integration_type,
        result: syncResult
      });

      console.log(`✅ ${integration.name} sync completed`);
      
    } catch (error) {
      console.error(`❌ ${integration.name} sync failed:`, error);
      this.emit('syncError', {
        integrationId: integration.id,
        name: integration.name,
        error: error.message
      });
    }
  }

  async performSync(integration) {
    // Simulate different sync operations based on integration type
    switch (integration.integration_type) {
      case 'PSA':
        return await this.syncPSAData(integration);
      case 'RMM':
        return await this.syncRMMData(integration);
      case 'CRM':
        return await this.syncCRMData(integration);
      case 'Financial':
        return await this.syncFinancialData(integration);
      default:
        throw new Error(`Unknown integration type: ${integration.integration_type}`);
    }
  }

  async syncPSAData(integration) {
    // Simulate PSA data sync (tickets, time entries, etc.)
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      tickets: Math.floor(Math.random() * 50) + 10,
      timeEntries: Math.floor(Math.random() * 200) + 50,
      clients: Math.floor(Math.random() * 10) + 5
    };
  }

  async syncRMMData(integration) {
    // Simulate RMM data sync (device status, alerts, etc.)
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return {
      devices: Math.floor(Math.random() * 100) + 50,
      alerts: Math.floor(Math.random() * 20) + 5,
      patches: Math.floor(Math.random() * 30) + 10
    };
  }

  async syncCRMData(integration) {
    // Simulate CRM data sync (contacts, opportunities, etc.)
    await new Promise(resolve => setTimeout(resolve, 1200));
    
    return {
      contacts: Math.floor(Math.random() * 30) + 10,
      opportunities: Math.floor(Math.random() * 15) + 5,
      activities: Math.floor(Math.random() * 40) + 20
    };
  }

  async syncFinancialData(integration) {
    // Simulate financial data sync (invoices, payments, etc.)
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      invoices: Math.floor(Math.random() * 25) + 10,
      payments: Math.floor(Math.random() * 20) + 8,
      expenses: Math.floor(Math.random() * 15) + 5
    };
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      totalIntegrations: this.integrations.size,
      activeIntegrations: Array.from(this.integrations.values())
        .filter(i => i.status === 'active').length,
      lastUpdate: new Date().toISOString()
    };
  }

  getIntegrationStatuses() {
    const statuses = {};
    
    for (const [id, integration] of this.integrations) {
      statuses[integration.name] = {
        type: integration.integration_type,
        status: integration.status,
        lastSync: integration.lastSync?.toISOString() || null
      };
    }
    
    return statuses;
  }

  async shutdown() {
    console.log('🛑 Shutting down Integration Hub...');
    
    // Clear all sync schedules
    for (const [type, schedule] of this.syncSchedules) {
      clearInterval(schedule);
      console.log(`⏹️  Stopped ${type} sync schedule`);
    }
    
    this.isInitialized = false;
    console.log('✅ Integration Hub shutdown complete');
  }
}

// Create singleton instance
const integrationHub = new IntegrationHub();

module.exports = integrationHub;
