// Real-Time Alerting Service with WebSocket Support
// Advanced alerting system for MGI Platform with playbook automation

const EventEmitter = require('events');
const WebSocket = require('ws');
const fs = require('fs').promises;
const path = require('path');
const yaml = require('js-yaml');

class AlertingService extends EventEmitter {
    constructor(server) {
        super();
        this.server = server;
        this.wss = null;
        this.clients = new Set();
        this.alertQueue = [];
        this.playbooks = new Map();
        this.alertHistory = [];
        this.thresholds = {
            churnRisk: 75,
            revenueDecline: 0.1,
            costAnomaly: 0.15,
            clientSatisfaction: 3.5,
            systemHealth: 0.95
        };
        
        this.initializeWebSocket();
        this.loadPlaybooks();
        this.startAlertProcessor();
    }
    
    initializeWebSocket() {
        this.wss = new WebSocket.Server({ 
            server: this.server,
            path: '/ws/alerts'
        });
        
        this.wss.on('connection', (ws, req) => {
            console.log('🔗 Alert client connected:', req.socket.remoteAddress);
            this.clients.add(ws);
            
            // Send connection confirmation
            ws.send(JSON.stringify({
                type: 'connection',
                status: 'connected',
                timestamp: new Date().toISOString(),
                clientId: this.generateClientId()
            }));
            
            ws.on('close', () => {
                console.log('📴 Alert client disconnected');
                this.clients.delete(ws);
            });
            
            ws.on('error', (error) => {
                console.error('WebSocket error:', error);
                this.clients.delete(ws);
            });
            
            // Send recent alerts to new client
            this.sendRecentAlerts(ws);
        });
        
        console.log('🚨 Real-time alerting service initialized');
    }
    
    async loadPlaybooks() {
        try {
            const playbooksDir = path.join(__dirname, '../playbooks');
            
            // Create playbooks directory if it doesn't exist
            try {
                await fs.access(playbooksDir);
            } catch {
                await fs.mkdir(playbooksDir, { recursive: true });
                await this.createDefaultPlaybooks(playbooksDir);
            }
            
            const files = await fs.readdir(playbooksDir);
            
            for (const file of files) {
                if (file.endsWith('.yml') || file.endsWith('.yaml')) {
                    const content = await fs.readFile(path.join(playbooksDir, file), 'utf8');
                    const playbook = yaml.load(content);
                    this.playbooks.set(playbook.name, playbook);
                }
            }
            
            console.log(`📚 Loaded ${this.playbooks.size} response playbooks`);
        } catch (error) {
            console.error('Error loading playbooks:', error);
        }
    }
    
    async createDefaultPlaybooks(dir) {
        const churnPlaybook = {
            name: 'high-churn-risk',
            description: 'Response playbook for high churn risk clients',
            triggers: ['churn_risk_high'],
            severity: 'critical',
            steps: [
                {
                    action: 'notify_account_manager',
                    description: 'Immediately notify the account manager',
                    timeout: 300,
                    required: true
                },
                {
                    action: 'schedule_qbr',
                    description: 'Schedule emergency QBR within 48 hours',
                    timeout: 1800,
                    required: true
                },
                {
                    action: 'analyze_satisfaction',
                    description: 'Run satisfaction analysis and identify issues',
                    timeout: 600,
                    required: false
                },
                {
                    action: 'prepare_retention_offer',
                    description: 'Prepare customized retention offer',
                    timeout: 3600,
                    required: false
                }
            ],
            escalation: {
                timeout: 7200,
                escalate_to: 'senior_management',
                message: 'High-value client at critical churn risk - immediate attention required'
            }
        };
        
        const revenuePlaybook = {
            name: 'revenue-decline',
            description: 'Response playbook for revenue decline alerts',
            triggers: ['revenue_decline', 'forecast_miss'],
            severity: 'high',
            steps: [
                {
                    action: 'analyze_revenue_drivers',
                    description: 'Identify primary causes of revenue decline',
                    timeout: 1800,
                    required: true
                },
                {
                    action: 'review_pipeline',
                    description: 'Review and accelerate sales pipeline',
                    timeout: 3600,
                    required: true
                },
                {
                    action: 'client_health_check',
                    description: 'Perform comprehensive client health assessment',
                    timeout: 7200,
                    required: false
                }
            ]
        };
        
        const costPlaybook = {
            name: 'cost-anomaly',
            description: 'Response playbook for cost anomalies',
            triggers: ['cost_spike', 'budget_overrun'],
            severity: 'medium',
            steps: [
                {
                    action: 'identify_cost_drivers',
                    description: 'Analyze cost increase drivers',
                    timeout: 900,
                    required: true
                },
                {
                    action: 'validate_expenses',
                    description: 'Validate all expense categories',
                    timeout: 1800,
                    required: true
                },
                {
                    action: 'implement_cost_controls',
                    description: 'Implement immediate cost control measures',
                    timeout: 3600,
                    required: false
                }
            ]
        };
        
        await fs.writeFile(path.join(dir, 'churn-response.yml'), yaml.dump(churnPlaybook));
        await fs.writeFile(path.join(dir, 'revenue-response.yml'), yaml.dump(revenuePlaybook));
        await fs.writeFile(path.join(dir, 'cost-response.yml'), yaml.dump(costPlaybook));
    }
    
