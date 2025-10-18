// MSP-FinSight: Financial Intelligence & Profitability Agent
// Enhanced for MGI Platform with advanced forecasting and dynamic pricing
const EventEmitter = require('events');
const tf = require('@tensorflow/tfjs-node');
const { Matrix } = require('ml-matrix');
const ss = require('simple-statistics');
const moment = require('moment');
const axios = require('axios');

class ProfitabilityAgent extends EventEmitter {
  constructor() {
    super();
    this.name = 'ProfitabilityAgent';
    this.version = '1.0.0';
    this.model = null;
    this.isInitialized = false;
    this.learningData = [];
    this.predictions = new Map();
    this.thresholds = {
      lowMargin: 0.15,
      highRisk: 0.7,
      significantChange: 0.1,
      profitabilityAlert: 0.20,
      revenueGrowthTarget: 0.15,
      costOptimizationThreshold: 0.10
    };
    
    // Financial forecasting models
    this.forecastingModels = {
      arima: null,
      prophet: null,
      lstm: null
    };
    
    // Dynamic pricing engine
    this.pricingEngine = {
      baseRates: new Map(),
      marketFactors: new Map(),
      competitorRates: new Map()
    };
    
    // QuickBooks/FreshBooks integration
    this.integrations = {
      quickbooks: null,
      freshbooks: null,
      googleSheets: null
    };
  }

  async initialize() {
    console.log('💰 Initializing Profitability Agent...');
    
    try {
      // Initialize ML model for profitability prediction
      await this.initializeModel();
      
      // Load historical data for training
      await this.loadHistoricalData();
      
      // Train initial model
      await this.trainModel();
      
      this.isInitialized = true;
      console.log('✅ Profitability Agent initialized');
      
    } catch (error) {
      console.error('❌ Profitability Agent initialization failed:', error);
      throw error;
    }
  }

