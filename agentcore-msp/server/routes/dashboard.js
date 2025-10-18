// Dashboard routes for AgentCore MSP
const express = require('express');
const database = require('../database/database');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Get dashboard overview
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const [
      clientStats,
      revenueStats,
      serviceStats,
      recentInsights,
      agentStatus
    ] = await Promise.all([
      getClientStats(req.user.companyId),
      getRevenueStats(req.user.companyId),
      getServiceStats(req.user.companyId),
      getRecentInsights(req.user.companyId),
      getAgentStatus()
    ]);

    res.json({
      clients: clientStats,
      revenue: revenueStats,
      services: serviceStats,
      insights: recentInsights,
      agents: agentStatus,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get real-time metrics
router.get('/metrics', authenticateToken, async (req, res) => {
  try {
    const metrics = await database.all(`
      SELECT metric_name, metric_value, metric_type, recorded_at
      FROM system_metrics 
      WHERE company_id = ? OR company_id IS NULL
      ORDER BY recorded_at DESC 
      LIMIT 50
    `, [req.user.companyId]);

    res.json(metrics);
  } catch (error) {
    console.error('Metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

// Get agent insights
router.get('/insights', authenticateToken, async (req, res) => {
  try {
    const insights = await database.all(`
      SELECT * FROM agent_insights 
      WHERE status = 'active'
      ORDER BY priority DESC, created_at DESC 
      LIMIT 20
    `);

    res.json(insights);
  } catch (error) {
    console.error('Insights error:', error);
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

// Helper functions
async function getClientStats(companyId) {
  const stats = await database.get(`
    SELECT 
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
      COUNT(CASE WHEN churn_probability > 0.7 THEN 1 END) as highRisk,
      AVG(health_score) as avgHealth,
      AVG(satisfaction_score) as avgSatisfaction
    FROM clients 
    WHERE company_id = ?
  `, [companyId]);

  return {
    total: stats.total || 0,
    active: stats.active || 0,
    highRisk: stats.highRisk || 0,
    avgHealth: Math.round(stats.avgHealth || 75),
    avgSatisfaction: parseFloat((stats.avgSatisfaction || 4.0).toFixed(1))
  };
}

async function getRevenueStats(companyId) {
  const stats = await database.get(`
    SELECT 
      COALESCE(SUM(s.monthly_revenue), 0) as totalRevenue,
      COALESCE(SUM(s.monthly_cost), 0) as totalCost,
      COALESCE(AVG(s.margin), 0) as avgMargin
    FROM services s
    JOIN clients c ON s.client_id = c.id
    WHERE c.company_id = ? AND c.status = 'active'
  `, [companyId]);

  const revenue = stats.totalRevenue || 0;
  const cost = stats.totalCost || 0;
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  return {
    monthly: revenue,
    annual: revenue * 12,
    profit,
    margin: parseFloat(margin.toFixed(1)),
    growth: 8.5 // Mock growth percentage
  };
}

async function getServiceStats(companyId) {
  const stats = await database.get(`
    SELECT 
      COUNT(*) as total,
      COUNT(DISTINCT s.category) as categories,
      AVG(s.margin) as avgMargin,
      COUNT(CASE WHEN s.actual_uptime < s.sla_uptime THEN 1 END) as slaViolations
    FROM services s
    JOIN clients c ON s.client_id = c.id
    WHERE c.company_id = ?
  `, [companyId]);

  return {
    total: stats.total || 0,
    categories: stats.categories || 0,
    avgMargin: parseFloat(((stats.avgMargin || 0) * 100).toFixed(1)),
    slaViolations: stats.slaViolations || 0
  };
}

async function getRecentInsights(companyId) {
  const insights = await database.all(`
    SELECT agent_name, title, category, priority, impact, created_at
    FROM agent_insights 
    WHERE status = 'active'
    ORDER BY created_at DESC 
    LIMIT 5
  `);

  return insights.map(insight => ({
    ...insight,
    impact: Math.round(insight.impact || 50)
  }));
}

async function getAgentStatus() {
  // This would normally get status from the Agent Orchestrator
  return {
    total: 6,
    active: 6,
    lastUpdate: new Date().toISOString(),
    agents: {
      profitability: 'active',
      compliance: 'active',
      churnPrediction: 'active',
      budgetOptimization: 'active',
      salesIntelligence: 'active',
      predictiveMaintenance: 'active'
    }
  };
}

module.exports = router;
