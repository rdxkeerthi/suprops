// Compliance Agent - Monitors contract compliance and SLA violations
const EventEmitter = require('events');

class ComplianceAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'ComplianceAgent';
    this.version = '1.0.0';
    this.isInitialized = false;
    this.complianceRules = new Map();
    this.violations = new Map();
    this.thresholds = {
      slaViolation: 0.95,
      contractExpiry: 90, // days
      criticalViolation: 3
    };
  }

  async initialize() {
    console.log('📋 Initializing Compliance Agent...');
    
    try {
      await this.loadComplianceRules();
      await this.loadHistoricalViolations();
      
      this.isInitialized = true;
      console.log('✅ Compliance Agent initialized');
      
    } catch (error) {
      console.error('❌ Compliance Agent initialization failed:', error);
      throw error;
    }
  }

  async loadComplianceRules() {
    // Define standard compliance rules
    this.complianceRules.set('sla_uptime', {
      name: 'SLA Uptime Compliance',
      threshold: 99.5,
      measurement: 'percentage',
      severity: 'high'
    });
    
    this.complianceRules.set('response_time', {
      name: 'Response Time SLA',
      threshold: 240, // 4 hours in minutes
      measurement: 'minutes',
      severity: 'medium'
    });
    
    this.complianceRules.set('contract_renewal', {
      name: 'Contract Renewal Notice',
      threshold: 90, // days before expiry
      measurement: 'days',
      severity: 'high'
    });
  }

  async loadHistoricalViolations() {
    try {
      const database = require('../database/database');
      const violations = await database.all(`
        SELECT * FROM compliance_violations 
        WHERE created_at > date('now', '-30 days')
        ORDER BY created_at DESC
      `);
      
      violations.forEach(v => {
        this.violations.set(v.id, v);
      });
      
      console.log(`📊 Loaded ${violations.length} recent violations`);
      
    } catch (error) {
      console.error('Failed to load violations:', error);
    }
  }

  async analyze(context = {}) {
    console.log('📋 Running compliance analysis...');
    
    try {
      const insights = await this.generateComplianceInsights();
      const violations = await this.detectViolations();
      const recommendations = this.generateRecommendations(insights, violations);
      const actions = this.generateAutonomousActions(insights, violations);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        insights,
        violations,
        recommendations,
        actions,
        confidence: 0.9,
        metrics: await this.calculateMetrics()
      };

      // Emit critical violations
      violations.forEach(violation => {
        if (violation.severity === 'critical') {
          this.emit('insight', {
            title: `Critical Compliance Violation: ${violation.type}`,
            description: violation.description,
            category: 'compliance',
            priority: 'critical',
            confidence: 0.95,
            impact: 90
          });
        }
      });

      return result;
      
    } catch (error) {
      console.error('❌ Compliance analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateComplianceInsights() {
    const insights = [];
    
    try {
      const database = require('../database/database');
      
      // Check contract expirations
      const expiringContracts = await database.all(`
        SELECT c.*, 
               julianday(c.end_date) - julianday('now') as days_to_expiry
        FROM clients c 
        WHERE c.status = 'active' 
        AND julianday(c.end_date) - julianday('now') <= ?
        ORDER BY days_to_expiry ASC
      `, [this.thresholds.contractExpiry]);

      if (expiringContracts.length > 0) {
        const criticalExpirations = expiringContracts.filter(c => c.days_to_expiry <= 30);
        
        insights.push({
          title: 'Contract Renewal Alerts',
          description: `${expiringContracts.length} contracts expire within ${this.thresholds.contractExpiry} days. ${criticalExpirations.length} are critical (≤30 days).`,
          category: 'contract_management',
          priority: criticalExpirations.length > 0 ? 'critical' : 'high',
          confidence: 1.0,
          impact: 85,
          data: {
            totalExpiring: expiringContracts.length,
            criticalCount: criticalExpirations.length,
            contracts: expiringContracts.map(c => ({
              clientName: c.name,
              endDate: c.end_date,
              daysToExpiry: Math.floor(c.days_to_expiry),
              contractValue: c.contract_value
            }))
          },
          recommendations: [
            'Initiate renewal discussions immediately',
            'Prepare renewal proposals',
            'Schedule client meetings'
          ]
        });
      }

      // Check SLA compliance
      const slaViolations = await this.checkSLACompliance();
      if (slaViolations.length > 0) {
        insights.push({
          title: 'SLA Compliance Issues',
          description: `${slaViolations.length} SLA violations detected across services`,
          category: 'sla_compliance',
          priority: 'high',
          confidence: 0.9,
          impact: 80,
          data: {
            violations: slaViolations
          },
          recommendations: [
            'Review service delivery processes',
            'Implement corrective measures',
            'Communicate with affected clients'
          ]
        });
      }

    } catch (error) {
      console.error('Failed to generate compliance insights:', error);
    }

    return insights;
  }

  async checkSLACompliance() {
    const violations = [];
    
    try {
      const database = require('../database/database');
      
      // Check service uptime SLAs
      const services = await database.all(`
        SELECT s.*, c.name as client_name,
               s.monthly_revenue * 12 as annual_value
        FROM services s
        JOIN clients c ON s.client_id = c.id
        WHERE c.status = 'active'
      `);

      services.forEach(service => {
        // Simulate uptime check (in real implementation, this would come from monitoring systems)
        const actualUptime = 99.2 + Math.random() * 0.7; // Simulate 99.2-99.9% uptime
        const slaUptime = 99.5; // Standard SLA
        
        if (actualUptime < slaUptime) {
          violations.push({
            type: 'uptime_sla',
            serviceId: service.id,
            serviceName: service.name,
            clientName: service.client_name,
            expected: slaUptime,
            actual: actualUptime,
            severity: actualUptime < 99.0 ? 'critical' : 'high',
            impact: service.annual_value * 0.1 // 10% of annual value at risk
          });
        }
      });

    } catch (error) {
      console.error('SLA compliance check failed:', error);
    }

    return violations;
  }

  async detectViolations() {
    const violations = [];
    
    // Contract compliance violations
    const contractViolations = await this.detectContractViolations();
    violations.push(...contractViolations);
    
    // Service level violations
    const serviceViolations = await this.detectServiceViolations();
    violations.push(...serviceViolations);
    
    return violations;
  }

  async detectContractViolations() {
    const violations = [];
    
    try {
      const database = require('../database/database');
      
      // Detect overdue renewals
      const overdueContracts = await database.all(`
        SELECT * FROM clients 
        WHERE status = 'active' 
        AND end_date < date('now')
      `);

      overdueContracts.forEach(contract => {
        violations.push({
          id: `contract_overdue_${contract.id}`,
          type: 'contract_overdue',
          severity: 'critical',
          clientId: contract.id,
          clientName: contract.name,
          description: `Contract expired on ${contract.end_date}`,
          riskLevel: 'high',
          financialImpact: contract.contract_value
        });
      });

    } catch (error) {
      console.error('Contract violation detection failed:', error);
    }

    return violations;
  }

  async detectServiceViolations() {
    const violations = [];
    
    // This would integrate with actual monitoring systems
    // For demo, we'll simulate some violations
    
    const simulatedViolations = [
      {
        id: `sla_violation_${Date.now()}`,
        type: 'response_time_exceeded',
        severity: 'medium',
        description: 'Average response time exceeded 4-hour SLA',
        affectedServices: ['monitoring', 'support'],
        impact: 'client_satisfaction'
      }
    ];
    
    violations.push(...simulatedViolations);
    
    return violations;
  }

  generateRecommendations(insights, violations) {
    const recommendations = [];
    
    // Contract renewal recommendations
    const contractInsights = insights.filter(i => i.category === 'contract_management');
    if (contractInsights.length > 0) {
      recommendations.push({
        type: 'contract_renewal_process',
        title: 'Implement Proactive Contract Renewal Process',
        description: 'Establish systematic approach to contract renewals',
        priority: 'high',
        timeline: '14 days',
        actions: [
          'Create renewal timeline templates',
          'Set up automated renewal reminders',
          'Prepare standard renewal proposals'
        ]
      });
    }

    // SLA improvement recommendations
    const slaViolations = violations.filter(v => v.type.includes('sla'));
    if (slaViolations.length > 0) {
      recommendations.push({
        type: 'sla_improvement',
        title: 'SLA Performance Improvement Plan',
        description: 'Address identified SLA violations',
        priority: 'high',
        timeline: '30 days',
        actions: [
          'Root cause analysis of violations',
          'Process improvement implementation',
          'Enhanced monitoring setup'
        ]
      });
    }

    return recommendations;
  }

  generateAutonomousActions(insights, violations) {
    const actions = [];
    
    // Critical violation alerts
    const criticalViolations = violations.filter(v => v.severity === 'critical');
    if (criticalViolations.length > 0) {
      actions.push({
        id: `compliance_alert_${Date.now()}`,
        type: 'send_critical_alert',
        description: 'Send immediate alert for critical compliance violations',
        autonomous: true,
        data: {
          violations: criticalViolations,
          recipients: ['compliance_team', 'management']
        }
      });
    }

    // Automated contract renewal reminders
    const contractInsights = insights.filter(i => i.category === 'contract_management');
    if (contractInsights.length > 0) {
      actions.push({
        id: `renewal_reminder_${Date.now()}`,
        type: 'schedule_renewal_reminders',
        description: 'Schedule automated contract renewal reminders',
        autonomous: true,
        data: {
          contracts: contractInsights[0].data?.contracts || []
        }
      });
    }

    return actions;
  }

  async calculateMetrics() {
    try {
      const database = require('../database/database');
      
      const totalContracts = await database.get(`
        SELECT COUNT(*) as count FROM clients WHERE status = 'active'
      `);
      
      const expiringContracts = await database.get(`
        SELECT COUNT(*) as count FROM clients 
        WHERE status = 'active' 
        AND julianday(end_date) - julianday('now') <= 90
      `);
      
      return {
        totalActiveContracts: totalContracts.count,
        contractsExpiringSoon: expiringContracts.count,
        complianceScore: this.calculateComplianceScore(),
        totalViolations: this.violations.size,
        lastCheck: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('Metrics calculation failed:', error);
      return {
        totalActiveContracts: 0,
        contractsExpiringSoon: 0,
        complianceScore: 0,
        totalViolations: 0,
        lastCheck: new Date().toISOString()
      };
    }
  }

  calculateComplianceScore() {
    // Calculate overall compliance score based on violations
    const totalRules = this.complianceRules.size;
    const violationCount = this.violations.size;
    
    if (totalRules === 0) return 100;
    
    const score = Math.max(0, 100 - (violationCount / totalRules) * 20);
    return Math.round(score);
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Compliance Agent learning...');
    
    try {
      // Update thresholds based on historical performance
      if (learningData.performance) {
        const performance = learningData.performance;
        
        // Adjust thresholds based on violation frequency
        if (performance.insightCount > 5) {
          this.thresholds.contractExpiry = Math.min(120, this.thresholds.contractExpiry + 5);
        }
      }
      
      console.log('✅ Compliance Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      rulesLoaded: this.complianceRules.size,
      activeViolations: this.violations.size,
      complianceScore: this.calculateComplianceScore(),
      thresholds: this.thresholds
    };
  }

  reset() {
    console.log('🔄 Resetting Compliance Agent...');
    this.violations.clear();
  }

  async shutdown() {
    console.log('⏹️  Shutting down Compliance Agent...');
    this.isInitialized = false;
  }
}

module.exports = ComplianceAgent;
