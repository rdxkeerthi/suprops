// Data Ingestion Service for CRM/ERP Integration
// Unified data pipeline for MGI Platform with real-time sync capabilities

const EventEmitter = require('events');
const axios = require('axios');
const cron = require('node-cron');
const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs').promises;
const path = require('path');

class DataIngestionService extends EventEmitter {
    constructor() {
        super();
        this.integrations = new Map();
        this.syncStatus = new Map();
        this.dataCache = new Map();
        this.transformers = new Map();
        
        // Initialize database connections
        this.initializeDatabases();
        
        // Setup data transformers
        this.setupTransformers();
        
        // Initialize integrations
        this.initializeIntegrations();
        
        console.log('📊 Data Ingestion Service initialized');
    }
    
    async initializeDatabases() {
        // SQLite for local caching and metadata
        this.localDb = new sqlite3.Database(
            path.join(__dirname, '../data/ingestion.db'),
            (err) => {
                if (err) {
                    console.error('SQLite connection error:', err);
                } else {
                    console.log('📁 Local database connected');
                }
            }
        );
        
        // Create tables for data ingestion tracking
        this.localDb.serialize(() => {
            this.localDb.run(`
                CREATE TABLE IF NOT EXISTS sync_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    integration TEXT NOT NULL,
                    sync_type TEXT NOT NULL,
                    status TEXT NOT NULL,
                    records_processed INTEGER DEFAULT 0,
                    errors TEXT,
                    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    completed_at TIMESTAMP,
                    duration_ms INTEGER
                )
            `);
            
            this.localDb.run(`
                CREATE TABLE IF NOT EXISTS data_cache (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    integration TEXT NOT NULL,
                    data_type TEXT NOT NULL,
                    external_id TEXT NOT NULL,
                    data TEXT NOT NULL,
                    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(integration, data_type, external_id)
                )
            `);
            
            this.localDb.run(`
                CREATE TABLE IF NOT EXISTS field_mappings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    integration TEXT NOT NULL,
                    source_field TEXT NOT NULL,
                    target_field TEXT NOT NULL,
                    transformation TEXT,
                    is_required BOOLEAN DEFAULT FALSE
                )
            `);
        });
    }
    
    setupTransformers() {
        // HubSpot transformer
        this.transformers.set('hubspot', {
            contacts: (data) => ({
                id: data.id,
                name: `${data.properties.firstname} ${data.properties.lastname}`,
                email: data.properties.email,
                company: data.properties.company,
                phone: data.properties.phone,
                lastActivity: data.properties.lastmodifieddate,
                dealValue: data.properties.total_revenue || 0,
                source: 'hubspot'
            }),
            deals: (data) => ({
                id: data.id,
                name: data.properties.dealname,
                amount: parseFloat(data.properties.amount) || 0,
                stage: data.properties.dealstage,
                probability: parseFloat(data.properties.hs_deal_stage_probability) || 0,
                closeDate: data.properties.closedate,
                contactId: data.associations?.contacts?.results[0]?.id,
                source: 'hubspot'
            }),
            companies: (data) => ({
                id: data.id,
                name: data.properties.name,
                domain: data.properties.domain,
                industry: data.properties.industry,
                employees: parseInt(data.properties.numberofemployees) || 0,
                revenue: parseFloat(data.properties.annualrevenue) || 0,
                source: 'hubspot'
            })
        });
        
        // Salesforce transformer
        this.transformers.set('salesforce', {
            accounts: (data) => ({
                id: data.Id,
                name: data.Name,
                industry: data.Industry,
                employees: data.NumberOfEmployees,
                revenue: data.AnnualRevenue,
                phone: data.Phone,
                website: data.Website,
                source: 'salesforce'
            }),
            opportunities: (data) => ({
                id: data.Id,
                name: data.Name,
                amount: data.Amount,
                stage: data.StageName,
                probability: data.Probability,
                closeDate: data.CloseDate,
                accountId: data.AccountId,
                source: 'salesforce'
            }),
            contacts: (data) => ({
                id: data.Id,
                name: `${data.FirstName} ${data.LastName}`,
                email: data.Email,
                phone: data.Phone,
                title: data.Title,
                accountId: data.AccountId,
                source: 'salesforce'
            })
        });
        
        // QuickBooks transformer
        this.transformers.set('quickbooks', {
            customers: (data) => ({
                id: data.Id,
                name: data.Name,
                email: data.PrimaryEmailAddr?.Address,
                phone: data.PrimaryPhone?.FreeFormNumber,
                balance: data.Balance,
                totalRevenue: data.MetaData?.TotalRevenue || 0,
                source: 'quickbooks'
            }),
            invoices: (data) => ({
                id: data.Id,
                number: data.DocNumber,
                customerId: data.CustomerRef?.value,
                amount: data.TotalAmt,
                status: data.Balance > 0 ? 'unpaid' : 'paid',
                dueDate: data.DueDate,
                txnDate: data.TxnDate,
                source: 'quickbooks'
            })
        });
    }
    
