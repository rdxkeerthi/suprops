// Predictive Maintenance Agent - Anticipates infrastructure failures and schedules maintenance
const EventEmitter = require('events');

class PredictiveMaintenanceAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'PredictiveMaintenanceAgent';
    this.version = '1.0.0';
    this.isInitialized = false;
    this.maintenanceData = new Map();
    this.alertThresholds = {
      criticalUptime: 95.0,
      warningUptime: 98.0,
      maintenanceOverdue: 90, // days
      failureProbability: 0.7
    };
  }

  async initialize() {
    console.log('🔧 Initializing Predictive Maintenance Agent...');
    
    try {
      await this.loadMaintenanceData();
      
      this.isInitialized = true;
      console.log('✅ Predictive Maintenance Agent initialized');
      
    } catch (error) {
      console.error('❌ Predictive Maintenance Agent initialization failed:', error);
      throw error;
    }
  }

  async loadMaintenanceData() {
    try {
      const database = require('../database/database');
      
      // Load service data for maintenance analysis
      const services = await database.all(`
        SELECT 
          s.*,
          c.name as client_name,
          c.satisfaction_score,
          c.health_score,
          julianday('now') - julianday(s.created_at) as service_age_days
        FROM services s
        JOIN clients c ON s.client_id = c.id
        WHERE c.status = 'active'
        ORDER BY s.actual_uptime ASC
      `);

      services.forEach(service => {
        // Simulate additional maintenance metrics
        const lastMaintenanceDate = new Date();
        lastMaintenanceDate.setDate(lastMaintenanceDate.getDate() - Math.floor(Math.random() * 120));
        
        const daysSinceLastMaintenance = Math.floor((new Date() - lastMaintenanceDate) / (1000 * 60 * 60 * 24));
        
        this.maintenanceData.set(service.id, {
          ...service,
          lastMaintenanceDate: lastMaintenanceDate.toISOString(),
          daysSinceLastMaintenance,
          failureProbability: this.calculateFailureProbability(service, daysSinceLastMaintenance),
          maintenanceUrgency: this.calculateMaintenanceUrgency(service, daysSinceLastMaintenance),
          predictedFailureDate: this.predictFailureDate(service, daysSinceLastMaintenance)
        });
      });

      console.log(`📊 Loaded ${services.length} services for maintenance analysis`);
      
    } catch (error) {
      console.error('Failed to load maintenance data:', error);
    }
  }

  calculateFailureProbability(service, daysSinceLastMaintenance) {
    let probability = 0.1; // Base probability
    
    // Uptime impact
    if (service.actual_uptime < 95) probability += 0.4;
    else if (service.actual_uptime < 98) probability += 0.2;
    else if (service.actual_uptime < 99.5) probability += 0.1;
    
    // SLA violation impact
    if (service.actual_uptime < service.sla_uptime) {
      const violation = service.sla_uptime - service.actual_uptime;
      probability += violation * 0.1;
    }
    
    // Age impact
    if (daysSinceLastMaintenance > 90) probability += 0.3;
    else if (daysSinceLastMaintenance > 60) probability += 0.2;
    else if (daysSinceLastMaintenance > 30) probability += 0.1;
    
    // Service age impact
    if (service.service_age_days > 1095) probability += 0.15; // 3+ years
    else if (service.service_age_days > 730) probability += 0.1; // 2+ years
    
    // Category-specific factors
    if (service.category === 'monitoring') probability += 0.05; // Critical systems
    if (service.category === 'backup') probability += 0.1; // Higher failure rate
    
    return Math.min(0.95, probability);
  }

  calculateMaintenanceUrgency(service, daysSinceLastMaintenance) {
    let urgency = 'low';
    
    if (service.actual_uptime < this.alertThresholds.criticalUptime) {
      urgency = 'critical';
    } else if (service.actual_uptime < this.alertThresholds.warningUptime) {
      urgency = 'high';
    } else if (daysSinceLastMaintenance > this.alertThresholds.maintenanceOverdue) {
      urgency = 'medium';
    }
    
    return urgency;
  }

  predictFailureDate(service, daysSinceLastMaintenance) {
    // Simple prediction based on current trends
    const baseMaintenanceInterval = 90; // days
    const adjustmentFactor = service.actual_uptime / 100; // Higher uptime = longer intervals
    
    const predictedInterval = baseMaintenanceInterval * adjustmentFactor;
    const daysUntilMaintenance = Math.max(0, predictedInterval - daysSinceLastMaintenance);
    
    const predictedDate = new Date();
    predictedDate.setDate(predictedDate.getDate() + daysUntilMaintenance);
    
    return predictedDate.toISOString();
  }

  async analyze(context = {}) {
    console.log('🔧 Running predictive maintenance analysis...');
    
    try {
      await this.loadMaintenanceData();
      
      const insights = await this.generateMaintenanceInsights();
      const predictions = this.generateMaintenancePredictions();
      const recommendations = this.generateRecommendations(insights, predictions);
      const actions = this.generateAutonomousActions(insights, predictions);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        insights,
        predictions,
        recommendations,
        actions,
        confidence: 0.8,
        metrics: this.calculateMetrics()
      };

      // Emit critical maintenance alerts
      const criticalServices = Array.from(this.maintenanceData.values())
        .filter(service => service.maintenanceUrgency === 'critical');
      
      if (criticalServices.length > 0) {
        this.emit('insight', {
          title: 'Critical Maintenance Required',
          description: `${criticalServices.length} services require immediate maintenance attention`,
          category: 'predictive_maintenance',
          priority: 'critical',
          confidence: 0.9,
          impact: 95,
          data: { criticalServices }
        });
      }

      return result;
      
    } catch (error) {
      console.error('❌ Predictive maintenance analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateMaintenanceInsights() {
    const insights = [];
    
    // Critical uptime issues
    const criticalServices = Array.from(this.maintenanceData.values())
      .filter(service => service.actual_uptime < this.alertThresholds.criticalUptime);
    
    if (criticalServices.length > 0) {
      insights.push({
        title: 'Critical Uptime Issues Detected',
        description: `${criticalServices.length} services have uptime below ${this.alertThresholds.criticalUptime}%`,
        category: 'uptime_critical',
        priority: 'critical',
        confidence: 0.95,
        impact: 90,
        data: {
          serviceCount: criticalServices.length,
          services: criticalServices.map(s => ({
            name: s.name,
            clientName: s.client_name,
            actualUptime: s.actual_uptime,
            slaUptime: s.sla_uptime,
            category: s.category
          }))
        },
        recommendations: [
          'Immediate investigation and remediation required',
          'Schedule emergency maintenance windows',
          'Notify affected clients proactively'
        ]
      });
    }

    // Overdue maintenance
    const overdueServices = Array.from(this.maintenanceData.values())
      .filter(service => service.daysSinceLastMaintenance > this.alertThresholds.maintenanceOverdue);
    
    if (overdueServices.length > 0) {
      insights.push({
        title: 'Overdue Maintenance Alert',
        description: `${overdueServices.length} services have not been maintained for over ${this.alertThresholds.maintenanceOverdue} days`,
        category: 'maintenance_overdue',
        priority: 'high',
        confidence: 0.9,
        impact: 75,
        data: {
          serviceCount: overdueServices.length,
          services: overdueServices.map(s => ({
            name: s.name,
            clientName: s.client_name,
            daysSinceLastMaintenance: s.daysSinceLastMaintenance,
            category: s.category,
            failureProbability: s.failureProbability
          }))
        },
        recommendations: [
          'Schedule maintenance for overdue services',
          'Review maintenance schedules and procedures',
          'Implement preventive maintenance calendar'
        ]
      });
    }

    // High failure probability services
    const highRiskServices = Array.from(this.maintenanceData.values())
      .filter(service => service.failureProbability > this.alertThresholds.failureProbability)
      .sort((a, b) => b.failureProbability - a.failureProbability);
    
    if (highRiskServices.length > 0) {
      insights.push({
        title: 'High Failure Risk Services',
        description: `${highRiskServices.length} services have high predicted failure probability`,
        category: 'failure_prediction',
        priority: 'high',
        confidence: 0.8,
        impact: 85,
        data: {
          serviceCount: highRiskServices.length,
          services: highRiskServices.slice(0, 10).map(s => ({
            name: s.name,
            clientName: s.client_name,
            failureProbability: (s.failureProbability * 100).toFixed(1),
            predictedFailureDate: s.predictedFailureDate,
            category: s.category
          }))
        },
        recommendations: [
          'Prioritize maintenance for high-risk services',
          'Implement enhanced monitoring',
          'Prepare contingency plans'
        ]
      });
    }

    // SLA violation analysis
    const slaViolations = Array.from(this.maintenanceData.values())
      .filter(service => service.actual_uptime < service.sla_uptime);
    
    if (slaViolations.length > 0) {
      const totalViolationImpact = slaViolations.reduce((sum, s) => 
        sum + (s.monthly_revenue || 0) * 12, 0
      );
      
      insights.push({
        title: 'SLA Violations Detected',
        description: `${slaViolations.length} services are violating SLA uptime requirements`,
        category: 'sla_violation',
        priority: 'high',
        confidence: 0.95,
        impact: 80,
        data: {
          violationCount: slaViolations.length,
          totalImpact: totalViolationImpact,
          services: slaViolations.map(s => ({
            name: s.name,
            clientName: s.client_name,
            actualUptime: s.actual_uptime,
            slaUptime: s.sla_uptime,
            violation: (s.sla_uptime - s.actual_uptime).toFixed(2)
          }))
        },
        recommendations: [
          'Address root causes of uptime issues',
          'Review and update SLA commitments',
          'Implement service improvement plans'
        ]
      });
    }

    return insights;
  }

  generateMaintenancePredictions() {
    const predictions = [];
    
    Array.from(this.maintenanceData.values()).forEach(service => {
      if (service.failureProbability > 0.3) { // Only predict for services with significant risk
        predictions.push({
          serviceId: service.id,
          serviceName: service.name,
          clientName: service.client_name,
          category: service.category,
          currentUptime: service.actual_uptime,
          failureProbability: service.failureProbability,
          predictedFailureDate: service.predictedFailureDate,
          maintenanceUrgency: service.maintenanceUrgency,
          daysSinceLastMaintenance: service.daysSinceLastMaintenance,
          recommendedActions: this.getRecommendedMaintenanceActions(service),
          estimatedDowntime: this.estimateMaintenanceDowntime(service),
          businessImpact: this.calculateBusinessImpact(service)
        });
      }
    });
    
    return predictions.sort((a, b) => b.failureProbability - a.failureProbability);
  }

  getRecommendedMaintenanceActions(service) {
    const actions = [];
    
    if (service.maintenanceUrgency === 'critical') {
      actions.push('Emergency maintenance required');
      actions.push('Immediate system health check');
      actions.push('Client notification and communication');
    } else if (service.maintenanceUrgency === 'high') {
      actions.push('Schedule priority maintenance window');
      actions.push('Comprehensive system diagnostics');
      actions.push('Update monitoring thresholds');
    } else {
      actions.push('Schedule routine maintenance');
      actions.push('Performance optimization review');
      actions.push('Preventive component replacement');
    }
    
    // Category-specific actions
    if (service.category === 'backup') {
      actions.push('Verify backup integrity');
      actions.push('Test restore procedures');
    } else if (service.category === 'security') {
      actions.push('Security patch updates');
      actions.push('Vulnerability assessment');
    } else if (service.category === 'monitoring') {
      actions.push('Calibrate monitoring sensors');
      actions.push('Update alert thresholds');
    }
    
    return actions;
  }

  estimateMaintenanceDowntime(service) {
    // Estimate downtime based on service category and urgency
    const baseDowntime = {
      'monitoring': 2, // hours
      'backup': 4,
      'security': 1,
      'support': 0.5,
      'networking': 3,
      'maintenance': 2
    };
    
    let downtime = baseDowntime[service.category] || 2;
    
    // Adjust based on urgency
    if (service.maintenanceUrgency === 'critical') {
      downtime *= 1.5; // Emergency maintenance takes longer
    } else if (service.maintenanceUrgency === 'low') {
      downtime *= 0.8; // Routine maintenance is more efficient
    }
    
    return downtime;
  }

  calculateBusinessImpact(service) {
    const monthlyRevenue = service.monthly_revenue || 0;
    const estimatedDowntime = this.estimateMaintenanceDowntime(service);
    
    // Calculate impact as lost revenue during downtime
    const hourlyRevenue = (monthlyRevenue * 12) / (365 * 24);
    const revenueImpact = hourlyRevenue * estimatedDowntime;
    
    // Add reputation and SLA penalty impacts
    const slaImpact = service.actual_uptime < service.sla_uptime ? monthlyRevenue * 0.1 : 0;
    
    return {
      revenueImpact,
      slaImpact,
      totalImpact: revenueImpact + slaImpact,
      estimatedDowntime
    };
  }

  generateRecommendations(insights, predictions) {
    const recommendations = [];
    
    // Critical maintenance recommendations
    const criticalInsights = insights.filter(i => i.priority === 'critical');
    if (criticalInsights.length > 0) {
      recommendations.push({
        type: 'emergency_maintenance',
        title: 'Emergency Maintenance Response',
        description: 'Immediate action required for critical services',
        priority: 'critical',
        timeline: '24 hours',
        estimatedImpact: criticalInsights.reduce((sum, i) => sum + (i.impact || 0), 0),
        actions: [
          'Activate emergency response team',
          'Schedule immediate maintenance windows',
          'Prepare client communications',
          'Implement temporary workarounds if needed'
        ]
      });
    }

    // Preventive maintenance program
    const overdueInsights = insights.filter(i => i.category === 'maintenance_overdue');
    if (overdueInsights.length > 0) {
      recommendations.push({
        type: 'preventive_maintenance',
        title: 'Implement Preventive Maintenance Program',
        description: 'Establish systematic preventive maintenance to reduce failures',
        priority: 'high',
        timeline: '30 days',
        estimatedImpact: predictions.reduce((sum, p) => sum + p.businessImpact.totalImpact, 0) * 0.6,
        actions: [
          'Create maintenance schedules for all services',
          'Implement automated maintenance reminders',
          'Establish maintenance procedures and checklists',
          'Train technical staff on preventive maintenance'
        ]
      });
    }

    return recommendations;
  }

  generateAutonomousActions(insights, predictions) {
    const actions = [];
    
    // Critical maintenance alerts
    const criticalPredictions = predictions.filter(p => p.maintenanceUrgency === 'critical');
    if (criticalPredictions.length > 0) {
      actions.push({
        id: `maintenance_alert_${Date.now()}`,
        type: 'send_maintenance_alert',
        description: 'Send critical maintenance alert to technical team',
        autonomous: true,
        data: {
          predictions: criticalPredictions,
          recipients: ['technical_team', 'operations_manager']
        }
      });
    }

    // Automated maintenance scheduling
    const highRiskPredictions = predictions.filter(p => 
      p.failureProbability > 0.6 && p.maintenanceUrgency !== 'critical'
    );
    
    if (highRiskPredictions.length > 0) {
      actions.push({
        id: `schedule_maintenance_${Date.now()}`,
        type: 'schedule_maintenance_windows',
        description: 'Schedule maintenance windows for high-risk services',
        autonomous: true,
        data: {
          services: highRiskPredictions.map(p => ({
            serviceId: p.serviceId,
            serviceName: p.serviceName,
            clientName: p.clientName,
            urgency: p.maintenanceUrgency,
            estimatedDowntime: p.estimatedDowntime
          }))
        }
      });
    }

    return actions;
  }

  calculateMetrics() {
    const totalServices = this.maintenanceData.size;
    const criticalServices = Array.from(this.maintenanceData.values())
      .filter(s => s.maintenanceUrgency === 'critical').length;
    const overdueServices = Array.from(this.maintenanceData.values())
      .filter(s => s.daysSinceLastMaintenance > this.alertThresholds.maintenanceOverdue).length;
    const avgUptime = Array.from(this.maintenanceData.values())
      .reduce((sum, s) => sum + s.actual_uptime, 0) / totalServices;
    const slaViolations = Array.from(this.maintenanceData.values())
      .filter(s => s.actual_uptime < s.sla_uptime).length;
    
    return {
      totalServices,
      criticalServices,
      overdueServices,
      averageUptime: avgUptime.toFixed(2),
      slaViolations,
      lastAnalysis: new Date().toISOString()
    };
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Predictive Maintenance Agent learning...');
    
    try {
      // Adjust thresholds based on performance
      if (learningData.performance) {
        const performance = learningData.performance;
        
        // If generating many critical insights, might need to adjust thresholds
        if (performance.insightCount > 3) {
          this.alertThresholds.criticalUptime = Math.max(90, this.alertThresholds.criticalUptime - 1);
          this.alertThresholds.warningUptime = Math.max(95, this.alertThresholds.warningUptime - 0.5);
        }
      }
      
      console.log('✅ Predictive Maintenance Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      serviceCount: this.maintenanceData.size,
      alertThresholds: this.alertThresholds,
      lastAnalysis: this.lastAnalysis || null
    };
  }

  reset() {
    console.log('🔄 Resetting Predictive Maintenance Agent...');
    this.maintenanceData.clear();
  }

  async shutdown() {
    console.log('⏹️  Shutting down Predictive Maintenance Agent...');
    this.isInitialized = false;
  }
}

module.exports = PredictiveMaintenanceAgent;