    createAlert(type, severity, title, message, data = {}) {
        const alert = {
            id: this.generateAlertId(),
            type,
            severity,
            title,
            message,
            data,
            timestamp: new Date().toISOString(),
            status: 'active',
            playbook: this.getPlaybookForAlert(type),
            actions: []
        };
        
        this.alertQueue.push(alert);
        this.alertHistory.push(alert);
        
        // Keep only last 1000 alerts in history
        if (this.alertHistory.length > 1000) {
            this.alertHistory = this.alertHistory.slice(-1000);
        }
        
        this.emit('alert_created', alert);
        return alert;
    }
    
    processAlert(alert) {
        // Broadcast alert to all connected clients
        this.broadcastAlert(alert);
        
        // Execute playbook if available
        if (alert.playbook) {
            this.executePlaybook(alert);
        }
        
        // Log alert
        console.log(`🚨 Alert: [${alert.severity.toUpperCase()}] ${alert.title}`);
    }
    
    broadcastAlert(alert) {
        const message = JSON.stringify({
            type: 'alert',
            alert: alert
        });
        
        this.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }
    
    async executePlaybook(alert) {
        const playbook = this.playbooks.get(alert.playbook);
        if (!playbook) return;
        
        console.log(`📋 Executing playbook: ${playbook.name} for alert ${alert.id}`);
        
        for (const step of playbook.steps) {
            const action = {
                id: this.generateActionId(),
                step: step.action,
                description: step.description,
                status: 'pending',
                startTime: new Date().toISOString(),
                required: step.required
            };
            
            alert.actions.push(action);
            
            // Simulate action execution (in real implementation, this would trigger actual actions)
            setTimeout(() => {
                action.status = 'completed';
                action.endTime = new Date().toISOString();
                
                this.broadcastAlert(alert);
                
                if (step.required && Math.random() > 0.8) {
                    // Simulate occasional failures for required steps
                    action.status = 'failed';
                    action.error = 'Simulated failure for demonstration';
                    
                    // Trigger escalation if available
                    if (playbook.escalation) {
                        this.triggerEscalation(alert, playbook.escalation);
                    }
                }
            }, Math.random() * step.timeout * 1000); // Convert to milliseconds
        }
    }
    
    triggerEscalation(alert, escalation) {
        const escalationAlert = this.createAlert(
            'escalation',
            'critical',
            `Escalation: ${alert.title}`,
            escalation.message,
            { originalAlert: alert.id, escalatedTo: escalation.escalate_to }
        );
        
        console.log(`⬆️ Alert escalated: ${alert.id} -> ${escalationAlert.id}`);
    }
    
    getPlaybookForAlert(alertType) {
        const playbookMap = {
            'churn_risk_high': 'high-churn-risk',
            'revenue_decline': 'revenue-decline',
            'forecast_miss': 'revenue-decline',
            'cost_spike': 'cost-anomaly',
            'budget_overrun': 'cost-anomaly'
        };
        
        return playbookMap[alertType] || null;
    }
    
    startAlertProcessor() {
        setInterval(() => {
            if (this.alertQueue.length > 0) {
                const alert = this.alertQueue.shift();
                this.processAlert(alert);
            }
        }, 1000);
        
        // Simulate periodic alerts for demonstration
        setInterval(() => {
            this.generateDemoAlerts();
        }, 30000); // Every 30 seconds
    }
    
    generateDemoAlerts() {
        const alertTypes = [
            {
                type: 'churn_risk_high',
                severity: 'critical',
                title: 'High Churn Risk Detected',
                message: 'Client ABC Manufacturing shows 85% churn probability'
            },
            {
                type: 'revenue_decline',
                severity: 'high',
                title: 'Revenue Decline Alert',
                message: 'Monthly revenue down 8% from forecast'
            },
            {
                type: 'cost_spike',
                severity: 'medium',
                title: 'Cost Anomaly Detected',
                message: 'Cloud infrastructure costs increased 15% unexpectedly'
            }
        ];
        
        if (Math.random() > 0.7) { // 30% chance of generating an alert
            const alertTemplate = alertTypes[Math.floor(Math.random() * alertTypes.length)];
            this.createAlert(
                alertTemplate.type,
                alertTemplate.severity,
                alertTemplate.title,
                alertTemplate.message,
                { source: 'automated_monitoring', confidence: Math.random() * 0.3 + 0.7 }
            );
        }
    }
    
    sendRecentAlerts(ws) {
        const recentAlerts = this.alertHistory.slice(-10);
        ws.send(JSON.stringify({
            type: 'alert_history',
            alerts: recentAlerts
        }));
    }
    
    generateClientId() {
        return 'client_' + Math.random().toString(36).substr(2, 9);
    }
    
    generateAlertId() {
        return 'alert_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    }
    
    generateActionId() {
        return 'action_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    }
    
    getActiveAlerts() {
        return this.alertHistory.filter(alert => alert.status === 'active');
    }
    
    getAlertHistory(limit = 50) {
        return this.alertHistory.slice(-limit);
    }
    
    acknowledgeAlert(alertId, userId) {
        const alert = this.alertHistory.find(a => a.id === alertId);
        if (alert) {
            alert.status = 'acknowledged';
            alert.acknowledgedBy = userId;
            alert.acknowledgedAt = new Date().toISOString();
            
            this.broadcastAlert(alert);
            return true;
        }
        return false;
    }
    
    resolveAlert(alertId, userId, resolution) {
        const alert = this.alertHistory.find(a => a.id === alertId);
        if (alert) {
            alert.status = 'resolved';
            alert.resolvedBy = userId;
            alert.resolvedAt = new Date().toISOString();
            alert.resolution = resolution;
            
            this.broadcastAlert(alert);
            return true;
        }
        return false;
    }
}

module.exports = AlertingService;
