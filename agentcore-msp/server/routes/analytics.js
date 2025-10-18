// Analytics routes
const express = require('express');
const database = require('../database/database');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Get profitability analytics
router.get('/profitability', authenticateToken, async (req, res) => {
  try {
    const clients = await database.all(`
      SELECT c.*, 
             COALESCE(SUM(s.monthly_revenue), 0) as total_revenue,
             COALESCE(SUM(s.monthly_cost), 0) as total_cost,
             COALESCE(AVG(s.margin), 0) as avg_margin
      FROM clients c
      LEFT JOIN services s ON c.id = s.client_id
      WHERE c.company_id = ? AND c.status = 'active'
      GROUP BY c.id
    `, [req.user.companyId]);

    const totalRevenue = clients.reduce((sum, client) => sum + (client.total_revenue || 0), 0);
    const totalCost = clients.reduce((sum, client) => sum + (client.total_cost || 0), 0);
    const profit = totalRevenue - totalCost;
    const margin = totalRevenue > 0 ? profit / totalRevenue : 0;

    res.json({
      current: {
        revenue: totalRevenue,
        cost: totalCost,
        profit,
        margin: margin * 100,
        clientCount: clients.length
      },
      topClients: clients
        .sort((a, b) => b.total_revenue - a.total_revenue)
        .slice(0, 5)
        .map(client => ({
          name: client.name,
          revenue: client.total_revenue,
          margin: client.avg_margin * 100
        }))
    });
  } catch (error) {
    console.error('Profitability analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch profitability data' });
  }
});

// Get churn analytics
router.get('/churn', authenticateToken, async (req, res) => {
  try {
    const clients = await database.all(`
      SELECT * FROM clients 
      WHERE company_id = ?
      ORDER BY churn_probability DESC
    `, [req.user.companyId]);

    const highRisk = clients.filter(c => c.churn_probability > 0.7);
    const mediumRisk = clients.filter(c => c.churn_probability > 0.3 && c.churn_probability <= 0.7);
    const lowRisk = clients.filter(c => c.churn_probability <= 0.3);

    res.json({
      summary: {
        totalClients: clients.length,
        highRiskCount: highRisk.length,
        mediumRiskCount: mediumRisk.length,
        lowRiskCount: lowRisk.length
      },
      riskSegments: {
        high: highRisk.slice(0, 10),
        medium: mediumRisk.slice(0, 10),
        low: lowRisk.slice(0, 5)
      }
    });
  } catch (error) {
    console.error('Churn analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch churn data' });
  }
});

module.exports = router;
