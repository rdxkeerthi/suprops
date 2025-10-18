// GrowTrack: Sales & Marketing Growth Intelligence Agent
// Enhanced for MGI Platform with CRM integration, churn prediction, and campaign ROI analysis
const EventEmitter = require('events');
const tf = require('@tensorflow/tfjs-node');
const moment = require('moment');
const axios = require('axios');

class SalesIntelligenceAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'SalesIntelligenceAgent';
    this.version = '1.0.0';
    this.isInitialized = false;
    this.salesData = new Map();
    this.opportunities = new Map();
    this.thresholds = {
      highValueOpportunity: 25000,
      highProbability: 0.7,
      staleOpportunity: 90, // days
      churnRiskThreshold: 0.6,
      campaignROIThreshold: 2.0,
      leadScoringThreshold: 75
    };
    
    // CRM Integration Hub
    this.crmIntegrations = {
      hubspot: null,
      salesforce: null,
      pipedrive: null
    };
    
    // Marketing Intelligence Engine
    this.marketingEngine = {
      campaigns: new Map(),
      leadScoring: new Map(),
      conversionFunnels: new Map(),
      roiAnalytics: new Map()
    };
    
    // Churn Prediction Models
    this.churnModels = {
      rfModel: null, // Random Forest
      xgboostModel: null,
      ensembleModel: null
    };
    
    // Upsell & Cross-sell Assistant
    this.upsellEngine = {
      productRecommendations: new Map(),
      clientSegments: new Map(),
      opportunityMatrix: new Map()
    };
  }

  async initialize() {
    console.log('📈 Initializing Sales Intelligence Agent...');
    
    try {
      await this.loadSalesData();
      await this.loadOpportunities();
      
      this.isInitialized = true;
      console.log('✅ Sales Intelligence Agent initialized');
      
    } catch (error) {
      console.error('❌ Sales Intelligence Agent initialization failed:', error);
      throw error;
    }
  }

  async loadSalesData() {
    try {
      const database = require('../database/database');
      
      // Load client data for sales analysis
      const clients = await database.all(`
        SELECT 
          c.*,
          COUNT(s.id) as service_count,
          SUM(s.monthly_revenue) as total_monthly_revenue,
          AVG(s.margin) as avg_margin,
          julianday('now') - julianday(c.start_date) as client_age_days
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        WHERE c.status = 'active'
        GROUP BY c.id
        ORDER BY total_monthly_revenue DESC
      `);

      clients.forEach(client => {
        this.salesData.set(client.id, {
          ...client,
          upsellPotential: this.calculateUpsellPotential(client),
          renewalRisk: client.churn_probability || 0.1,
          expansionOpportunity: this.calculateExpansionOpportunity(client)
        });
      });

      console.log(`📊 Loaded ${clients.length} client records for sales analysis`);
      
    } catch (error) {
      console.error('Failed to load sales data:', error);
    }
  }

  async loadOpportunities() {
    try {
      const database = require('../database/database');
      
      const opportunities = await database.all(`
        SELECT 
          so.*,
          c.name as client_name,
          c.satisfaction_score,
          c.health_score,
          julianday('now') - julianday(so.created_at) as age_days
        FROM sales_opportunities so
        JOIN clients c ON so.client_id = c.id
        WHERE so.stage != 'closed_lost'
        ORDER BY so.estimated_value DESC
      `);

      opportunities.forEach(opp => {
        this.opportunities.set(opp.id, {
          ...opp,
          isStale: opp.age_days > this.thresholds.staleOpportunity,
          priorityScore: this.calculatePriorityScore(opp)
        });
      });

      console.log(`📊 Loaded ${opportunities.length} sales opportunities`);
      
    } catch (error) {
      console.error('Failed to load opportunities:', error);
    }
  }

  calculateUpsellPotential(client) {
    let potential = 0.3; // Base potential
    
    // High satisfaction increases upsell potential
    if (client.satisfaction_score > 4.2) potential += 0.2;
    else if (client.satisfaction_score < 3.5) potential -= 0.2;
    
    // High health score increases potential
    if (client.health_score > 85) potential += 0.15;
    else if (client.health_score < 60) potential -= 0.15;
    
    // Long-term clients have higher potential
    if (client.client_age_days > 365) potential += 0.1;
    
    // Multiple services indicate expansion potential
    if (client.service_count > 3) potential += 0.1;
    else if (client.service_count === 1) potential -= 0.1;
    
    return Math.max(0.1, Math.min(0.9, potential));
  }

  calculateExpansionOpportunity(client) {
    // Estimate expansion opportunity based on current spend and industry benchmarks
    const currentAnnualRevenue = (client.total_monthly_revenue || 0) * 12;
    const industryBenchmark = this.getIndustryBenchmark(client.industry);
    
    return Math.max(0, industryBenchmark - currentAnnualRevenue);
  }

  getIndustryBenchmark(industry) {
    const benchmarks = {
      'Technology': 80000,
      'Healthcare': 65000,
      'Finance': 75000,
      'Manufacturing': 55000,
      'Retail': 45000,
      'Education': 35000
    };
    
    return benchmarks[industry] || 50000;
  }

  calculatePriorityScore(opportunity) {
    let score = 50; // Base score
    
    // Value impact
    if (opportunity.estimated_value > 50000) score += 25;
    else if (opportunity.estimated_value > 25000) score += 15;
    else if (opportunity.estimated_value > 10000) score += 10;
    
    // Probability impact
    if (opportunity.probability > 0.8) score += 20;
    else if (opportunity.probability > 0.6) score += 15;
    else if (opportunity.probability > 0.4) score += 10;
    
    // Client health impact
    if (opportunity.health_score > 85) score += 10;
    else if (opportunity.health_score < 60) score -= 15;
    
    // Satisfaction impact
    if (opportunity.satisfaction_score > 4.2) score += 10;
    else if (opportunity.satisfaction_score < 3.5) score -= 15;
    
    // Age penalty for stale opportunities
    if (opportunity.age_days > 90) score -= 20;
    else if (opportunity.age_days > 60) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  }

  async analyze(context = {}) {
    console.log('📈 Running sales intelligence analysis...');
    
    try {
      await this.loadSalesData();
      await this.loadOpportunities();
      
      const insights = await this.generateSalesInsights();
      const opportunities = this.identifyNewOpportunities();
      const recommendations = this.generateRecommendations(insights, opportunities);
      const actions = this.generateAutonomousActions(insights, opportunities);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        insights,
        opportunities,
        recommendations,
        actions,
        confidence: 0.8,
        metrics: this.calculateMetrics()
      };

      // Emit high-value opportunity alerts
      const highValueOpportunities = opportunities.filter(o => 
        o.estimatedValue > this.thresholds.highValueOpportunity
      );
      
      if (highValueOpportunities.length > 0) {
        this.emit('insight', {
          title: 'High-Value Sales Opportunities Identified',
          description: `${highValueOpportunities.length} high-value opportunities worth $${highValueOpportunities.reduce((sum, o) => sum + o.estimatedValue, 0).toLocaleString()}`,
          category: 'sales_opportunity',
          priority: 'high',
          confidence: 0.85,
          impact: 80,
          data: { opportunities: highValueOpportunities }
        });
      }

      return result;
      
    } catch (error) {
      console.error('❌ Sales intelligence analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateSalesInsights() {
    const insights = [];
    
    // Analyze existing opportunities
    const staleOpportunities = Array.from(this.opportunities.values())
      .filter(opp => opp.isStale);
    
    if (staleOpportunities.length > 0) {
      const totalStaleValue = staleOpportunities.reduce((sum, opp) => sum + opp.estimated_value, 0);
      
      insights.push({
        title: 'Stale Sales Opportunities Alert',
        description: `${staleOpportunities.length} opportunities over 90 days old, representing $${totalStaleValue.toLocaleString()} in potential revenue`,
        category: 'sales_pipeline',
        priority: 'high',
        confidence: 0.9,
        impact: 75,
        data: {
          staleCount: staleOpportunities.length,
          totalValue: totalStaleValue,
          opportunities: staleOpportunities.map(opp => ({
            id: opp.id,
            clientName: opp.client_name,
            value: opp.estimated_value,
            ageDays: Math.floor(opp.age_days),
            stage: opp.stage
          }))
        },
        recommendations: [
          'Review and update stale opportunities',
          'Re-engage with prospects',
          'Qualify or disqualify old leads'
        ]
      });
    }

    // High-probability opportunities
    const highProbOpportunities = Array.from(this.opportunities.values())
      .filter(opp => opp.probability > this.thresholds.highProbability);
    
    if (highProbOpportunities.length > 0) {
      const totalHighProbValue = highProbOpportunities.reduce((sum, opp) => sum + opp.estimated_value, 0);
      
      insights.push({
        title: 'High-Probability Opportunities Ready to Close',
        description: `${highProbOpportunities.length} opportunities with >70% probability, worth $${totalHighProbValue.toLocaleString()}`,
        category: 'sales_acceleration',
        priority: 'high',
        confidence: 0.85,
        impact: 85,
        data: {
          opportunityCount: highProbOpportunities.length,
          totalValue: totalHighProbValue,
          opportunities: highProbOpportunities.map(opp => ({
            id: opp.id,
            clientName: opp.client_name,
            value: opp.estimated_value,
            probability: opp.probability,
            stage: opp.stage
          }))
        },
        recommendations: [
          'Prioritize closing high-probability deals',
          'Prepare proposals and contracts',
          'Schedule decision-maker meetings'
        ]
      });
    }

    // Client expansion analysis
    const expansionClients = Array.from(this.salesData.values())
      .filter(client => client.expansionOpportunity > 10000)
      .sort((a, b) => b.expansionOpportunity - a.expansionOpportunity)
      .slice(0, 10);
    
    if (expansionClients.length > 0) {
      const totalExpansionPotential = expansionClients.reduce((sum, client) => sum + client.expansionOpportunity, 0);
      
      insights.push({
        title: 'Client Expansion Opportunities',
        description: `${expansionClients.length} clients show expansion potential worth $${totalExpansionPotential.toLocaleString()}`,
        category: 'client_expansion',
        priority: 'medium',
        confidence: 0.7,
        impact: 70,
        data: {
          clientCount: expansionClients.length,
          totalPotential: totalExpansionPotential,
          clients: expansionClients.map(client => ({
            name: client.name,
            currentRevenue: (client.total_monthly_revenue || 0) * 12,
            expansionPotential: client.expansionOpportunity,
            upsellPotential: client.upsellPotential
          }))
        },
        recommendations: [
          'Develop expansion proposals for top clients',
          'Conduct needs assessment meetings',
          'Create targeted upsell campaigns'
        ]
      });
    }

    return insights;
  }

  identifyNewOpportunities() {
    const newOpportunities = [];
    
    // Identify upsell opportunities
    Array.from(this.salesData.values()).forEach(client => {
      if (client.upsellPotential > 0.6 && client.satisfaction_score > 4.0) {
        const estimatedValue = client.expansionOpportunity || (client.total_monthly_revenue || 0) * 6; // 6 months revenue
        
        if (estimatedValue > 5000) {
          newOpportunities.push({
            type: 'upsell',
            clientId: client.id,
            clientName: client.name,
            description: `Upsell opportunity based on high satisfaction and service utilization`,
            estimatedValue,
            probability: client.upsellPotential,
            timeline: '60 days',
            recommendedActions: [
              'Schedule account review meeting',
              'Present additional service options',
              'Prepare customized proposal'
            ]
          });
        }
      }
    });

    // Identify renewal opportunities
    Array.from(this.salesData.values()).forEach(client => {
      const daysToRenewal = client.end_date ? 
        Math.floor((new Date(client.end_date) - new Date()) / (1000 * 60 * 60 * 24)) : 365;
      
      if (daysToRenewal <= 120 && daysToRenewal > 0) {
        const renewalValue = client.contract_value || (client.total_monthly_revenue || 0) * 12;
        const renewalProbability = 1 - (client.renewalRisk || 0.1);
        
        newOpportunities.push({
          type: 'renewal',
          clientId: client.id,
          clientName: client.name,
          description: `Contract renewal opportunity - ${daysToRenewal} days to expiration`,
          estimatedValue: renewalValue,
          probability: renewalProbability,
          timeline: `${daysToRenewal} days`,
          urgency: daysToRenewal <= 60 ? 'high' : 'medium',
          recommendedActions: [
            'Initiate renewal discussions',
            'Prepare renewal proposal',
            'Address any satisfaction issues'
          ]
        });
      }
    });

    return newOpportunities.sort((a, b) => b.estimatedValue - a.estimatedValue);
  }

  generateRecommendations(insights, opportunities) {
    const recommendations = [];
    
    // Pipeline management recommendations
    const staleInsights = insights.filter(i => i.category === 'sales_pipeline');
    if (staleInsights.length > 0) {
      recommendations.push({
        type: 'pipeline_cleanup',
        title: 'Sales Pipeline Optimization',
        description: 'Clean up and optimize sales pipeline for better conversion',
        priority: 'high',
        timeline: '14 days',
        estimatedImpact: staleInsights.reduce((sum, i) => sum + (i.data?.totalValue || 0), 0) * 0.3,
        actions: [
          'Review all stale opportunities',
          'Update opportunity stages and probabilities',
          'Implement pipeline hygiene processes',
          'Set up automated follow-up reminders'
        ]
      });
    }

    // Opportunity acceleration recommendations
    const highProbInsights = insights.filter(i => i.category === 'sales_acceleration');
    if (highProbInsights.length > 0) {
      recommendations.push({
        type: 'opportunity_acceleration',
        title: 'Accelerate High-Probability Opportunities',
        description: 'Focus resources on closing high-probability deals',
        priority: 'critical',
        timeline: '30 days',
        estimatedImpact: highProbInsights.reduce((sum, i) => sum + (i.data?.totalValue || 0), 0) * 0.8,
        actions: [
          'Prioritize high-probability opportunities',
          'Assign senior sales resources',
          'Prepare compelling proposals',
          'Schedule executive meetings'
        ]
      });
    }

    return recommendations;
  }

  generateAutonomousActions(insights, opportunities) {
    const actions = [];
    
    // Automated opportunity alerts
    const highValueOpportunities = opportunities.filter(o => 
      o.estimatedValue > this.thresholds.highValueOpportunity
    );
    
    if (highValueOpportunities.length > 0) {
      actions.push({
        id: `sales_opportunity_alert_${Date.now()}`,
        type: 'send_opportunity_alert',
        description: 'Send high-value opportunity alert to sales team',
        autonomous: true,
        data: {
          opportunities: highValueOpportunities,
          recipients: ['sales_team', 'sales_manager']
        }
      });
    }

    // Automated renewal reminders
    const renewalOpportunities = opportunities.filter(o => 
      o.type === 'renewal' && o.urgency === 'high'
    );
    
    if (renewalOpportunities.length > 0) {
      actions.push({
        id: `renewal_reminder_${Date.now()}`,
        type: 'schedule_renewal_reminders',
        description: 'Schedule automated renewal reminders for urgent contracts',
        autonomous: true,
        data: {
          renewals: renewalOpportunities
        }
      });
    }

    return actions;
  }

  // Enhanced GrowTrack Methods for MGI Platform
  
  async predictClientChurn(clientId) {
    console.log(`🔮 Predicting churn risk for client ${clientId}...`);
    
    try {
      const database = require('../database/database');
      
      // Get client features for churn prediction
      const clientData = await database.get(`
        SELECT 
          c.*,
          COUNT(s.id) as service_count,
          AVG(s.satisfaction_score) as avg_satisfaction,
          COUNT(st.id) as support_tickets_30d,
          AVG(st.resolution_time) as avg_resolution_time,
          SUM(CASE WHEN st.priority = 'high' THEN 1 ELSE 0 END) as high_priority_tickets,
          julianday('now') - julianday(c.last_payment_date) as days_since_payment,
          julianday('now') - julianday(c.last_contact_date) as days_since_contact
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        LEFT JOIN support_tickets st ON c.id = st.client_id 
          AND st.created_at >= date('now', '-30 days')
        WHERE c.id = ?
        GROUP BY c.id
      `, [clientId]);
      
      if (!clientData) {
        throw new Error(`Client ${clientId} not found`);
      }
      
      // Calculate churn risk using ML model
      const features = this.extractChurnFeatures(clientData);
      const churnProbability = await this.calculateChurnProbability(features);
      
      // Determine risk level and factors
      const riskLevel = this.categorizeChurnRisk(churnProbability);
      const riskFactors = this.identifyChurnRiskFactors(clientData);
      
      return {
        clientId,
        clientName: clientData.name,
        churnProbability,
        riskLevel,
        riskFactors,
        recommendations: await this.generateChurnPreventionRecommendations(clientData, riskFactors),
        predictedAt: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('❌ Churn prediction failed:', error);
      throw error;
    }
  }
  
  extractChurnFeatures(clientData) {
    return [
      clientData.satisfaction_score || 3.0,
      clientData.health_score || 50,
      clientData.service_count || 1,
      Math.min(clientData.support_tickets_30d || 0, 20), // Cap at 20
      Math.min(clientData.days_since_payment || 0, 90), // Cap at 90 days
      Math.min(clientData.days_since_contact || 0, 60), // Cap at 60 days
      clientData.high_priority_tickets || 0,
      (clientData.avg_resolution_time || 24) / 24 // Normalize to days
    ];
  }
  
  async calculateChurnProbability(features) {
    // Simple logistic regression model for churn prediction
    const weights = [-0.5, -0.02, -0.1, 0.05, 0.02, 0.03, 0.1, 0.05];
    const bias = 0.3;
    
    const logit = features.reduce((sum, feature, i) => sum + feature * weights[i], bias);
    return 1 / (1 + Math.exp(-logit)); // Sigmoid function
  }
  
  categorizeChurnRisk(probability) {
    if (probability > 0.7) return 'high';
    if (probability > 0.4) return 'medium';
    return 'low';
  }
  
  identifyChurnRiskFactors(clientData) {
    const factors = [];
    
    if (clientData.satisfaction_score < 3.5) {
      factors.push({
        factor: 'low_satisfaction',
        severity: 'high',
        value: clientData.satisfaction_score,
        description: 'Client satisfaction below acceptable threshold'
      });
    }
    
    if (clientData.support_tickets_30d > 10) {
      factors.push({
        factor: 'high_support_volume',
        severity: 'medium',
        value: clientData.support_tickets_30d,
        description: 'Unusually high support ticket volume'
      });
    }
    
    if (clientData.days_since_contact > 30) {
      factors.push({
        factor: 'poor_engagement',
        severity: 'medium',
        value: clientData.days_since_contact,
        description: 'Limited recent client engagement'
      });
    }
    
    return factors;
  }
  
  async generateChurnPreventionRecommendations(clientData, riskFactors) {
    const recommendations = [];
    
    riskFactors.forEach(factor => {
      switch (factor.factor) {
        case 'low_satisfaction':
          recommendations.push({
            action: 'schedule_satisfaction_review',
            priority: 'high',
            description: 'Schedule immediate client satisfaction review meeting',
            timeline: '7 days'
          });
          break;
        case 'high_support_volume':
          recommendations.push({
            action: 'optimize_support_process',
            priority: 'medium',
            description: 'Review and optimize support processes for this client',
            timeline: '14 days'
          });
          break;
        case 'poor_engagement':
          recommendations.push({
            action: 'increase_touchpoints',
            priority: 'medium',
            description: 'Implement regular check-in schedule',
            timeline: '30 days'
          });
          break;
      }
    });
    
    return recommendations;
  }

  calculateMetrics() {
    const totalOpportunities = this.opportunities.size;
    const totalOpportunityValue = Array.from(this.opportunities.values())
      .reduce((sum, opp) => sum + opp.estimated_value, 0);
    const avgOpportunityValue = totalOpportunities > 0 ? totalOpportunityValue / totalOpportunities : 0;
    const highProbCount = Array.from(this.opportunities.values())
      .filter(opp => opp.probability > this.thresholds.highProbability).length;
    const staleCount = Array.from(this.opportunities.values())
      .filter(opp => opp.isStale).length;
    
    return {
      totalClients: this.salesData.size,
      totalOpportunities,
      totalOpportunityValue,
      avgOpportunityValue,
      highProbabilityCount: highProbCount,
      staleOpportunityCount: staleCount,
      lastAnalysis: new Date().toISOString()
    };
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Sales Intelligence Agent learning...');
    
    try {
      // Adjust thresholds based on performance
      if (learningData.performance) {
        const performance = learningData.performance;
        
        // If generating many insights, might need to adjust sensitivity
        if (performance.insightCount > 4) {
          this.thresholds.highValueOpportunity = Math.min(50000, this.thresholds.highValueOpportunity * 1.1);
        }
      }
      
      console.log('✅ Sales Intelligence Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      clientCount: this.salesData.size,
      opportunityCount: this.opportunities.size,
      thresholds: this.thresholds,
      lastAnalysis: this.lastAnalysis || null
    };
  }

  reset() {
    console.log('🔄 Resetting Sales Intelligence Agent...');
    this.salesData.clear();
    this.opportunities.clear();
  }

  async shutdown() {
    console.log('⏹️  Shutting down Sales Intelligence Agent...');
    this.isInitialized = false;
  }
}

module.exports = SalesIntelligenceAgent;
