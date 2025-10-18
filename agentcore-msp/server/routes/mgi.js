// MGI Platform API Routes
// Unified API endpoints for MSP Growth Intelligence Suite

const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const ProfitabilityAgent = require('../agents/profitabilityAgent');
const BudgetOptimizationAgent = require('../agents/budgetOptimizationAgent');
const SalesIntelligenceAgent = require('../agents/salesIntelligenceAgent');
const ReportingService = require('../services/reportingService');
const NotificationService = require('../services/notificationService');

// Initialize services
const profitabilityAgent = new ProfitabilityAgent();
const budgetAgent = new BudgetOptimizationAgent();
const salesAgent = new SalesIntelligenceAgent();
const reportingService = new ReportingService();
const notificationService = new NotificationService();

// Initialize agents
Promise.all([
  profitabilityAgent.initialize(),
  budgetAgent.initialize(),
  salesAgent.initialize()
]).then(() => {
  console.log('✅ All MGI agents initialized successfully');
}).catch(error => {
  console.error('❌ MGI agent initialization failed:', error);
});

// ===== MSP-FinSight Routes =====

// Generate financial forecast
router.post('/finsight/forecast/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { months = 12 } = req.body;
    
    const forecast = await profitabilityAgent.generateFinancialForecast(clientId, months);
    
    res.json({
      success: true,
      data: forecast
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generate profitability report
router.post('/finsight/report/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    const { period = 'quarterly', format = 'pdf' } = req.body;
    
    const reportData = await profitabilityAgent.generateProfitabilityReport(clientId, period);
    const report = await reportingService.generateProfitabilityReport(reportData, format);
    
    res.json({
      success: true,
      data: {
        report: reportData,
        file: report
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get profitability insights
router.get('/finsight/insights/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    
    const insights = await profitabilityAgent.analyze({ companyId });
    
    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== OptiSpend Routes =====

// Analyze SaaS license utilization
router.get('/optispend/licenses/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    
    const analysis = await budgetAgent.analyzeSaaSLicenseUtilization(companyId);
    
    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Predict next month spend
router.post('/optispend/predict/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { department } = req.body;
    
    const prediction = await budgetAgent.predictNextMonthSpend(companyId, department);
    
    res.json({
      success: true,
      data: prediction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generate cost optimization report
router.post('/optispend/report/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { format = 'pdf' } = req.body;
    
    const reportData = await budgetAgent.generateCostOptimizationReport(companyId);
    const report = await reportingService.generateCostOptimizationReport(reportData, format);
    
    res.json({
      success: true,
      data: {
        report: reportData,
        file: report
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== GrowTrack Routes =====

// Predict client churn
router.get('/growtrack/churn/:clientId', async (req, res) => {
  try {
    const { clientId } = req.params;
    
    const churnPrediction = await salesAgent.predictClientChurn(clientId);
    
    // Send alert if high churn risk
    if (churnPrediction.riskLevel === 'high') {
      const alert = notificationService.createChurnRiskAlert(churnPrediction);
      await notificationService.sendAlert(alert);
    }
    
    res.json({
      success: true,
      data: churnPrediction
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get sales insights
router.get('/growtrack/insights/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    
    const insights = await salesAgent.analyze({ companyId });
    
    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Generate sales intelligence report
router.post('/growtrack/report/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { format = 'pdf' } = req.body;
    
    const salesData = await salesAgent.analyze({ companyId });
    const report = await reportingService.generateSalesIntelligenceReport(salesData, format);
    
    res.json({
      success: true,
      data: {
        report: salesData,
        file: report
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== Unified Dashboard Routes =====

// Get executive dashboard data
router.get('/dashboard/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    
    // Run all analyses in parallel
    const [profitabilityInsights, costInsights, salesInsights] = await Promise.all([
      profitabilityAgent.analyze({ companyId }),
      budgetAgent.analyze({ companyId }),
      salesAgent.analyze({ companyId })
    ]);
    
    // Calculate KPIs
    const kpis = {
      monthlyRevenue: profitabilityInsights.metrics?.totalRevenue || 0,
      profitMargin: (profitabilityInsights.metrics?.avgMargin || 0.25) * 100,
      churnRisk: salesInsights.insights?.filter(i => i.category === 'churn_risk').length || 0,
      costSavings: costInsights.insights?.reduce((sum, i) => sum + (i.data?.potentialSavings || 0), 0) || 0
    };
    
    res.json({
      success: true,
      data: {
        kpis,
        profitability: profitabilityInsights,
        costOptimization: costInsights,
        salesIntelligence: salesInsights,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== Reporting Routes =====

// Generate consolidated report
router.post('/reports/consolidated/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { format = 'pdf' } = req.body;
    
    // Get data from all modules
    const [profitabilityData, costData, salesData] = await Promise.all([
      profitabilityAgent.analyze({ companyId }),
      budgetAgent.generateCostOptimizationReport(companyId),
      salesAgent.analyze({ companyId })
    ]);
    
    const report = await reportingService.generateConsolidatedReport(
      profitabilityData, 
      costData, 
      salesData, 
      format
    );
    
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get reports list
router.get('/reports', async (req, res) => {
  try {
    const reports = await reportingService.getReportsList();
    
    res.json({
      success: true,
      data: reports
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Download report
router.get('/reports/download/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filepath = path.join(reportingService.reportsDir, filename);
    
    if (!fs.existsSync(filepath)) {
      return res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }
    
    res.download(filepath);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Schedule automatic reports
router.post('/reports/schedule/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { schedule = 'monthly' } = req.body;
    
    const result = await reportingService.scheduleAutomaticReports(companyId, schedule);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== Notification Routes =====

// Send custom alert
router.post('/notifications/alert', async (req, res) => {
  try {
    const alert = req.body;
    
    const result = await notificationService.sendAlert(alert);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Configure Slack webhook
router.post('/notifications/slack/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { webhookUrl } = req.body;
    
    notificationService.configureSlackWebhook(companyId, webhookUrl);
    
    res.json({
      success: true,
      message: 'Slack webhook configured successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Test notifications
router.post('/notifications/test', async (req, res) => {
  try {
    const result = await notificationService.testNotifications();
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get notification history
router.get('/notifications/history', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const history = notificationService.getNotificationHistory(parseInt(limit));
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get alert statistics
router.get('/notifications/stats', async (req, res) => {
  try {
    const stats = notificationService.getAlertStatistics();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ===== System Health Routes =====

// Get system status
router.get('/health', async (req, res) => {
  try {
    const status = {
      profitabilityAgent: profitabilityAgent.getStatus(),
      budgetAgent: budgetAgent.getStatus(),
      salesAgent: salesAgent.getStatus(),
      notifications: notificationService.getAlertStatistics(),
      timestamp: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Trigger manual analysis
router.post('/analyze/:companyId', async (req, res) => {
  try {
    const { companyId } = req.params;
    const { modules = ['all'] } = req.body;
    
    const results = {};
    
    if (modules.includes('all') || modules.includes('profitability')) {
      results.profitability = await profitabilityAgent.analyze({ companyId });
    }
    
    if (modules.includes('all') || modules.includes('budget')) {
      results.budget = await budgetAgent.analyze({ companyId });
    }
    
    if (modules.includes('all') || modules.includes('sales')) {
      results.sales = await salesAgent.analyze({ companyId });
    }
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
