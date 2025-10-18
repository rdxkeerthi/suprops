// Churn Prediction Agent - Predicts client churn risk and suggests retention actions
const EventEmitter = require('events');
const { Matrix } = require('ml-matrix');
const ss = require('simple-statistics');

class ChurnPredictionAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'ChurnPredictionAgent';
    this.version = '1.0.0';
    this.isInitialized = false;
    this.churnModel = null;
    this.clientProfiles = new Map();
    this.riskThresholds = {
      high: 0.7,
      medium: 0.4,
      low: 0.2
    };
    this.features = [
      'satisfaction_score',
      'health_score', 
      'payment_delays',
      'support_tickets',
      'contract_utilization',
      'engagement_score',
      'service_issues',
      'contract_age_months'
    ];
  }

  async initialize() {
    console.log('🔮 Initializing Churn Prediction Agent...');
    
    try {
      await this.loadClientData();
      await this.buildChurnModel();
      
      this.isInitialized = true;
      console.log('✅ Churn Prediction Agent initialized');
      
    } catch (error) {
      console.error('❌ Churn Prediction Agent initialization failed:', error);
      throw error;
    }
  }

  async loadClientData() {
    try {
      const database = require('../database/database');
      
      const clientData = await database.all(`
        SELECT 
          c.*,
          COUNT(s.id) as service_count,
          AVG(s.margin) as avg_margin,
          julianday('now') - julianday(c.start_date) as contract_age_days,
          CASE 
            WHEN c.monthly_revenue > 0 AND c.contract_value > 0 
            THEN (c.monthly_revenue * 12) / c.contract_value 
            ELSE 1.0 
          END as contract_utilization
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        WHERE c.status = 'active'
        GROUP BY c.id
      `);

      for (const client of clientData) {
        // Calculate engagement score based on various factors
        const engagementScore = this.calculateEngagementScore(client);
        
        // Simulate some additional metrics (in real implementation, these would come from actual systems)
        const paymentDelays = Math.floor(Math.random() * 5); // 0-4 payment delays
        const supportTickets = Math.floor(Math.random() * 20) + 5; // 5-24 tickets
        const serviceIssues = Math.floor(Math.random() * 10); // 0-9 issues
        
        this.clientProfiles.set(client.id, {
          id: client.id,
          name: client.name,
          satisfactionScore: client.satisfaction_score || 4.0,
          healthScore: client.health_score || 75,
          paymentDelays,
          supportTickets,
          contractUtilization: client.contract_utilization || 1.0,
          engagementScore,
          serviceIssues,
          contractAgeMonths: Math.floor((client.contract_age_days || 0) / 30),
          monthlyRevenue: client.monthly_revenue || 0,
          contractValue: client.contract_value || 0,
          serviceCount: client.service_count || 0,
          avgMargin: client.avg_margin || 0
        });
      }

      console.log(`📊 Loaded ${this.clientProfiles.size} client profiles`);
      
    } catch (error) {
      console.error('Failed to load client data:', error);
    }
  }

  calculateEngagementScore(client) {
    let score = 50; // Base score
    
    // Positive factors
    if (client.satisfaction_score > 4.0) score += 20;
    if (client.health_score > 80) score += 15;
    if (client.service_count > 2) score += 10;
    if (client.contract_age_days > 365) score += 10; // Long-term client
    
    // Negative factors
    if (client.satisfaction_score < 3.5) score -= 25;
    if (client.health_score < 60) score -= 20;
    if (client.churn_probability > 0.5) score -= 15;
    
    return Math.max(0, Math.min(100, score));
  }

  async buildChurnModel() {
    if (this.clientProfiles.size < 5) {
      console.log('⚠️  Insufficient data for churn model, using rule-based predictions');
      return;
    }

    try {
      // Prepare training data
      const trainingData = Array.from(this.clientProfiles.values()).map(client => {
        const features = [
          client.satisfactionScore,
          client.healthScore,
          client.paymentDelays,
          client.supportTickets,
          client.contractUtilization,
          client.engagementScore,
          client.serviceIssues,
          client.contractAgeMonths
        ];
        
        // Simulate churn labels based on risk factors (in real implementation, this would be historical data)
        const churnLabel = this.simulateChurnLabel(client);
        
        return { features, label: churnLabel };
      });

      // Simple logistic regression implementation
      this.churnModel = this.trainLogisticRegression(trainingData);
      
      console.log('🤖 Churn prediction model trained');
      
    } catch (error) {
      console.error('Churn model training failed:', error);
    }
  }

  simulateChurnLabel(client) {
    // Simulate churn probability based on risk factors
    let churnScore = 0;
    
    if (client.satisfactionScore < 3.5) churnScore += 0.3;
    if (client.healthScore < 60) churnScore += 0.25;
    if (client.paymentDelays > 2) churnScore += 0.2;
    if (client.supportTickets > 15) churnScore += 0.15;
    if (client.engagementScore < 40) churnScore += 0.2;
    if (client.serviceIssues > 5) churnScore += 0.1;
    
    return churnScore > 0.5 ? 1 : 0; // 1 = churned, 0 = retained
  }

  trainLogisticRegression(trainingData) {
    // Simple logistic regression implementation
    const features = trainingData.map(d => d.features);
    const labels = trainingData.map(d => d.label);
    
    // Normalize features
    const featureMatrix = new Matrix(features);
    const normalizedFeatures = this.normalizeFeatures(featureMatrix);
    
    // Initialize weights
    const weights = new Array(this.features.length).fill(0);
    const learningRate = 0.01;
    const epochs = 1000;
    
    // Gradient descent training
    for (let epoch = 0; epoch < epochs; epoch++) {
      for (let i = 0; i < normalizedFeatures.rows; i++) {
        const x = normalizedFeatures.getRow(i);
        const y = labels[i];
        
        // Forward pass
        const prediction = this.sigmoid(this.dotProduct(x, weights));
        
        // Backward pass
        const error = prediction - y;
        for (let j = 0; j < weights.length; j++) {
          weights[j] -= learningRate * error * x[j];
        }
      }
    }
    
    return {
      weights,
      featureStats: this.calculateFeatureStats(featureMatrix)
    };
  }

  normalizeFeatures(matrix) {
    const normalized = matrix.clone();
    
    for (let col = 0; col < matrix.columns; col++) {
      const column = matrix.getColumn(col);
      const mean = ss.mean(column);
      const std = ss.standardDeviation(column);
      
      if (std > 0) {
        for (let row = 0; row < matrix.rows; row++) {
          normalized.set(row, col, (matrix.get(row, col) - mean) / std);
        }
      }
    }
    
    return normalized;
  }

  calculateFeatureStats(matrix) {
    const stats = {};
    
    for (let col = 0; col < matrix.columns; col++) {
      const column = matrix.getColumn(col);
      stats[this.features[col]] = {
        mean: ss.mean(column),
        std: ss.standardDeviation(column)
      };
    }
    
    return stats;
  }

  sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  dotProduct(a, b) {
    return a.reduce((sum, val, i) => sum + val * b[i], 0);
  }

  async analyze(context = {}) {
    console.log('🔮 Running churn prediction analysis...');
    
    try {
      await this.loadClientData();
      
      const predictions = await this.generateChurnPredictions();
      const insights = this.generateChurnInsights(predictions);
      const recommendations = this.generateRetentionRecommendations(predictions);
      const actions = this.generateAutonomousActions(predictions, insights);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        predictions,
        insights,
        recommendations,
        actions,
        confidence: this.calculateOverallConfidence(predictions),
        metrics: this.calculateMetrics(predictions)
      };

      // Emit high-risk client alerts
      const highRiskClients = predictions.filter(p => p.riskLevel === 'high');
      if (highRiskClients.length > 0) {
        this.emit('insight', {
          title: `High Churn Risk Detected`,
          description: `${highRiskClients.length} clients at high risk of churning`,
          category: 'churn_prevention',
          priority: 'critical',
          confidence: 0.9,
          impact: 90,
          data: { highRiskClients }
        });
      }

      return result;
      
    } catch (error) {
      console.error('❌ Churn prediction analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateChurnPredictions() {
    const predictions = [];
    
    for (const [clientId, profile] of this.clientProfiles) {
      const features = [
        profile.satisfactionScore,
        profile.healthScore,
        profile.paymentDelays,
        profile.supportTickets,
        profile.contractUtilization,
        profile.engagementScore,
        profile.serviceIssues,
        profile.contractAgeMonths
      ];
      
      let churnProbability;
      
      if (this.churnModel) {
        // Use trained model
        const normalizedFeatures = this.normalizeClientFeatures(features);
        churnProbability = this.sigmoid(this.dotProduct(normalizedFeatures, this.churnModel.weights));
      } else {
        // Use rule-based prediction
        churnProbability = this.calculateRuleBasedChurnProbability(profile);
      }
      
      const riskLevel = this.categorizeRisk(churnProbability);
      const riskFactors = this.identifyRiskFactors(profile);
      const retentionActions = this.suggestRetentionActions(profile, riskFactors);
      
      predictions.push({
        clientId,
        clientName: profile.name,
        churnProbability,
        riskLevel,
        riskFactors,
        retentionActions,
        monthlyRevenue: profile.monthlyRevenue,
        revenueAtRisk: profile.monthlyRevenue * 12 * churnProbability,
        confidence: this.calculatePredictionConfidence(profile),
        lastUpdated: new Date().toISOString()
      });
    }
    
    return predictions.sort((a, b) => b.churnProbability - a.churnProbability);
  }

  normalizeClientFeatures(features) {
    if (!this.churnModel || !this.churnModel.featureStats) {
      return features;
    }
    
    return features.map((value, index) => {
      const featureName = this.features[index];
      const stats = this.churnModel.featureStats[featureName];
      
      if (stats && stats.std > 0) {
        return (value - stats.mean) / stats.std;
      }
      
      return value;
    });
  }

  calculateRuleBasedChurnProbability(profile) {
    let probability = 0.1; // Base probability
    
    // Satisfaction impact
    if (profile.satisfactionScore < 3.0) probability += 0.4;
    else if (profile.satisfactionScore < 3.5) probability += 0.2;
    else if (profile.satisfactionScore < 4.0) probability += 0.1;
    
    // Health score impact
    if (profile.healthScore < 50) probability += 0.3;
    else if (profile.healthScore < 70) probability += 0.15;
    
    // Payment delays impact
    if (profile.paymentDelays > 3) probability += 0.25;
    else if (profile.paymentDelays > 1) probability += 0.1;
    
    // Support tickets impact
    if (profile.supportTickets > 20) probability += 0.2;
    else if (profile.supportTickets > 15) probability += 0.1;
    
    // Engagement impact
    if (profile.engagementScore < 30) probability += 0.2;
    else if (profile.engagementScore < 50) probability += 0.1;
    
    // Service issues impact
    if (profile.serviceIssues > 7) probability += 0.15;
    else if (profile.serviceIssues > 4) probability += 0.08;
    
    return Math.min(0.95, probability);
  }

  categorizeRisk(probability) {
    if (probability >= this.riskThresholds.high) return 'high';
    if (probability >= this.riskThresholds.medium) return 'medium';
    return 'low';
  }

  identifyRiskFactors(profile) {
    const factors = [];
    
    if (profile.satisfactionScore < 3.5) factors.push('low_satisfaction');
    if (profile.healthScore < 60) factors.push('poor_health');
    if (profile.paymentDelays > 2) factors.push('payment_issues');
    if (profile.supportTickets > 15) factors.push('high_support_volume');
    if (profile.engagementScore < 40) factors.push('low_engagement');
    if (profile.serviceIssues > 5) factors.push('service_quality_issues');
    if (profile.contractUtilization < 0.7) factors.push('underutilization');
    
    return factors;
  }

  suggestRetentionActions(profile, riskFactors) {
    const actions = [];
    
    if (riskFactors.includes('low_satisfaction')) {
      actions.push({
        action: 'satisfaction_survey',
        description: 'Conduct detailed satisfaction survey and improvement plan',
        priority: 'high',
        timeline: '7 days'
      });
    }
    
    if (riskFactors.includes('payment_issues')) {
      actions.push({
        action: 'payment_review',
        description: 'Review payment terms and offer flexible options',
        priority: 'medium',
        timeline: '14 days'
      });
    }
    
    if (riskFactors.includes('high_support_volume')) {
      actions.push({
        action: 'proactive_support',
        description: 'Implement proactive support and training program',
        priority: 'high',
        timeline: '21 days'
      });
    }
    
    if (riskFactors.includes('service_quality_issues')) {
      actions.push({
        action: 'service_review',
        description: 'Comprehensive service delivery review and optimization',
        priority: 'critical',
        timeline: '10 days'
      });
    }
    
    if (riskFactors.includes('low_engagement')) {
      actions.push({
        action: 'engagement_program',
        description: 'Launch client engagement and value demonstration program',
        priority: 'medium',
        timeline: '30 days'
      });
    }
    
    return actions;
  }

  generateChurnInsights(predictions) {
    const insights = [];
    
    const highRiskClients = predictions.filter(p => p.riskLevel === 'high');
    const totalRevenueAtRisk = predictions.reduce((sum, p) => sum + p.revenueAtRisk, 0);
    
    if (highRiskClients.length > 0) {
      insights.push({
        title: 'Critical Churn Risk Alert',
        description: `${highRiskClients.length} clients at high risk of churning, representing $${totalRevenueAtRisk.toLocaleString()} in annual revenue at risk`,
        category: 'churn_prevention',
        priority: 'critical',
        confidence: 0.9,
        impact: 95,
        data: {
          highRiskCount: highRiskClients.length,
          revenueAtRisk: totalRevenueAtRisk,
          topRiskClients: highRiskClients.slice(0, 5)
        }
      });
    }
    
    // Identify common risk patterns
    const riskFactorCounts = {};
    predictions.forEach(p => {
      p.riskFactors.forEach(factor => {
        riskFactorCounts[factor] = (riskFactorCounts[factor] || 0) + 1;
      });
    });
    
    const topRiskFactors = Object.entries(riskFactorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);
    
    if (topRiskFactors.length > 0) {
      insights.push({
        title: 'Common Churn Risk Patterns',
        description: `Most common risk factors: ${topRiskFactors.map(([factor, count]) => `${factor} (${count} clients)`).join(', ')}`,
        category: 'risk_analysis',
        priority: 'medium',
        confidence: 0.8,
        impact: 70,
        data: {
          riskFactors: topRiskFactors
        }
      });
    }
    
    return insights;
  }

  generateRetentionRecommendations(predictions) {
    const recommendations = [];
    
    const highRiskClients = predictions.filter(p => p.riskLevel === 'high');
    
    if (highRiskClients.length > 0) {
      recommendations.push({
        type: 'immediate_intervention',
        title: 'Emergency Client Retention Program',
        description: 'Launch immediate retention efforts for high-risk clients',
        priority: 'critical',
        timeline: '7 days',
        estimatedImpact: highRiskClients.reduce((sum, c) => sum + c.revenueAtRisk, 0),
        actions: [
          'Schedule emergency client meetings',
          'Prepare retention offers and incentives',
          'Implement service improvement plans',
          'Assign dedicated account managers'
        ]
      });
    }
    
    const mediumRiskClients = predictions.filter(p => p.riskLevel === 'medium');
    if (mediumRiskClients.length > 0) {
      recommendations.push({
        type: 'proactive_retention',
        title: 'Proactive Client Engagement Program',
        description: 'Strengthen relationships with medium-risk clients',
        priority: 'high',
        timeline: '30 days',
        estimatedImpact: mediumRiskClients.reduce((sum, c) => sum + c.revenueAtRisk * 0.5, 0),
        actions: [
          'Increase communication frequency',
          'Conduct satisfaction surveys',
          'Offer value-added services',
          'Implement loyalty programs'
        ]
      });
    }
    
    return recommendations;
  }

  generateAutonomousActions(predictions, insights) {
    const actions = [];
    
    // Critical churn alerts
    const criticalInsights = insights.filter(i => i.priority === 'critical');
    if (criticalInsights.length > 0) {
      actions.push({
        id: `churn_alert_${Date.now()}`,
        type: 'send_churn_alert',
        description: 'Send critical churn risk alert to account management team',
        autonomous: true,
        data: {
          insights: criticalInsights,
          highRiskClients: predictions.filter(p => p.riskLevel === 'high').slice(0, 10)
        }
      });
    }
    
    // Automated retention task creation
    const highRiskClients = predictions.filter(p => p.riskLevel === 'high');
    if (highRiskClients.length > 0) {
      actions.push({
        id: `retention_tasks_${Date.now()}`,
        type: 'create_retention_tasks',
        description: 'Create automated retention tasks for high-risk clients',
        autonomous: true,
        data: {
          clients: highRiskClients.map(c => ({
            clientId: c.clientId,
            clientName: c.clientName,
            actions: c.retentionActions
          }))
        }
      });
    }
    
    return actions;
  }

  calculatePredictionConfidence(profile) {
    let confidence = 0.7; // Base confidence
    
    // Increase confidence based on data quality
    if (profile.contractAgeMonths > 6) confidence += 0.1; // More history
    if (profile.serviceCount > 1) confidence += 0.05; // Multiple services
    if (profile.supportTickets > 0) confidence += 0.05; // Interaction data
    
    // Decrease confidence for edge cases
    if (profile.satisfactionScore === 0 || profile.healthScore === 0) confidence -= 0.2;
    
    return Math.max(0.3, Math.min(0.95, confidence));
  }

  calculateOverallConfidence(predictions) {
    if (predictions.length === 0) return 0.5;
    
    const avgConfidence = predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
    return avgConfidence;
  }

  calculateMetrics(predictions) {
    const totalClients = predictions.length;
    const highRisk = predictions.filter(p => p.riskLevel === 'high').length;
    const mediumRisk = predictions.filter(p => p.riskLevel === 'medium').length;
    const lowRisk = predictions.filter(p => p.riskLevel === 'low').length;
    const totalRevenueAtRisk = predictions.reduce((sum, p) => sum + p.revenueAtRisk, 0);
    const avgChurnProbability = predictions.reduce((sum, p) => sum + p.churnProbability, 0) / totalClients;
    
    return {
      totalClients,
      riskDistribution: {
        high: highRisk,
        medium: mediumRisk,
        low: lowRisk
      },
      totalRevenueAtRisk,
      avgChurnProbability,
      lastAnalysis: new Date().toISOString()
    };
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Churn Prediction Agent learning...');
    
    try {
      // Update risk thresholds based on performance
      if (learningData.performance && learningData.performance.insightCount > 3) {
        // If generating many insights, might need to adjust sensitivity
        this.riskThresholds.high = Math.min(0.8, this.riskThresholds.high + 0.05);
        this.riskThresholds.medium = Math.min(0.5, this.riskThresholds.medium + 0.05);
      }
      
      // Retrain model periodically
      if (learningData.cycle % 14 === 0) { // Bi-weekly retraining
        await this.loadClientData();
        await this.buildChurnModel();
      }
      
      console.log('✅ Churn Prediction Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      modelTrained: this.churnModel !== null,
      clientProfiles: this.clientProfiles.size,
      riskThresholds: this.riskThresholds,
      lastAnalysis: this.lastAnalysis || null
    };
  }

  reset() {
    console.log('🔄 Resetting Churn Prediction Agent...');
    this.clientProfiles.clear();
  }

  async shutdown() {
    console.log('⏹️  Shutting down Churn Prediction Agent...');
    this.isInitialized = false;
  }
}

module.exports = ChurnPredictionAgent;