    initializeIntegrations() {
        // HubSpot Integration
        this.integrations.set('hubspot', {
            name: 'HubSpot CRM',
            baseUrl: 'https://api.hubapi.com',
            apiKey: process.env.HUBSPOT_API_KEY,
            endpoints: {
                contacts: '/crm/v3/objects/contacts',
                deals: '/crm/v3/objects/deals',
                companies: '/crm/v3/objects/companies'
            },
            rateLimit: 100, // requests per 10 seconds
            lastSync: null,
            status: 'ready'
        });
        
        // Salesforce Integration
        this.integrations.set('salesforce', {
            name: 'Salesforce CRM',
            baseUrl: process.env.SALESFORCE_INSTANCE_URL || 'https://your-instance.salesforce.com',
            accessToken: process.env.SALESFORCE_ACCESS_TOKEN,
            endpoints: {
                accounts: '/services/data/v57.0/sobjects/Account',
                opportunities: '/services/data/v57.0/sobjects/Opportunity',
                contacts: '/services/data/v57.0/sobjects/Contact'
            },
            rateLimit: 1000, // requests per hour
            lastSync: null,
            status: 'ready'
        });
        
        // QuickBooks Integration
        this.integrations.set('quickbooks', {
            name: 'QuickBooks Online',
            baseUrl: 'https://sandbox-quickbooks.api.intuit.com',
            accessToken: process.env.QUICKBOOKS_ACCESS_TOKEN,
            companyId: process.env.QUICKBOOKS_COMPANY_ID,
            endpoints: {
                customers: '/v3/company/{companyId}/customers',
                invoices: '/v3/company/{companyId}/invoices'
            },
            rateLimit: 500, // requests per minute
            lastSync: null,
            status: 'ready'
        });
        
        // Schedule periodic syncs
        this.schedulePeriodicSync();
    }
    
    async syncIntegration(integrationName, dataTypes = null) {
        const integration = this.integrations.get(integrationName);
        if (!integration) {
            throw new Error(`Integration ${integrationName} not found`);
        }
        
        const syncId = this.generateSyncId();
        const startTime = Date.now();
        
        console.log(`🔄 Starting sync for ${integration.name} (${syncId})`);
        
        try {
            // Log sync start
            this.logSync(syncId, integrationName, 'full_sync', 'started');
            
            const results = {};
            const typesToSync = dataTypes || Object.keys(integration.endpoints);
            
            for (const dataType of typesToSync) {
                console.log(`📥 Syncing ${dataType} from ${integration.name}`);
                
                const data = await this.fetchData(integration, dataType);
                const transformedData = await this.transformData(integrationName, dataType, data);
                
                // Cache the data
                await this.cacheData(integrationName, dataType, transformedData);
                
                results[dataType] = {
                    records: transformedData.length,
                    lastUpdated: new Date().toISOString()
                };
                
                // Emit data update event
                this.emit('data_updated', {
                    integration: integrationName,
                    dataType,
                    records: transformedData.length
                });
            }
            
            const duration = Date.now() - startTime;
            integration.lastSync = new Date().toISOString();
            integration.status = 'synced';
            
            // Log sync completion
            this.logSync(syncId, integrationName, 'full_sync', 'completed', 
                        Object.values(results).reduce((sum, r) => sum + r.records, 0), 
                        null, duration);
            
            console.log(`✅ Sync completed for ${integration.name} in ${duration}ms`);
            return results;
            
        } catch (error) {
            const duration = Date.now() - startTime;
            integration.status = 'error';
            
            // Log sync error
            this.logSync(syncId, integrationName, 'full_sync', 'failed', 0, error.message, duration);
            
            console.error(`❌ Sync failed for ${integration.name}:`, error.message);
            throw error;
        }
    }
    
    async fetchData(integration, dataType) {
        const endpoint = integration.endpoints[dataType];
        if (!endpoint) {
            throw new Error(`Endpoint for ${dataType} not found`);
        }
        
        let url = integration.baseUrl + endpoint;
        
        // Handle QuickBooks company ID replacement
        if (integration.companyId) {
            url = url.replace('{companyId}', integration.companyId);
        }
        
        const headers = this.buildHeaders(integration);
        
        try {
            const response = await axios.get(url, { 
                headers,
                timeout: 30000,
                params: this.buildQueryParams(integration, dataType)
            });
            
            // Handle different response structures
            if (integration.name === 'HubSpot CRM') {
                return response.data.results || [];
            } else if (integration.name === 'Salesforce CRM') {
                return response.data.records || [];
            } else if (integration.name === 'QuickBooks Online') {
                return response.data.QueryResponse?.[dataType] || [];
            }
            
            return response.data;
            
        } catch (error) {
            if (error.response) {
                console.error(`API Error (${error.response.status}):`, error.response.data);
                throw new Error(`API request failed: ${error.response.status} ${error.response.statusText}`);
            } else {
                throw new Error(`Network error: ${error.message}`);
            }
        }
    }
    