  async initializeModel() {
    // Create a neural network for profitability prediction
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [8], // Features: revenue, costs, client_age, service_count, etc.
          units: 64,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.1 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 1,
          activation: 'linear' // Regression output for margin prediction
        })
      ]
    });

    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    console.log('🧠 Profitability prediction model created');
  }

  async loadHistoricalData() {
    try {
      const database = require('../database/database');
      
      // Load client and service data for profitability analysis
      const data = await database.all(`
        SELECT 
          c.id as client_id,
          c.name as client_name,
          c.contract_value,
          c.monthly_revenue,
          c.start_date,
          c.satisfaction_score,
          c.health_score,
          COUNT(s.id) as service_count,
          COALESCE(SUM(s.monthly_revenue), 0) as total_service_revenue,
          COALESCE(SUM(s.monthly_cost), 0) as total_service_cost,
          COALESCE(AVG(s.margin), 0) as avg_margin,
          julianday('now') - julianday(c.start_date) as client_age_days
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        WHERE c.status = 'active'
        GROUP BY c.id
      `);

      this.learningData = data.map(row => ({
        clientId: row.client_id,
        clientName: row.client_name,
        features: [
          row.total_service_revenue || 0,
          row.total_service_cost || 0,
          row.client_age_days || 0,
          row.service_count || 0,
          row.satisfaction_score || 4.0,
          row.health_score || 75,
          row.contract_value || 0,
          row.monthly_revenue || 0
        ],
        margin: row.avg_margin || 0,
        actualRevenue: row.total_service_revenue || 0,
        actualCost: row.total_service_cost || 0
      }));

      console.log(`📊 Loaded ${this.learningData.length} client records for analysis`);
      
    } catch (error) {
      console.error('❌ Failed to load historical data:', error);
      this.learningData = [];
    }
  }

  async trainModel() {
    if (this.learningData.length < 5) {
      console.log('⚠️  Insufficient data for model training, using default predictions');
      return;
    }

    try {
      // Prepare training data
      const features = this.learningData.map(d => d.features);
      const targets = this.learningData.map(d => d.margin);

      // Normalize features
      const featureMatrix = new Matrix(features);
      const normalizedFeatures = this.normalizeFeatures(featureMatrix);
      
      // Convert to tensors
      const xs = tf.tensor2d(normalizedFeatures.to2DArray());
      const ys = tf.tensor2d(targets, [targets.length, 1]);

      // Train the model
      console.log('🏋️  Training profitability prediction model...');
      
      const history = await this.model.fit(xs, ys, {
        epochs: 100,
        batchSize: 8,
        validationSplit: 0.2,
        verbose: 0,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            if (epoch % 20 === 0) {
              console.log(`Epoch ${epoch}: loss = ${logs.loss.toFixed(4)}, mae = ${logs.val_mae?.toFixed(4) || 'N/A'}`);
            }
          }
        }
      });

      // Clean up tensors
      xs.dispose();
      ys.dispose();

      console.log('✅ Model training completed');
      
    } catch (error) {
      console.error('❌ Model training failed:', error);
    }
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

  async analyze(context = {}) {
    console.log('💰 Running profitability analysis...');
    
    try {
      // Reload latest data
      await this.loadHistoricalData();
      
      // Generate insights
      const insights = await this.generateProfitabilityInsights();
      
      // Generate predictions
      const predictions = await this.generateProfitabilityPredictions();
      
      // Generate recommendations
      const recommendations = this.generateRecommendations(insights, predictions);
      
      // Generate autonomous actions
      const actions = this.generateAutonomousActions(insights, predictions);
      
      const result = {
        agent: this.name,
        timestamp: new Date().toISOString(),
        insights,
        predictions,
        recommendations,
        actions,
        confidence: this.calculateOverallConfidence(insights, predictions),
        metrics: this.calculateMetrics()
      };

      // Emit insights for immediate action
      insights.forEach(insight => {
        if (insight.priority === 'critical' || insight.priority === 'high') {
          this.emit('insight', insight);
        }
      });

      // Emit autonomous actions
      actions.forEach(action => {
        if (action.autonomous) {
          this.emit('action', action);
        }
      });

      return result;
      
    } catch (error) {
      console.error('❌ Profitability analysis failed:', error);
      this.emit('error', error);
      throw error;
    }
  }

  async generateProfitabilityInsights() {
    const insights = [];
    
    if (this.learningData.length === 0) {
      return insights;
    }

    // Calculate overall profitability metrics
    const totalRevenue = this.learningData.reduce((sum, d) => sum + d.actualRevenue, 0);
    const totalCost = this.learningData.reduce((sum, d) => sum + d.actualCost, 0);
    const overallMargin = totalRevenue > 0 ? (totalRevenue - totalCost) / totalRevenue : 0;
    
    // Identify low-margin clients
    const lowMarginClients = this.learningData.filter(d => d.margin < this.thresholds.lowMargin);
    
    if (lowMarginClients.length > 0) {
      const totalLowMarginRevenue = lowMarginClients.reduce((sum, d) => sum + d.actualRevenue, 0);
      const potentialImprovement = totalLowMarginRevenue * (this.thresholds.lowMargin - lowMarginClients.reduce((sum, d) => sum + d.margin, 0) / lowMarginClients.length);
      
      insights.push({
        title: 'Low Margin Clients Identified',
        description: `${lowMarginClients.length} clients have margins below ${(this.thresholds.lowMargin * 100).toFixed(1)}%. Potential improvement: $${potentialImprovement.toLocaleString()}`,
        category: 'profitability',
        priority: lowMarginClients.length > this.learningData.length * 0.3 ? 'high' : 'medium',
        confidence: 0.9,
        impact: Math.min(90, (potentialImprovement / totalRevenue) * 100),
        data: {
          clientCount: lowMarginClients.length,
          clients: lowMarginClients.map(c => ({
            name: c.clientName,
            margin: c.margin,
            revenue: c.actualRevenue
          })),
          potentialImprovement
        },
        recommendations: [
          'Review pricing strategy for low-margin clients',
          'Optimize service delivery costs',
          'Consider renegotiating contracts'
        ]
      });
    }

    // Identify high-performing clients
    const highMarginClients = this.learningData.filter(d => d.margin > 0.4);
    
    if (highMarginClients.length > 0) {
      insights.push({
        title: 'High-Margin Client Success Pattern',
        description: `${highMarginClients.length} clients achieve >40% margins. Analyze their characteristics for replication.`,
        category: 'profitability',
        priority: 'medium',
        confidence: 0.85,
        impact: 70,
        data: {
          clientCount: highMarginClients.length,
          avgMargin: highMarginClients.reduce((sum, d) => sum + d.margin, 0) / highMarginClients.length,
          characteristics: this.analyzeHighPerformers(highMarginClients)
        },
        recommendations: [
          'Replicate high-margin client service models',
          'Target similar client profiles in sales',
          'Standardize successful service packages'
        ]
      });
    }

    // Revenue concentration risk
    const sortedClients = this.learningData.sort((a, b) => b.actualRevenue - a.actualRevenue);
    const top20PercentRevenue = sortedClients.slice(0, Math.ceil(sortedClients.length * 0.2))
      .reduce((sum, d) => sum + d.actualRevenue, 0);
    const concentrationRatio = totalRevenue > 0 ? top20PercentRevenue / totalRevenue : 0;
    
    if (concentrationRatio > 0.8) {
      insights.push({
        title: 'Revenue Concentration Risk',
        description: `Top 20% of clients represent ${(concentrationRatio * 100).toFixed(1)}% of revenue. High concentration risk detected.`,
        category: 'risk_management',
        priority: 'high',
        confidence: 0.95,
        impact: 85,
        data: {
          concentrationRatio,
          topClients: sortedClients.slice(0, 5).map(c => ({
            name: c.clientName,
            revenue: c.actualRevenue,
            percentage: (c.actualRevenue / totalRevenue) * 100
          }))
        },
        recommendations: [
          'Diversify client portfolio',
          'Implement client retention strategies for top accounts',
          'Develop new client acquisition campaigns'
        ]
      });
    }

    return insights;
  }

  analyzeHighPerformers(highMarginClients) {
    const avgServiceCount = highMarginClients.reduce((sum, d) => sum + d.features[3], 0) / highMarginClients.length;
    const avgSatisfaction = highMarginClients.reduce((sum, d) => sum + d.features[4], 0) / highMarginClients.length;
    const avgHealth = highMarginClients.reduce((sum, d) => sum + d.features[5], 0) / highMarginClients.length;
    const avgClientAge = highMarginClients.reduce((sum, d) => sum + d.features[2], 0) / highMarginClients.length;
    
    return {
      avgServiceCount: Math.round(avgServiceCount),
      avgSatisfaction: avgSatisfaction.toFixed(1),
      avgHealth: Math.round(avgHealth),
      avgClientAge: Math.round(avgClientAge),
      commonTraits: [
        avgServiceCount > 3 ? 'Multiple services' : 'Focused services',
        avgSatisfaction > 4.2 ? 'High satisfaction' : 'Standard satisfaction',
        avgHealth > 85 ? 'Excellent health' : 'Good health',
        avgClientAge > 365 ? 'Long-term relationship' : 'Newer client'
      ]
    };
  }

  async generateProfitabilityPredictions() {
    const predictions = [];
    
    if (!this.model || this.learningData.length === 0) {
      return predictions;
    }

    try {
      // Predict future margins for each client
      for (const clientData of this.learningData) {
        // Create future scenarios (3, 6, 12 months)
        const scenarios = [3, 6, 12].map(months => {
          const futureFeatures = [...clientData.features];
          futureFeatures[2] += months * 30; // Increase client age
          return { months, features: futureFeatures };
        });

        const clientPredictions = [];
        
        for (const scenario of scenarios) {
          // Normalize features
          const normalizedFeatures = this.normalizeFeatures(new Matrix([scenario.features]));
          const input = tf.tensor2d(normalizedFeatures.to2DArray());
          
          // Make prediction
          const prediction = await this.model.predict(input);
          const predictedMargin = await prediction.data();
          
          clientPredictions.push({
            timeframe: `${scenario.months} months`,
            predictedMargin: predictedMargin[0],
            confidence: this.calculatePredictionConfidence(clientData, predictedMargin[0])
          });
          
          // Clean up tensors
          input.dispose();
          prediction.dispose();
        }

        predictions.push({
          clientId: clientData.clientId,
          clientName: clientData.clientName,
          currentMargin: clientData.margin,
          predictions: clientPredictions,
          trend: this.calculateTrend(clientPredictions)
        });
      }
      
    } catch (error) {
      console.error('❌ Prediction generation failed:', error);
    }

    return predictions;
  }

  calculatePredictionConfidence(clientData, predictedMargin) {
    // Base confidence on data quality and model certainty
    let confidence = 0.7;
    
    // Increase confidence for clients with more data points
    if (clientData.features[3] > 2) confidence += 0.1; // Multiple services
    if (clientData.features[2] > 365) confidence += 0.1; // Long history
    if (clientData.features[4] > 4.0) confidence += 0.05; // High satisfaction
    
    // Decrease confidence for extreme predictions
    if (Math.abs(predictedMargin - clientData.margin) > 0.3) confidence -= 0.2;
    
    return Math.max(0.3, Math.min(0.95, confidence));
  }

  calculateTrend(predictions) {
    if (predictions.length < 2) return 'stable';
    
    const margins = predictions.map(p => p.predictedMargin);
    const slope = ss.linearRegressionLine(ss.linearRegression(margins.map((m, i) => [i, m])));
    
    if (slope(1) - slope(0) > 0.05) return 'improving';
    if (slope(1) - slope(0) < -0.05) return 'declining';
    return 'stable';
  }

  generateRecommendations(insights, predictions) {
    const recommendations = [];
    
    // Recommendations based on insights
    insights.forEach(insight => {
      if (insight.category === 'profitability' && insight.priority === 'high') {
        recommendations.push({
          type: 'pricing_optimization',
          title: 'Optimize Pricing Strategy',
          description: 'Review and adjust pricing for low-margin clients',
          priority: 'high',
          estimatedImpact: insight.data?.potentialImprovement || 0,
          timeline: '30 days',
          actions: [
            'Conduct profitability analysis by service',
            'Benchmark pricing against competitors',
            'Implement value-based pricing model'
          ]
        });
      }
    });

    // Recommendations based on predictions
    const decliningClients = predictions.filter(p => p.trend === 'declining');
    if (decliningClients.length > 0) {
      recommendations.push({
        type: 'client_intervention',
        title: 'Address Declining Client Profitability',
        description: `${decliningClients.length} clients show declining margin trends`,
        priority: 'medium',
        estimatedImpact: decliningClients.length * 5000, // Estimated impact per client
        timeline: '60 days',
        actions: [
          'Schedule client review meetings',
          'Analyze service delivery efficiency',
          'Implement cost optimization measures'
        ]
      });
    }

    return recommendations;
  }

  generateAutonomousActions(insights, predictions) {
    const actions = [];
    
    // Critical margin alerts
    const criticalInsights = insights.filter(i => i.priority === 'critical');
    if (criticalInsights.length > 0) {
      actions.push({
        id: `profitability_alert_${Date.now()}`,
        type: 'send_alert',
        description: 'Send critical profitability alert to management',
        autonomous: true,
        data: {
          recipients: ['management', 'finance'],
          insights: criticalInsights
        }
      });
    }

    // Automated reporting
    if (insights.length > 0) {
      actions.push({
        id: `profitability_report_${Date.now()}`,
        type: 'generate_report',
        description: 'Generate automated profitability report',
        autonomous: true,
        data: {
          reportType: 'profitability_analysis',
          insights,
          predictions: predictions.slice(0, 10) // Top 10 clients
        }
      });
    }

    return actions;
  }

  calculateOverallConfidence(insights, predictions) {
    if (insights.length === 0 && predictions.length === 0) return 0.5;
    
    const insightConfidence = insights.length > 0 
      ? insights.reduce((sum, i) => sum + i.confidence, 0) / insights.length 
      : 0.5;
      
    const predictionConfidence = predictions.length > 0
      ? predictions.reduce((sum, p) => {
          const avgPredConf = p.predictions.reduce((s, pred) => s + pred.confidence, 0) / p.predictions.length;
          return sum + avgPredConf;
        }, 0) / predictions.length
      : 0.5;
    
    return (insightConfidence + predictionConfidence) / 2;
  }

  calculateMetrics() {
    if (this.learningData.length === 0) {
      return {
        totalClients: 0,
        totalRevenue: 0,
        totalCost: 0,
        overallMargin: 0,
        avgMargin: 0
      };
    }

    const totalRevenue = this.learningData.reduce((sum, d) => sum + d.actualRevenue, 0);
    const totalCost = this.learningData.reduce((sum, d) => sum + d.actualCost, 0);
    const avgMargin = this.learningData.reduce((sum, d) => sum + d.margin, 0) / this.learningData.length;
    
    return {
      totalClients: this.learningData.length,
      totalRevenue,
      totalCost,
      overallMargin: totalRevenue > 0 ? (totalRevenue - totalCost) / totalRevenue : 0,
      avgMargin,
      lastAnalysis: new Date().toISOString()
    };
  }

  async updateLearning(learningData) {
    console.log('🧠 Updating Profitability Agent learning...');
    
    try {
      // Incorporate new learning data
      if (learningData.correlations) {
        // Update thresholds based on correlations
        const profitabilityCorrelations = learningData.correlations.filter(c => 
          c.category === 'profitability' || c.agents.includes('profitability')
        );
        
        if (profitabilityCorrelations.length > 0) {
          // Adjust sensitivity based on correlation strength
          const avgStrength = profitabilityCorrelations.reduce((sum, c) => sum + c.strength, 0) / profitabilityCorrelations.length;
          this.thresholds.lowMargin = Math.max(0.1, this.thresholds.lowMargin - (avgStrength - 0.5) * 0.05);
        }
      }
      
      // Retrain model with new data if significant changes detected
      if (learningData.cycle % 7 === 0) { // Weekly retraining
        await this.loadHistoricalData();
        await this.trainModel();
      }
      
      console.log('✅ Profitability Agent learning updated');
      
    } catch (error) {
      console.error('❌ Learning update failed:', error);
    }
  }

  // Enhanced Financial Intelligence Methods for MGI Platform
  
  async generateFinancialForecast(clientId, months = 12) {
    console.log(`📊 Generating ${months}-month financial forecast for client ${clientId}...`);
    
    try {
      const database = require('../database/database');
      
      // Get historical financial data
      const historicalData = await database.all(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          SUM(monthly_revenue) as revenue,
          SUM(monthly_cost) as cost,
          AVG(margin) as margin,
          COUNT(*) as service_count
        FROM services 
        WHERE client_id = ?
        GROUP BY strftime('%Y-%m', created_at)
        ORDER BY month DESC
        LIMIT 24
      `, [clientId]);
      
      if (historicalData.length < 6) {
        throw new Error('Insufficient historical data for forecasting');
      }
      
      // Prepare data for ARIMA/Prophet forecasting
      const revenues = historicalData.map(d => d.revenue).reverse();
      const costs = historicalData.map(d => d.cost).reverse();
      const margins = historicalData.map(d => d.margin).reverse();
      
      // Generate forecasts using multiple methods
      const revenueForecast = await this.forecastTimeSeries(revenues, months);
      const costForecast = await this.forecastTimeSeries(costs, months);
      const marginForecast = await this.forecastTimeSeries(margins, months);
      
      // Calculate confidence intervals
      const revenueConfidence = this.calculateConfidenceInterval(revenueForecast);
      const profitForecast = revenueForecast.map((rev, i) => rev - costForecast[i]);
      
      return {
        clientId,
        forecastPeriod: months,
        generatedAt: new Date().toISOString(),
        forecasts: {
          revenue: {
            values: revenueForecast,
            confidence: revenueConfidence,
            trend: this.calculateTrend(revenueForecast),
            seasonality: this.detectSeasonality(revenues)
          },
          cost: {
            values: costForecast,
            trend: this.calculateTrend(costForecast)
          },
          profit: {
            values: profitForecast,
            margins: marginForecast,
            projectedGrowth: this.calculateGrowthRate(profitForecast)
          }
        },
        insights: await this.generateForecastInsights(revenueForecast, costForecast, marginForecast),
        recommendations: await this.generateFinancialRecommendations(clientId, revenueForecast, costForecast)
      };
      
    } catch (error) {
      console.error('❌ Financial forecast generation failed:', error);
      throw error;
    }
  }
  
  async forecastTimeSeries(data, periods) {
    // Implement ARIMA-style forecasting using TensorFlow.js
    const windowSize = Math.min(6, data.length - 1);
    const features = [];
    const targets = [];
    
    // Create sliding windows for training
    for (let i = windowSize; i < data.length; i++) {
      features.push(data.slice(i - windowSize, i));
      targets.push(data[i]);
    }
    
    if (features.length === 0) {
      // Fallback to simple trend extrapolation
      return this.simpleLinearExtrapolation(data, periods);
    }
    
    // Create and train a simple LSTM-style model
    const model = tf.sequential({
      layers: [
        tf.layers.dense({ inputShape: [windowSize], units: 16, activation: 'relu' }),
        tf.layers.dense({ units: 8, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'linear' })
      ]
    });
    
    model.compile({
      optimizer: tf.train.adam(0.01),
      loss: 'meanSquaredError'
    });
    
    const xs = tf.tensor2d(features);
    const ys = tf.tensor1d(targets);
    
    // Quick training for forecasting
    await model.fit(xs, ys, { epochs: 50, verbose: 0 });
    
    // Generate forecasts
    const forecasts = [];
    let currentWindow = data.slice(-windowSize);
    
    for (let i = 0; i < periods; i++) {
      const prediction = model.predict(tf.tensor2d([currentWindow]));
      const value = await prediction.data();
      forecasts.push(value[0]);
      
      // Update window for next prediction
      currentWindow = [...currentWindow.slice(1), value[0]];
    }
    
    // Cleanup
    xs.dispose();
    ys.dispose();
    model.dispose();
    
    return forecasts;
  }
  
  simpleLinearExtrapolation(data, periods) {
    const n = data.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = data;
    
    // Calculate linear regression
    const slope = ss.sampleCorrelation(x, y) * (ss.sampleStandardDeviation(y) / ss.sampleStandardDeviation(x));
    const intercept = ss.mean(y) - slope * ss.mean(x);
    
    // Generate forecasts
    return Array.from({ length: periods }, (_, i) => slope * (n + i) + intercept);
  }
  
  calculateConfidenceInterval(forecast, confidence = 0.95) {
    const mean = ss.mean(forecast);
    const std = ss.sampleStandardDeviation(forecast);
    const z = 1.96; // 95% confidence
    
    return forecast.map(value => ({
      lower: value - z * std,
      upper: value + z * std
    }));
  }
  
  calculateTrend(data) {
    if (data.length < 2) return 'insufficient_data';
    
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));
    
    const firstAvg = ss.mean(firstHalf);
    const secondAvg = ss.mean(secondHalf);
    
    const change = (secondAvg - firstAvg) / firstAvg;
    
    if (change > 0.05) return 'increasing';
    if (change < -0.05) return 'decreasing';
    return 'stable';
  }
  
  detectSeasonality(data) {
    if (data.length < 12) return null;
    
    // Simple seasonality detection using autocorrelation
    const correlations = [];
    for (let lag = 1; lag <= Math.min(12, Math.floor(data.length / 2)); lag++) {
      const correlation = this.calculateAutocorrelation(data, lag);
      correlations.push({ lag, correlation });
    }
    
    // Find strongest seasonal pattern
    const maxCorr = correlations.reduce((max, curr) => 
      Math.abs(curr.correlation) > Math.abs(max.correlation) ? curr : max
    );
    
    return Math.abs(maxCorr.correlation) > 0.3 ? maxCorr.lag : null;
  }
  
  calculateAutocorrelation(data, lag) {
    const n = data.length - lag;
    const x1 = data.slice(0, n);
    const x2 = data.slice(lag);
    
    return ss.sampleCorrelation(x1, x2);
  }
  
  calculateGrowthRate(data) {
    if (data.length < 2) return 0;
    
    const start = data[0];
    const end = data[data.length - 1];
    
    return ((end - start) / start) * 100;
  }
  
  async generateForecastInsights(revenueForecast, costForecast, marginForecast) {
    const insights = [];
    
    // Revenue trend analysis
    const revenueTrend = this.calculateTrend(revenueForecast);
    if (revenueTrend === 'decreasing') {
      insights.push({
        type: 'revenue_decline',
        severity: 'high',
        message: 'Revenue forecast shows declining trend',
        impact: 'negative',
        recommendation: 'Review pricing strategy and client retention'
      });
    }
    
    // Margin analysis
    const avgMargin = ss.mean(marginForecast);
    if (avgMargin < this.thresholds.lowMargin) {
      insights.push({
        type: 'low_margin',
        severity: 'high',
        message: `Forecasted margin (${(avgMargin * 100).toFixed(1)}%) below threshold`,
        impact: 'negative',
        recommendation: 'Optimize costs or increase pricing'
      });
    }
    
    // Growth opportunity
    const revenueGrowth = this.calculateGrowthRate(revenueForecast);
    if (revenueGrowth > this.thresholds.revenueGrowthTarget * 100) {
      insights.push({
        type: 'growth_opportunity',
        severity: 'medium',
        message: `Strong revenue growth projected (${revenueGrowth.toFixed(1)}%)`,
        impact: 'positive',
        recommendation: 'Consider capacity expansion and resource planning'
      });
    }
    
    return insights;
  }
  
  async generateFinancialRecommendations(clientId, revenueForecast, costForecast) {
    const recommendations = [];
    
    // Dynamic pricing recommendations
    const currentMargin = (revenueForecast[0] - costForecast[0]) / revenueForecast[0];
    const futureMargin = (revenueForecast[revenueForecast.length - 1] - costForecast[costForecast.length - 1]) / revenueForecast[revenueForecast.length - 1];
    
    if (futureMargin < currentMargin) {
      const suggestedPriceIncrease = ((this.thresholds.profitabilityAlert - futureMargin) * revenueForecast[revenueForecast.length - 1]);
      
      recommendations.push({
        type: 'pricing_adjustment',
        priority: 'high',
        description: `Increase pricing by $${suggestedPriceIncrease.toFixed(0)} to maintain profitability`,
        expectedImpact: `Maintain ${(this.thresholds.profitabilityAlert * 100).toFixed(1)}% margin`,
        timeline: '30 days'
      });
    }
    
    // Cost optimization recommendations
    const costTrend = this.calculateTrend(costForecast);
    if (costTrend === 'increasing') {
      recommendations.push({
        type: 'cost_optimization',
        priority: 'medium',
        description: 'Review and optimize operational costs',
        expectedImpact: 'Reduce cost growth by 10-15%',
        timeline: '60 days'
      });
    }
    
    return recommendations;
  }
  
  async generateProfitabilityReport(clientId, period = 'quarterly') {
    console.log(`📋 Generating profitability report for client ${clientId}...`);
    
    try {
      const database = require('../database/database');
      
      // Get client data
      const client = await database.get(`
        SELECT c.*, 
               COUNT(s.id) as service_count,
               SUM(s.monthly_revenue) as total_revenue,
               SUM(s.monthly_cost) as total_cost,
               AVG(s.margin) as avg_margin
        FROM clients c
        LEFT JOIN services s ON c.id = s.client_id
        WHERE c.id = ?
        GROUP BY c.id
      `, [clientId]);
      
      if (!client) {
        throw new Error(`Client ${clientId} not found`);
      }
      
      // Generate forecast
      const forecast = await this.generateFinancialForecast(clientId, period === 'quarterly' ? 3 : 12);
      
      // Calculate key metrics
      const metrics = {
        currentMargin: client.avg_margin || 0,
        projectedMargin: ss.mean(forecast.forecasts.profit.margins),
        revenueGrowth: forecast.forecasts.revenue.trend,
        profitabilityScore: this.calculateProfitabilityScore(client),
        riskLevel: this.assessFinancialRisk(client, forecast)
      };
      
      return {
        clientId,
        clientName: client.name,
        reportType: period,
        generatedAt: new Date().toISOString(),
        metrics,
        forecast,
        recommendations: await this.generateComprehensiveRecommendations(client, forecast, metrics),
        exportFormats: ['pdf', 'csv', 'excel']
      };
      
    } catch (error) {
      console.error('❌ Profitability report generation failed:', error);
      throw error;
    }
  }
  
  calculateProfitabilityScore(client) {
    let score = 50; // Base score
    
    // Margin impact
    if (client.avg_margin > 0.3) score += 25;
    else if (client.avg_margin > 0.2) score += 15;
    else if (client.avg_margin < 0.1) score -= 20;
    
    // Revenue stability
    if (client.total_revenue > 10000) score += 15;
    else if (client.total_revenue < 2000) score -= 10;
    
    // Service diversity
    if (client.service_count > 3) score += 10;
    else if (client.service_count === 1) score -= 5;
    
    return Math.max(0, Math.min(100, score));
  }
  
  assessFinancialRisk(client, forecast) {
    let riskScore = 0;
    
    // Margin risk
    if (ss.mean(forecast.forecasts.profit.margins) < this.thresholds.lowMargin) {
      riskScore += 30;
    }
    
    // Revenue volatility
    const revenueStd = ss.sampleStandardDeviation(forecast.forecasts.revenue.values);
    const revenueMean = ss.mean(forecast.forecasts.revenue.values);
    const coefficientOfVariation = revenueStd / revenueMean;
    
    if (coefficientOfVariation > 0.2) riskScore += 25;
    
    // Trend risk
    if (forecast.forecasts.revenue.trend === 'decreasing') riskScore += 20;
    
    if (riskScore > 50) return 'high';
    if (riskScore > 25) return 'medium';
    return 'low';
  }
  
  async generateComprehensiveRecommendations(client, forecast, metrics) {
    const recommendations = [];
    
    // Financial recommendations from forecast
    const forecastRecs = await this.generateFinancialRecommendations(client.id, forecast.forecasts.revenue.values, forecast.forecasts.cost.values);
    recommendations.push(...forecastRecs);
    
    // Risk mitigation recommendations
    if (metrics.riskLevel === 'high') {
      recommendations.push({
        type: 'risk_mitigation',
        priority: 'critical',
        description: 'Implement immediate risk mitigation strategies',
        actions: [
          'Review contract terms and pricing',
          'Diversify service offerings',
          'Improve operational efficiency',
          'Consider client relationship review'
        ],
        timeline: '14 days'
      });
    }
    
    // Growth recommendations
    if (metrics.profitabilityScore > 75) {
      recommendations.push({
        type: 'growth_acceleration',
        priority: 'medium',
        description: 'Leverage strong profitability for growth',
        actions: [
          'Expand service offerings',
          'Increase market share',
          'Invest in automation',
          'Develop premium service tiers'
        ],
        timeline: '90 days'
      });
    }
    
    return recommendations;
  }

  getStatus() {
    return {
      initialized: this.isInitialized,
      modelTrained: this.model !== null,
      dataPoints: this.learningData.length,
      lastAnalysis: this.lastAnalysis || null,
      thresholds: this.thresholds,
      forecastingModels: Object.keys(this.forecastingModels).filter(key => this.forecastingModels[key] !== null),
      integrations: Object.keys(this.integrations).filter(key => this.integrations[key] !== null)
    };
  }

  reset() {
    console.log('🔄 Resetting Profitability Agent...');
    this.predictions.clear();
    this.learningData = [];
  }

  async shutdown() {
    console.log('⏹️  Shutting down Profitability Agent...');
    
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    
    this.isInitialized = false;
  }
}

module.exports = ProfitabilityAgent;
