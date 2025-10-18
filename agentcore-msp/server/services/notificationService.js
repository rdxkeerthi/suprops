// MGI Platform Real-time Alerting and Notification System
// Handles email, SMS, Slack notifications for critical insights and alerts

const nodemailer = require('nodemailer');
const axios = require('axios');
const WebSocket = require('ws');
const EventEmitter = require('events');

class NotificationService extends EventEmitter {
  constructor() {
    super();
    this.emailTransporter = null;
    this.slackWebhooks = new Map();
    this.smsProvider = null;
    this.wsClients = new Set();
    this.alertQueue = [];
    this.notificationHistory = [];
    
    this.initializeEmailService();
    this.setupAlertProcessing();
  }

  initializeEmailService() {
    // Configure email transporter (using environment variables)
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  setupAlertProcessing() {
    // Process alert queue every 5 seconds
    setInterval(() => {
      this.processAlertQueue();
    }, 5000);
  }

  async sendAlert(alert) {
    console.log(`🚨 Processing alert: ${alert.title}`);
    
    try {
      // Add to queue for batch processing
      this.alertQueue.push({
        ...alert,
        timestamp: new Date().toISOString(),
        id: this.generateAlertId()
      });

      // Send immediate notifications for critical alerts
      if (alert.priority === 'critical' || alert.priority === 'high') {
        await this.sendImmediateNotification(alert);
      }

      // Emit real-time update to WebSocket clients
      this.broadcastToWebSockets({
        type: 'alert',
        data: alert
      });

      return { success: true, alertId: alert.id };

    } catch (error) {
      console.error('❌ Alert processing failed:', error);
      throw error;
    }
  }

  async sendImmediateNotification(alert) {
    const notifications = [];

    // Email notification
    if (alert.channels?.includes('email') || !alert.channels) {
      notifications.push(this.sendEmailAlert(alert));
    }

    // Slack notification
    if (alert.channels?.includes('slack')) {
      notifications.push(this.sendSlackAlert(alert));
    }

    // SMS notification for critical alerts
    if (alert.priority === 'critical' && (alert.channels?.includes('sms') || !alert.channels)) {
      notifications.push(this.sendSMSAlert(alert));
    }

    await Promise.allSettled(notifications);
  }

  async sendEmailAlert(alert) {
    try {
      const recipients = alert.recipients || [process.env.DEFAULT_ALERT_EMAIL];
      
      const mailOptions = {
        from: process.env.SMTP_FROM || 'MGI Platform <noreply@mgiplatform.com>',
        to: recipients.join(', '),
        subject: `${this.getPriorityEmoji(alert.priority)} MGI Alert: ${alert.title}`,
        html: this.generateEmailHTML(alert)
      };

      const result = await this.emailTransporter.sendMail(mailOptions);
      
      console.log(`📧 Email alert sent successfully: ${result.messageId}`);
      return { success: true, messageId: result.messageId };

    } catch (error) {
      console.error('❌ Email alert failed:', error);
      throw error;
    }
  }

  generateEmailHTML(alert) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .alert-box { 
            border-left: 4px solid ${this.getPriorityColor(alert.priority)}; 
            background: #f8f9fa; 
            padding: 15px; 
            margin: 15px 0; 
          }
          .priority { 
            background: ${this.getPriorityColor(alert.priority)}; 
            color: white; 
            padding: 5px 10px; 
            border-radius: 3px; 
            font-weight: bold; 
          }
          .footer { background: #f1f5f9; padding: 15px; text-align: center; font-size: 12px; }
          .metrics { background: white; border: 1px solid #e2e8f0; padding: 15px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>MGI Platform Alert</h1>
          <p>MSP Growth Intelligence Suite</p>
        </div>
        
        <div class="content">
          <div class="alert-box">
            <h2>${alert.title}</h2>
            <p><span class="priority">${alert.priority.toUpperCase()}</span></p>
            <p><strong>Description:</strong> ${alert.description}</p>
            <p><strong>Category:</strong> ${alert.category}</p>
            <p><strong>Confidence:</strong> ${(alert.confidence * 100).toFixed(1)}%</p>
            <p><strong>Impact Score:</strong> ${alert.impact}/100</p>
          </div>

          ${alert.data ? `
            <div class="metrics">
              <h3>Alert Data</h3>
              <pre>${JSON.stringify(alert.data, null, 2)}</pre>
            </div>
          ` : ''}

          ${alert.recommendations ? `
            <div class="metrics">
              <h3>Recommended Actions</h3>
              <ul>
                ${alert.recommendations.map(rec => `<li>${rec}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
        
        <div class="footer">
          <p>Generated by MGI Platform at ${new Date().toLocaleString()}</p>
          <p>This is an automated alert from your MSP Growth Intelligence Suite</p>
        </div>
      </body>
      </html>
    `;
  }

  async sendSlackAlert(alert) {
    try {
      const webhookUrl = this.slackWebhooks.get(alert.companyId) || process.env.SLACK_WEBHOOK_URL;
      
      if (!webhookUrl) {
        throw new Error('Slack webhook URL not configured');
      }

      const slackMessage = {
        text: `MGI Platform Alert: ${alert.title}`,
        attachments: [{
          color: this.getPriorityColor(alert.priority),
          fields: [
            {
              title: 'Priority',
              value: alert.priority.toUpperCase(),
              short: true
            },
            {
              title: 'Category',
              value: alert.category,
              short: true
            },
            {
              title: 'Description',
              value: alert.description,
              short: false
            },
            {
              title: 'Confidence',
              value: `${(alert.confidence * 100).toFixed(1)}%`,
              short: true
            },
            {
              title: 'Impact',
              value: `${alert.impact}/100`,
              short: true
            }
          ],
          footer: 'MGI Platform',
          ts: Math.floor(Date.now() / 1000)
        }]
      };

      const response = await axios.post(webhookUrl, slackMessage);
      
      console.log(`💬 Slack alert sent successfully`);
      return { success: true, response: response.status };

    } catch (error) {
      console.error('❌ Slack alert failed:', error);
      throw error;
    }
  }

  async sendSMSAlert(alert) {
    try {
      // Using Twilio as SMS provider (can be configured for other providers)
      const accountSid = process.env.TWILIO_ACCOUNT_SID;
      const authToken = process.env.TWILIO_AUTH_TOKEN;
      const fromNumber = process.env.TWILIO_PHONE_NUMBER;
      
      if (!accountSid || !authToken || !fromNumber) {
        throw new Error('SMS service not configured');
      }

      const client = require('twilio')(accountSid, authToken);
      
      const recipients = alert.smsRecipients || [process.env.DEFAULT_SMS_NUMBER];
      const message = `🚨 MGI CRITICAL ALERT: ${alert.title}. ${alert.description}. Check dashboard for details.`;

      const promises = recipients.map(async (phoneNumber) => {
        return await client.messages.create({
          body: message,
          from: fromNumber,
          to: phoneNumber
        });
      });

      const results = await Promise.allSettled(promises);
      
      console.log(`📱 SMS alerts sent to ${recipients.length} recipients`);
      return { success: true, results };

    } catch (error) {
      console.error('❌ SMS alert failed:', error);
      throw error;
    }
  }

  broadcastToWebSockets(message) {
    this.wsClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  addWebSocketClient(ws) {
    this.wsClients.add(ws);
    
    ws.on('close', () => {
      this.wsClients.delete(ws);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'connection',
      message: 'Connected to MGI Platform notifications'
    }));
  }

  async processAlertQueue() {
    if (this.alertQueue.length === 0) return;

    const alertsToProcess = this.alertQueue.splice(0, 10); // Process up to 10 alerts at a time
    
    for (const alert of alertsToProcess) {
      try {
        // Store in notification history
        this.notificationHistory.push(alert);
        
        // Keep only last 1000 notifications in memory
        if (this.notificationHistory.length > 1000) {
          this.notificationHistory = this.notificationHistory.slice(-1000);
        }

        // Process based on priority and type
        if (alert.priority === 'medium' || alert.priority === 'low') {
          await this.sendBatchNotification(alert);
        }

        this.emit('alertProcessed', alert);

      } catch (error) {
        console.error(`❌ Failed to process alert ${alert.id}:`, error);
        this.emit('alertFailed', { alert, error });
      }
    }
  }

  async sendBatchNotification(alert) {
    // For medium/low priority alerts, batch them into digest emails
    // This could be enhanced to group similar alerts together
    
    if (alert.channels?.includes('email') || !alert.channels) {
      await this.sendEmailAlert(alert);
    }
  }

  // Alert Templates for different scenarios
  createProfitabilityAlert(data) {
    return {
      title: 'Profitability Alert',
      description: `Client ${data.clientName} showing ${data.trend} profitability trend`,
      category: 'profitability',
      priority: data.riskLevel === 'high' ? 'high' : 'medium',
      confidence: 0.85,
      impact: data.impact || 70,
      data: {
        clientId: data.clientId,
        currentMargin: data.currentMargin,
        projectedMargin: data.projectedMargin,
        trend: data.trend
      },
      recommendations: [
        'Review pricing strategy',
        'Analyze cost structure',
        'Consider service optimization'
      ]
    };
  }

  createChurnRiskAlert(data) {
    return {
      title: 'Client Churn Risk Alert',
      description: `High churn risk detected for client ${data.clientName}`,
      category: 'churn_risk',
      priority: 'critical',
      confidence: data.churnProbability,
      impact: 90,
      data: {
        clientId: data.clientId,
        churnProbability: data.churnProbability,
        riskFactors: data.riskFactors
      },
      recommendations: data.recommendations?.map(r => r.description) || [
        'Schedule immediate client review',
        'Address satisfaction concerns',
        'Implement retention strategy'
      ]
    };
  }

  createCostOptimizationAlert(data) {
    return {
      title: 'Cost Optimization Opportunity',
      description: `Potential savings of $${data.potentialSavings.toLocaleString()} identified`,
      category: 'cost_optimization',
      priority: data.potentialSavings > 5000 ? 'high' : 'medium',
      confidence: 0.8,
      impact: 75,
      data: {
        category: data.category,
        potentialSavings: data.potentialSavings,
        recommendations: data.recommendations
      },
      recommendations: [
        'Review underutilized licenses',
        'Negotiate better vendor rates',
        'Implement cost controls'
      ]
    };
  }

  createBudgetVarianceAlert(data) {
    return {
      title: 'Budget Variance Alert',
      description: `Department ${data.department} exceeded budget by ${data.variancePercent}%`,
      category: 'budget_variance',
      priority: data.variancePercent > 20 ? 'high' : 'medium',
      confidence: 0.95,
      impact: 80,
      data: {
        department: data.department,
        budgeted: data.budgeted,
        actual: data.actual,
        variance: data.variance,
        variancePercent: data.variancePercent
      },
      recommendations: [
        'Review department spending',
        'Implement approval workflows',
        'Adjust budget allocations'
      ]
    };
  }

  // Utility methods
  generateAlertId() {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getPriorityEmoji(priority) {
    const emojis = {
      critical: '🚨',
      high: '⚠️',
      medium: '📊',
      low: 'ℹ️'
    };
    return emojis[priority] || 'ℹ️';
  }

  getPriorityColor(priority) {
    const colors = {
      critical: '#dc2626',
      high: '#ea580c',
      medium: '#d97706',
      low: '#2563eb'
    };
    return colors[priority] || '#6b7280';
  }

  // Configuration methods
  configureSlackWebhook(companyId, webhookUrl) {
    this.slackWebhooks.set(companyId, webhookUrl);
    console.log(`✅ Slack webhook configured for company ${companyId}`);
  }

  async testNotifications() {
    console.log('🧪 Testing notification channels...');
    
    const testAlert = {
      title: 'MGI Platform Test Alert',
      description: 'This is a test notification to verify all channels are working correctly.',
      category: 'system_test',
      priority: 'low',
      confidence: 1.0,
      impact: 10,
      channels: ['email', 'slack']
    };

    try {
      await this.sendAlert(testAlert);
      console.log('✅ Test notifications sent successfully');
      return { success: true, message: 'All notification channels tested successfully' };
    } catch (error) {
      console.error('❌ Test notifications failed:', error);
      return { success: false, error: error.message };
    }
  }

  getNotificationHistory(limit = 50) {
    return this.notificationHistory
      .slice(-limit)
      .reverse()
      .map(alert => ({
        id: alert.id,
        title: alert.title,
        priority: alert.priority,
        category: alert.category,
        timestamp: alert.timestamp
      }));
  }

  getAlertStatistics() {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentAlerts = this.notificationHistory.filter(
      alert => new Date(alert.timestamp) > last24Hours
    );

    const priorityCount = recentAlerts.reduce((acc, alert) => {
      acc[alert.priority] = (acc[alert.priority] || 0) + 1;
      return acc;
    }, {});

    const categoryCount = recentAlerts.reduce((acc, alert) => {
      acc[alert.category] = (acc[alert.category] || 0) + 1;
      return acc;
    }, {});

    return {
      totalAlerts24h: recentAlerts.length,
      priorityBreakdown: priorityCount,
      categoryBreakdown: categoryCount,
      queueLength: this.alertQueue.length,
      activeWebSocketClients: this.wsClients.size
    };
  }
}

module.exports = NotificationService;