    buildHeaders(integration) {
        const headers = {
            'Content-Type': 'application/json',
            'User-Agent': 'MGI-Platform/1.0'
        };
        
        if (integration.apiKey) {
            headers['Authorization'] = `Bearer ${integration.apiKey}`;
        } else if (integration.accessToken) {
            headers['Authorization'] = `Bearer ${integration.accessToken}`;
        }
        
        return headers;
    }
    
    buildQueryParams(integration, dataType) {
        const params = {};
        
        // HubSpot specific parameters
        if (integration.name === 'HubSpot CRM') {
            params.limit = 100;
            params.properties = this.getRequiredProperties(dataType);
        }
        
        // Salesforce specific parameters
        if (integration.name === 'Salesforce CRM') {
            params.fields = this.getRequiredFields(dataType);
        }
        
        return params;
    }
    
    getRequiredProperties(dataType) {
        const propertyMap = {
            contacts: 'firstname,lastname,email,company,phone,lastmodifieddate',
            deals: 'dealname,amount,dealstage,hs_deal_stage_probability,closedate',
            companies: 'name,domain,industry,numberofemployees,annualrevenue'
        };
        
        return propertyMap[dataType] || '';
    }
    
    getRequiredFields(dataType) {
        const fieldMap = {
            accounts: 'Id,Name,Industry,NumberOfEmployees,AnnualRevenue,Phone,Website',
            opportunities: 'Id,Name,Amount,StageName,Probability,CloseDate,AccountId',
            contacts: 'Id,FirstName,LastName,Email,Phone,Title,AccountId'
        };
        
        return fieldMap[dataType] || 'Id,Name';
    }
    
    async transformData(integrationName, dataType, rawData) {
        const transformer = this.transformers.get(integrationName)?.[dataType];
        if (!transformer) {
            console.warn(`No transformer found for ${integrationName}.${dataType}`);
            return rawData;
        }
        
        return rawData.map(item => {
            try {
                return transformer(item);
            } catch (error) {
                console.error(`Transformation error for ${integrationName}.${dataType}:`, error);
                return null;
            }
        }).filter(item => item !== null);
    }
    
    async cacheData(integration, dataType, data) {
        const stmt = this.localDb.prepare(`
            INSERT OR REPLACE INTO data_cache 
            (integration, data_type, external_id, data, last_updated)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);
        
        for (const item of data) {
            stmt.run(integration, dataType, item.id, JSON.stringify(item));
        }
        
        stmt.finalize();
    }
    
    logSync(syncId, integration, syncType, status, recordsProcessed = 0, errors = null, duration = null) {
        const stmt = this.localDb.prepare(`
            INSERT INTO sync_logs 
            (id, integration, sync_type, status, records_processed, errors, duration_ms, completed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        const completedAt = status === 'completed' || status === 'failed' ? 
                           new Date().toISOString() : null;
        
        stmt.run(syncId, integration, syncType, status, recordsProcessed, errors, duration, completedAt);
        stmt.finalize();
    }
    
    schedulePeriodicSync() {
        // Full sync every 4 hours
        cron.schedule('0 */4 * * *', async () => {
            console.log('🕐 Starting scheduled full sync');
            
            for (const [name, integration] of this.integrations) {
                if (integration.status === 'ready' || integration.status === 'synced') {
                    try {
                        await this.syncIntegration(name);
                    } catch (error) {
                        console.error(`Scheduled sync failed for ${name}:`, error.message);
                    }
                }
            }
        });
        
        // Incremental sync every 30 minutes
        cron.schedule('*/30 * * * *', async () => {
            console.log('🔄 Starting incremental sync');
            // Implement incremental sync logic here
        });
        
        console.log('⏰ Sync schedules configured');
    }
    
    generateSyncId() {
        return 'sync_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    }
    
    async getIntegrationStatus() {
        const status = {};
        
        for (const [name, integration] of this.integrations) {
            status[name] = {
                name: integration.name,
                status: integration.status,
                lastSync: integration.lastSync,
                configured: !!(integration.apiKey || integration.accessToken)
            };
        }
        
        return status;
    }
    
    async getCachedData(integration, dataType, limit = 100) {
        return new Promise((resolve, reject) => {
            this.localDb.all(`
                SELECT * FROM data_cache 
                WHERE integration = ? AND data_type = ?
                ORDER BY last_updated DESC
                LIMIT ?
            `, [integration, dataType, limit], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const data = rows.map(row => ({
                        ...JSON.parse(row.data),
                        _cached_at: row.last_updated
                    }));
                    resolve(data);
                }
            });
        });
    }
    
    async getSyncHistory(integration = null, limit = 50) {
        return new Promise((resolve, reject) => {
            const query = integration ? 
                'SELECT * FROM sync_logs WHERE integration = ? ORDER BY started_at DESC LIMIT ?' :
                'SELECT * FROM sync_logs ORDER BY started_at DESC LIMIT ?';
            
            const params = integration ? [integration, limit] : [limit];
            
            this.localDb.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }
}

module.exports = DataIngestionService;
