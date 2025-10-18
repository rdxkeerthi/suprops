// OptiSpend: IT Budget & Resource Optimization Agent
// Enhanced for MGI Platform with ML-based cost optimization and SaaS license management
const EventEmitter = require('events');
const tf = require('@tensorflow/tfjs-node');
const moment = require('moment');
const axios = require('axios');

class BudgetOptimizationAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'BudgetOptimizationAgent';
    this.version = '1.0.0';
    this.isInitialized = false;
    this.budgetData = new Map();
    this.optimizationRules = new Map();
    this.thresholds = {
      overUtilization: 0.9,
      underUtilization: 0.5,
      costSavingOpportunity: 1000,
      licenseWasteThreshold: 0.3,
      budgetVarianceAlert: 0.15,
      spendAnomalyThreshold: 2.0 // Standard deviations
    };
    
    // ML models for cost prediction and optimization
    this.models = {
      spendPredictor: null,
      anomalyDetector: null,
      optimizationEngine: null
    };
    
    // SaaS license tracking
    this.licenseManager = {
      subscriptions: new Map(),
      utilization: new Map(),
      renewals: new Map()
    };
    
    // Vendor and category analysis
    this.spendAnalytics = {
      vendorSpend: new Map(),
      categoryTrends: new Map(),
      departmentBudgets: new Map()
    };
    
    // Cost optimization recommendations engine
    this.optimizationEngine = {
      rules: new Map(),
      savings: new Map(),
      recommendations: new Map()
    };
  }

  async initialize() {
    console.log('💰 Initializing Budget Optimization Agent...');
    
    try {
      await this.loadBudgetData();
      await this.loadOptimizationRules();
      
      this.isInitialized = true;
      console.log('✅ Budget Optimization Agent initialized');
      
    } catch (error) {
      console.error('❌ Budget Optimization Agent initialization failed:', error);
      throw error;
    }
  }

  async loadBudgetData() {
    try {
      const database = require('../database/database');
      
      const budgets = await database.all(`
        SELECT 
          ba.*,
          c.name as company_name
        FROM budget_allocations ba
        JOIN companies c ON ba.company_id = c.id
        WHERE ba.period_end >= date('now')
        ORDER BY ba.company_id, ba.department, ba.category
      `);

      budgets.forEach(budget => {
        const key = `${budget.company_id}_${budget.department}_${budget.category}`;
        this.budgetData.set(key, {
          ...budget,
          utilization: budget.allocated_amount > 0 ? budget.spent_amount / budget.allocated_amount : 0,
          remaining: budget.allocated_amount - budget.spent_amount
        });
      });

      console.log(`📊 Loaded ${budgets.length} budget allocations`);
      
    } catch (error) {
      console.error('Failed to load budget data:', error);
    }
  }

  async loadOptimizationRules() {
    // Define budget optimization rules
    this.optimizationRules.set('software_license_optimization', {
      name: 'Software License Optimization',
      description: 'Identify underutilized software licenses',
      category: 'Software Licenses',
      threshold: 0.6,
      potentialSaving: 0.3
    });

    this.optimizationRules.set('hardware_refresh_optimization', {
      name: 'Hardware Refresh Optimization',
      description: 'Optimize hardware refresh cycles',
      category: 'Hardware',
      threshold: 0.8,
      potentialSaving: 0.15
    });

    this.optimizationRules.set('service_consolidation', {
      name: 'Service Consolidation',
      description: 'Consolidate overlapping services',
      category: 'Services',
      threshold: 0.7,
      potentialSaving: 0.25
    });
  }

  async analyze(context = {}) {
    console.log('💰 Running budget optimization analysis...');
    
    try {
      await this.loadBudgetData();
      
      const insights = await this.generateBudgetInsights();
      const optimizations = this.identifyOptimizationOpportunities();
      const recommendations = this.generateRecommendations(insights, optimizations);
      const actions = this.generateAutonomousActions(insights, optimizations);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        insights,
        optimizations,
        recommendations,
        actions,
        confidence: 0.85,
        metrics: this.calculateMetrics()
      };

      // Emit critical budget alerts
      const criticalInsights = insights.filter(i => i.priority === 'critical');
      criticalInsights.forEach(insight => {
        this.emit('insight', insight);
      });

      return result;
      
    } catch (error) {
      console.error('❌ Budget optimization analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateBudgetInsights() {
    const insights = [];
    
    // Analyze budget utilization
    const overUtilizedBudgets = [];
    const underUtilizedBudgets = [];
    
    for (const [key, budget] of this.budgetData) {
      if (budget.utilization > this.thresholds.overUtilization) {
        overUtilizedBudgets.push(budget);
      } else if (budget.utilization < this.thresholds.underUtilization) {
        underUtilizedBudgets.push(budget);
      }
    }

    // Over-utilization alerts
    if (overUtilizedBudgets.length > 0) {
      const totalOverspend = overUtilizedBudgets.reduce((sum, b) => 
        sum + Math.max(0, b.spent_amount - b.allocated_amount), 0
      );

      insights.push({
        title: 'Budget Over-Utilization Alert',
        description: `${overUtilizedBudgets.length} budget categories exceed 90% utilization. Total overspend risk: $${totalOverspend.toLocaleString()}`,
        category: 'budget_management',
        priority: totalOverspend > 10000 ? 'critical' : 'high',
        confidence: 0.95,
        impact: 85,
        data: {
          overUtilizedCount: overUtilizedBudgets.length,
          totalOverspend,
          budgets: overUtilizedBudgets.map(b => ({
            department: b.department,
            category: b.category,
            utilization: (b.utilization * 100).toFixed(1),
            overspend: Math.max(0, b.spent_amount - b.allocated_amount)
          }))
        },
        recommendations: [
          'Implement immediate spending controls',
          'Review and adjust budget allocations',
          'Identify cost reduction opportunities'
        ]
      });
    }

    // Under-utilization opportunities
    if (underUtilizedBudgets.length > 0) {
      const totalUnderutilized = underUtilizedBudgets.reduce((sum, b) => sum + b.remaining, 0);

      insights.push({
        title: 'Budget Reallocation Opportunity',
        description: `${underUtilizedBudgets.length} budget categories under 50% utilization. $${totalUnderutilized.toLocaleString()} available for reallocation`,
        category: 'budget_optimization',
        priority: 'medium',
        confidence: 0.8,
        impact: 70,
        data: {
          underUtilizedCount: underUtilizedBudgets.length,
          totalAvailable: totalUnderutilized,
          budgets: underUtilizedBudgets.map(b => ({
            department: b.department,
            category: b.category,
            utilization: (b.utilization * 100).toFixed(1),
            available: b.remaining
          }))
        },
        recommendations: [
          'Reallocate unused budget to high-priority areas',
          'Consider reducing future allocations',
          'Invest in growth opportunities'
        ]
      });
    }

    return insights;
  }

  identifyOptimizationOpportunities() {
    const opportunities = [];
    
    // Software license optimization
    const softwareBudgets = Array.from(this.budgetData.values())
      .filter(b => b.category.toLowerCase().includes('software'));
    
    if (softwareBudgets.length > 0) {
      const totalSoftwareSpend = softwareBudgets.reduce((sum, b) => sum + b.spent_amount, 0);
      const potentialSaving = totalSoftwareSpend * 0.2; // Assume 20% savings potential
      
      if (potentialSaving > this.thresholds.costSavingOpportunity) {
        opportunities.push({
          type: 'software_optimization',
          title: 'Software License Optimization',
          description: 'Optimize software licensing costs through usage analysis and consolidation',
          currentSpend: totalSoftwareSpend,
          potentialSaving,
          confidence: 0.75,
          timeline: '60 days',
          actions: [
            'Conduct software usage audit',
            'Identify unused or underutilized licenses',
            'Negotiate better licensing terms',
            'Consider alternative solutions'
          ]
        });
      }
    }

    // Hardware optimization
    const hardwareBudgets = Array.from(this.budgetData.values())
      .filter(b => b.category.toLowerCase().includes('hardware'));
    
    if (hardwareBudgets.length > 0) {
      const totalHardwareSpend = hardwareBudgets.reduce((sum, b) => sum + b.spent_amount, 0);
      const potentialSaving = totalHardwareSpend * 0.15; // Assume 15% savings potential
      
      if (potentialSaving > this.thresholds.costSavingOpportunity) {
        opportunities.push({
          type: 'hardware_optimization',
          title: 'Hardware Procurement Optimization',
          description: 'Optimize hardware procurement through strategic planning and bulk purchasing',
          currentSpend: totalHardwareSpend,
          potentialSaving,
          confidence: 0.7,
          timeline: '90 days',
          actions: [
            'Review hardware refresh cycles',
            'Negotiate volume discounts',
            'Consider leasing vs purchasing',
            'Standardize hardware configurations'
          ]
        });
      }
    }

    return opportunities;
  }

  generateRecommendations(insights, optimizations) {
    const recommendations = [];
    
    // Budget control recommendations
    const criticalInsights = insights.filter(i => i.priority === 'critical');
    if (criticalInsights.length > 0) {
      recommendations.push({
        type: 'budget_control',
        title: 'Implement Emergency Budget Controls',
        description: 'Immediate action required to prevent budget overruns',
        priority: 'critical',
        timeline: '7 days',
        estimatedImpact: criticalInsights.reduce((sum, i) => sum + (i.data?.totalOverspend || 0), 0),
        actions: [
          'Freeze non-essential spending',
          'Review all pending purchases',
          'Implement approval workflows',
          'Set up real-time budget monitoring'
        ]
      });
    }

    // Optimization recommendations
    optimizations.forEach(optimization => {
      recommendations.push({
        type: 'cost_optimization',
        title: optimization.title,
        description: optimization.description,
        priority: 'high',
        timeline: optimization.timeline,
        estimatedImpact: optimization.potentialSaving,
        actions: optimization.actions
      });
    });

    return recommendations;
  }

  generateAutonomousActions(insights, optimizations) {
    const actions = [];
    
    // Critical budget alerts
    const criticalInsights = insights.filter(i => i.priority === 'critical');
    if (criticalInsights.length > 0) {
      actions.push({
        id: `budget_alert_${Date.now()}`,
        type: 'send_budget_alert',
        description: 'Send critical budget overspend alert to finance team',
        autonomous: true,
        data: {
          insights: criticalInsights,
          recipients: ['finance_team', 'management']
        }
      });
    }

    // Automated budget monitoring
    if (insights.length > 0) {
      actions.push({
        id: `budget_monitoring_${Date.now()}`,
        type: 'enable_budget_monitoring',
        description: 'Enable enhanced budget monitoring and alerts',
        autonomous: true,
        data: {
          thresholds: this.thresholds,
          monitoringFrequency: 'daily'
        }
      });
    }

    return actions;
  }

  calculateMetrics() {
    const totalBudgets = this.budgetData.size;
    const totalAllocated = Array.from(this.budgetData.values())
      .reduce((sum, b) => sum + b.allocated_amount, 0);
    const totalSpent = Array.from(this.budgetData.values())
      .reduce((sum, b) => sum + b.spent_amount, 0);
    const overUtilizedCount = Array.from(this.budgetData.values())
      .filter(b => b.utilization > this.thresholds.overUtilization).length;
    const underUtilizedCount = Array.from(this.budgetData.values())
      .filter(b => b.utilization < this.thresholds.underUtilization).length;
    
    return {
      totalBudgets,
      totalAllocated,
      totalSpent,
      overallUtilization: totalAllocated > 0 ? totalSpent / totalAllocated : 0,
      overUtilizedCount,
      underUtilizedCount,
      lastAnalysis: new Date().toISOString()
    };
  }

  // Enhanced OptiSpend Methods for MGI Platform
  
  async analyzeSaaSLicenseUtilization(companyId) {
    console.log(`📊 Analyzing SaaS license utilization for company ${companyId}...`);
    
    try {
      const database = require('../database/database');
      
      // Get SaaS subscriptions and usage data
      const subscriptions = await database.all(`
        SELECT 
          sl.*,
          v.name as vendor_name,
          COUNT(slu.user_id) as active_users,
          sl.license_count,
          (COUNT(slu.user_id) * 1.0 / sl.license_count) as utilization_rate,
          sl.monthly_cost,
          (sl.monthly_cost / sl.license_count) as cost_per_license
        FROM saas_licenses sl
        JOIN vendors v ON sl.vendor_id = v.id
        LEFT JOIN saas_license_usage slu ON sl.id = slu.license_id 
          AND slu.last_active >= date('now', '-30 days')
        WHERE sl.company_id = ? AND sl.status = 'active'
        GROUP BY sl.id
        ORDER BY utilization_rate ASC
      `, [companyId]);
      
      const analysis = {
        companyId,
        analyzedAt: new Date().toISOString(),
        totalSubscriptions: subscriptions.length,
        totalMonthlyCost: subscriptions.reduce((sum, s) => sum + s.monthly_cost, 0),
        utilizationAnalysis: {
          underutilized: [],
          optimized: [],
          overutilized: []
        },
        wasteAnalysis: {
          totalWaste: 0,
          wastedLicenses: 0,
          potentialSavings: 0
        },
        recommendations: []
      };
      
      // Analyze each subscription
      subscriptions.forEach(sub => {
        const utilization = sub.utilization_rate || 0;
        const wastedLicenses = Math.max(0, sub.license_count - sub.active_users);
        const wastedCost = wastedLicenses * sub.cost_per_license;
        
        if (utilization < this.thresholds.licenseWasteThreshold) {
          analysis.utilizationAnalysis.underutilized.push({
            ...sub,
            wastedLicenses,
            wastedCost,
            recommendedAction: 'reduce_licenses'
          });
          analysis.wasteAnalysis.totalWaste += wastedCost;
          analysis.wasteAnalysis.wastedLicenses += wastedLicenses;
        } else if (utilization > 0.9) {
          analysis.utilizationAnalysis.overutilized.push({
            ...sub,
            recommendedAction: 'increase_licenses'
          });
        } else {
          analysis.utilizationAnalysis.optimized.push(sub);
        }
      });
      
      analysis.wasteAnalysis.potentialSavings = analysis.wasteAnalysis.totalWaste * 12; // Annual savings
      
      // Generate recommendations
      analysis.recommendations = await this.generateLicenseOptimizationRecommendations(analysis);
      
      return analysis;
      
    } catch (error) {
      console.error('❌ SaaS license analysis failed:', error);
      throw error;
    }
  }
  
  async generateLicenseOptimizationRecommendations(analysis) {
    const recommendations = [];
    
    // Underutilized licenses
    analysis.utilizationAnalysis.underutilized.forEach(sub => {
      if (sub.wastedCost > 100) { // Only recommend if savings > $100/month
        recommendations.push({
          type: 'license_reduction',
          priority: sub.wastedCost > 500 ? 'high' : 'medium',
          vendor: sub.vendor_name,
          currentLicenses: sub.license_count,
          recommendedLicenses: sub.active_users + Math.ceil(sub.active_users * 0.1), // 10% buffer
          monthlySavings: sub.wastedCost,
          annualSavings: sub.wastedCost * 12,
          description: `Reduce ${sub.vendor_name} licenses from ${sub.license_count} to ${sub.active_users + Math.ceil(sub.active_users * 0.1)}`
        });
      }
    });
    
    // License consolidation opportunities
    const vendorGroups = this.groupByVendor(analysis.utilizationAnalysis.underutilized);
    Object.entries(vendorGroups).forEach(([vendor, subs]) => {
      if (subs.length > 1) {
        const totalSavings = subs.reduce((sum, s) => sum + s.wastedCost, 0);
        if (totalSavings > 200) {
          recommendations.push({
            type: 'license_consolidation',
            priority: 'medium',
            vendor,
            description: `Consolidate ${vendor} licenses across ${subs.length} subscriptions`,
            monthlySavings: totalSavings,
            annualSavings: totalSavings * 12
          });
        }
      }
    });
    
    return recommendations.sort((a, b) => b.annualSavings - a.annualSavings);
  }
  
  groupByVendor(subscriptions) {
    return subscriptions.reduce((groups, sub) => {
      const vendor = sub.vendor_name;
      if (!groups[vendor]) groups[vendor] = [];
      groups[vendor].push(sub);
      return groups;
    }, {});
  }
  
  async predictNextMonthSpend(companyId, department = null) {
    console.log(`📈 Predicting next month spend for company ${companyId}${department ? `, department: ${department}` : ''}...`);
    
    try {
      const database = require('../database/database');
      
      // Get historical spend data
      const query = department ? 
        `SELECT 
           strftime('%Y-%m', expense_date) as month,
           SUM(amount) as total_spend,
           category,
           vendor_id
         FROM expenses 
         WHERE company_id = ? AND department = ?
         GROUP BY strftime('%Y-%m', expense_date), category
         ORDER BY month DESC
         LIMIT 24` :
        `SELECT 
           strftime('%Y-%m', expense_date) as month,
           SUM(amount) as total_spend,
           department,
           category
         FROM expenses 
         WHERE company_id = ?
         GROUP BY strftime('%Y-%m', expense_date), department, category
         ORDER BY month DESC
         LIMIT 24`;
      
      const params = department ? [companyId, department] : [companyId];
      const historicalData = await database.all(query, params);
      
      if (historicalData.length < 6) {
        throw new Error('Insufficient historical data for spend prediction');
      }
      
      // Prepare data for ML prediction
      const spendByMonth = this.aggregateSpendByMonth(historicalData);
      const prediction = await this.predictSpendUsingML(spendByMonth);
      
      // Detect anomalies and trends
      const anomalies = this.detectSpendAnomalies(spendByMonth);
      const trends = this.analyzeSpendTrends(spendByMonth);
      
      return {
        companyId,
        department,
        predictionDate: new Date().toISOString(),
        nextMonthPrediction: {
          predictedSpend: prediction.amount,
          confidence: prediction.confidence,
          range: prediction.range
        },
        trends,
        anomalies,
        recommendations: await this.generateSpendRecommendations(prediction, trends, anomalies)
      };
      
    } catch (error) {
      console.error('❌ Spend prediction failed:', error);
      throw error;
    }
  }
  
  aggregateSpendByMonth(data) {
    const monthlySpend = {};
    
    data.forEach(record => {
      if (!monthlySpend[record.month]) {
        monthlySpend[record.month] = 0;
      }
      monthlySpend[record.month] += record.total_spend;
    });
    
    return Object.entries(monthlySpend)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, spend]) => ({ month, spend }));
  }
  
  async predictSpendUsingML(monthlyData) {
    // Simple time series prediction using linear regression with TensorFlow.js
    const spendValues = monthlyData.map(d => d.spend);
    
    if (spendValues.length < 3) {
      // Fallback to simple average
      const avgSpend = spendValues.reduce((sum, val) => sum + val, 0) / spendValues.length;
      return {
        amount: avgSpend,
        confidence: 0.6,
        range: { min: avgSpend * 0.8, max: avgSpend * 1.2 }
      };
    }
    
    // Create features (time indices) and targets (spend values)
    const features = spendValues.map((_, i) => [i]);
    const targets = spendValues;
    
    // Create and train model
    const model = tf.sequential({
      layers: [
        tf.layers.dense({ inputShape: [1], units: 8, activation: 'relu' }),
        tf.layers.dense({ units: 4, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'linear' })
      ]
    });
    
    model.compile({
      optimizer: tf.train.adam(0.01),
      loss: 'meanSquaredError'
    });
    
    const xs = tf.tensor2d(features);
    const ys = tf.tensor1d(targets);
    
    // Train model
    await model.fit(xs, ys, { epochs: 100, verbose: 0 });
    
    // Predict next month
    const nextTimeIndex = spendValues.length;
    const prediction = model.predict(tf.tensor2d([[nextTimeIndex]]));
    const predictedValue = await prediction.data();
    
    // Calculate confidence based on recent trend stability
    const recentSpend = spendValues.slice(-3);
    const variance = this.calculateVariance(recentSpend);
    const confidence = Math.max(0.3, Math.min(0.9, 1 - (variance / Math.pow(recentSpend[recentSpend.length - 1], 2))));
    
    // Cleanup
    xs.dispose();
    ys.dispose();
    model.dispose();
    prediction.dispose();
    
    return {
      amount: predictedValue[0],
      confidence,
      range: {
        min: predictedValue[0] * (1 - (1 - confidence) * 0.5),
        max: predictedValue[0] * (1 + (1 - confidence) * 0.5)
      }
    };
  }
  
  calculateVariance(values) {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  }
  
  detectSpendAnomalies(monthlyData) {
    const spendValues = monthlyData.map(d => d.spend);
    const mean = spendValues.reduce((sum, val) => sum + val, 0) / spendValues.length;
    const stdDev = Math.sqrt(this.calculateVariance(spendValues));
    
    const anomalies = [];
    
    monthlyData.forEach((data, index) => {
      const zScore = Math.abs((data.spend - mean) / stdDev);
      if (zScore > this.thresholds.spendAnomalyThreshold) {
        anomalies.push({
          month: data.month,
          spend: data.spend,
          zScore,
          type: data.spend > mean ? 'spike' : 'drop',
          severity: zScore > 3 ? 'high' : 'medium'
        });
      }
    });
    
    return anomalies;
  }
  
  analyzeSpendTrends(monthlyData) {
    if (monthlyData.length < 3) return { trend: 'insufficient_data' };
    
    const spendValues = monthlyData.map(d => d.spend);
    const recentTrend = this.calculateTrendDirection(spendValues.slice(-6)); // Last 6 months
    const overallTrend = this.calculateTrendDirection(spendValues);
    
    return {
      recent: recentTrend,
      overall: overallTrend,
      volatility: this.calculateVolatility(spendValues),
      seasonality: this.detectSeasonality(spendValues)
    };
  }
  
  calculateTrendDirection(values) {
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    
    const change = (secondAvg - firstAvg) / firstAvg;
    
    if (change > 0.1) return 'increasing';
    if (change < -0.1) return 'decreasing';
    return 'stable';
  }
  
  calculateVolatility(values) {
    const variance = this.calculateVariance(values);
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.sqrt(variance) / mean; // Coefficient of variation
  }
  
  detectSeasonality(values) {
    // Simple seasonality detection - check for quarterly patterns
    if (values.length < 12) return null;
    
    const quarters = [];
    for (let i = 0; i < values.length - 2; i += 3) {
      const quarterSum = values.slice(i, i + 3).reduce((sum, val) => sum + val, 0);
      quarters.push(quarterSum);
    }
    
    if (quarters.length < 4) return null;
    
    // Check if there's a consistent quarterly pattern
    const q1Avg = quarters.filter((_, i) => i % 4 === 0).reduce((sum, val) => sum + val, 0) / Math.ceil(quarters.length / 4);
    const q4Avg = quarters.filter((_, i) => i % 4 === 3).reduce((sum, val) => sum + val, 0) / Math.ceil(quarters.length / 4);
    
    const seasonalVariation = Math.abs(q4Avg - q1Avg) / ((q4Avg + q1Avg) / 2);
    
    return seasonalVariation > 0.2 ? {
      pattern: 'quarterly',
      variation: seasonalVariation,
      peakQuarter: q4Avg > q1Avg ? 'Q4' : 'Q1'
    } : null;
  }
  
  async generateSpendRecommendations(prediction, trends, anomalies) {
    const recommendations = [];
    
    // Budget variance recommendations
    if (prediction.confidence < 0.7) {
      recommendations.push({
        type: 'budget_monitoring',
        priority: 'high',
        description: 'Increase budget monitoring due to unpredictable spend patterns',
        actions: [
          'Implement weekly spend reviews',
          'Set up automated alerts for budget thresholds',
          'Review and update budget categories'
        ]
      });
    }
    
    // Trend-based recommendations
    if (trends.recent === 'increasing' && trends.overall === 'increasing') {
      recommendations.push({
        type: 'cost_control',
        priority: 'high',
        description: 'Implement cost control measures due to consistent spend increase',
        actions: [
          'Review all recurring subscriptions',
          'Negotiate better rates with vendors',
          'Implement approval workflows for large expenses'
        ]
      });
    }
    
    // Anomaly-based recommendations
    const highSeverityAnomalies = anomalies.filter(a => a.severity === 'high');
    if (highSeverityAnomalies.length > 0) {
      recommendations.push({
        type: 'anomaly_investigation',
        priority: 'critical',
        description: `Investigate ${highSeverityAnomalies.length} high-severity spend anomalies`,
        actions: [
          'Review expense details for anomalous months',
          'Verify expense categorization accuracy',
          'Implement stricter expense approval processes'
        ]
      });
    }
    
    return recommendations;
  }
  
  async generateCostOptimizationReport(companyId) {
    console.log(`📊 Generating comprehensive cost optimization report for company ${companyId}...`);
    
    try {
      // Run all analysis modules
      const [licenseAnalysis, spendPrediction, departmentAnalysis] = await Promise.all([
        this.analyzeSaaSLicenseUtilization(companyId),
        this.predictNextMonthSpend(companyId),
        this.analyzeDepartmentSpend(companyId)
      ]);
      
      // Calculate total optimization potential
      const totalSavings = this.calculateTotalSavingsPotential(licenseAnalysis, departmentAnalysis);
      
      return {
        companyId,
        reportType: 'cost_optimization',
        generatedAt: new Date().toISOString(),
        executiveSummary: {
          totalMonthlySavingsPotential: totalSavings.monthly,
          totalAnnualSavingsPotential: totalSavings.annual,
          topRecommendations: this.getTopRecommendations(licenseAnalysis, departmentAnalysis),
          riskLevel: this.assessCostRisk(spendPrediction, licenseAnalysis)
        },
        licenseOptimization: licenseAnalysis,
        spendForecasting: spendPrediction,
        departmentAnalysis: departmentAnalysis,
        actionPlan: await this.generateActionPlan(licenseAnalysis, departmentAnalysis, spendPrediction),
        exportFormats: ['pdf', 'csv', 'excel']
      };
      
    } catch (error) {
      console.error('❌ Cost optimization report generation failed:', error);
      throw error;
    }
  }
  
  async analyzeDepartmentSpend(companyId) {
    const database = require('../database/database');
    
    const departmentSpend = await database.all(`
      SELECT 
        department,
        category,
        SUM(amount) as total_spend,
        COUNT(*) as transaction_count,
        AVG(amount) as avg_transaction
      FROM expenses 
      WHERE company_id = ? 
        AND expense_date >= date('now', '-12 months')
      GROUP BY department, category
      ORDER BY total_spend DESC
    `, [companyId]);
    
    return {
      departments: this.groupSpendByDepartment(departmentSpend),
      topCategories: departmentSpend.slice(0, 10),
      optimizationOpportunities: this.identifyDepartmentOptimizations(departmentSpend)
    };
  }
  
  groupSpendByDepartment(spendData) {
    const departments = {};
    
    spendData.forEach(record => {
      if (!departments[record.department]) {
        departments[record.department] = {
          totalSpend: 0,
          categories: [],
          transactionCount: 0
        };
      }
      
      departments[record.department].totalSpend += record.total_spend;
      departments[record.department].transactionCount += record.transaction_count;
      departments[record.department].categories.push({
        category: record.category,
        spend: record.total_spend,
        avgTransaction: record.avg_transaction
      });
    });
    
    return departments;
  }
  
  identifyDepartmentOptimizations(spendData) {
    const opportunities = [];
    
    // Find departments with high software spend
    const softwareSpend = spendData.filter(d => d.category.toLowerCase().includes('software'));
    const departmentSoftwareSpend = {};
    
    softwareSpend.forEach(record => {
      if (!departmentSoftwareSpend[record.department]) {
        departmentSoftwareSpend[record.department] = 0;
      }
      departmentSoftwareSpend[record.department] += record.total_spend;
    });
    
    Object.entries(departmentSoftwareSpend).forEach(([dept, spend]) => {
      if (spend > 5000) { // Departments spending >$5k on software
        opportunities.push({
          department: dept,
          type: 'software_consolidation',
          currentSpend: spend,
          potentialSavings: spend * 0.2, // Estimate 20% savings
          description: `Consolidate software licenses in ${dept} department`
        });
      }
    });
    
    return opportunities;
  }
  
  calculateTotalSavingsPotential(licenseAnalysis, departmentAnalysis) {
    const licenseSavings = licenseAnalysis.wasteAnalysis.totalWaste || 0;
    const departmentSavings = departmentAnalysis.optimizationOpportunities
      .reduce((sum, opp) => sum + opp.potentialSavings, 0);
    
    return {
      monthly: licenseSavings + (departmentSavings / 12),
      annual: (licenseSavings * 12) + departmentSavings
    };
  }
  
  getTopRecommendations(licenseAnalysis, departmentAnalysis) {
    const allRecommendations = [
      ...licenseAnalysis.recommendations,
      ...departmentAnalysis.optimizationOpportunities.map(opp => ({
        type: opp.type,
        description: opp.description,
        annualSavings: opp.potentialSavings
      }))
    ];
    
    return allRecommendations
      .sort((a, b) => (b.annualSavings || 0) - (a.annualSavings || 0))
      .slice(0, 5);
  }
  
  assessCostRisk(spendPrediction, licenseAnalysis) {
    let riskScore = 0;
    
    // Spend prediction confidence
    if (spendPrediction.nextMonthPrediction.confidence < 0.6) riskScore += 30;
    
    // License waste
    const wastePercentage = licenseAnalysis.wasteAnalysis.totalWaste / licenseAnalysis.totalMonthlyCost;
    if (wastePercentage > 0.2) riskScore += 25;
    
    // Trend analysis
    if (spendPrediction.trends.recent === 'increasing') riskScore += 20;
    
    // Anomalies
    if (spendPrediction.anomalies.length > 2) riskScore += 15;
    
    if (riskScore > 50) return 'high';
    if (riskScore > 25) return 'medium';
    return 'low';
  }
  
  async generateActionPlan(licenseAnalysis, departmentAnalysis, spendPrediction) {
    const actions = [];
    
    // Immediate actions (0-30 days)
    if (licenseAnalysis.wasteAnalysis.totalWaste > 500) {
      actions.push({
        timeline: 'immediate',
        priority: 'high',
        action: 'Reduce underutilized SaaS licenses',
        expectedSavings: licenseAnalysis.wasteAnalysis.totalWaste * 12,
        effort: 'low'
      });
    }
    
    // Short-term actions (30-90 days)
    const highValueDeptOpps = departmentAnalysis.optimizationOpportunities
      .filter(opp => opp.potentialSavings > 2000);
    
    if (highValueDeptOpps.length > 0) {
      actions.push({
        timeline: 'short_term',
        priority: 'medium',
        action: 'Implement department-level cost optimizations',
        expectedSavings: highValueDeptOpps.reduce((sum, opp) => sum + opp.potentialSavings, 0),
        effort: 'medium'
      });
    }
    
    // Long-term actions (90+ days)
    if (spendPrediction.trends.overall === 'increasing') {
      actions.push({
        timeline: 'long_term',
        priority: 'medium',
        action: 'Implement comprehensive spend management system',
        expectedSavings: 'TBD',
        effort: 'high'
      });
    }
    
    return actions.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Budget Optimization Agent learning...');
    
    try {
      // Adjust thresholds based on performance
      if (learningData.performance) {
        const performance = learningData.performance;
        
        // If generating many insights, might need to adjust sensitivity
        if (performance.insightCount > 4) {
          this.thresholds.overUtilization = Math.min(0.95, this.thresholds.overUtilization + 0.02);
          this.thresholds.underUtilization = Math.max(0.3, this.thresholds.underUtilization - 0.05);
        }
      }
      
      console.log('✅ Budget Optimization Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      budgetCount: this.budgetData.size,
      optimizationRules: this.optimizationRules.size,
      thresholds: this.thresholds,
      lastAnalysis: this.lastAnalysis || null
    };
  }

  reset() {
    console.log('🔄 Resetting Budget Optimization Agent...');
    this.budgetData.clear();
  }

  async shutdown() {
    console.log('⏹️  Shutting down Budget Optimization Agent...');
    this.isInitialized = false;
  }
}

module.exports = BudgetOptimizationAgent;
