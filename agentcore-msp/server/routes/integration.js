// Integration management routes
const express = require('express');
const database = require('../database/database');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Get all integrations
router.get('/', authenticateToken, async (req, res) => {
  try {
    const integrations = await database.all(`
      SELECT * FROM integrations 
      WHERE company_id = ?
      ORDER BY integration_type, name
    `, [req.user.companyId]);

    res.json(integrations);
  } catch (error) {
    console.error('Get integrations error:', error);
    res.status(500).json({ error: 'Failed to fetch integrations' });
  }
});

// Get integration status
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const integrations = await database.all(`
      SELECT integration_type, COUNT(*) as total,
             COUNT(CASE WHEN status = 'active' THEN 1 END) as active
      FROM integrations 
      WHERE company_id = ?
      GROUP BY integration_type
    `, [req.user.companyId]);

    res.json(integrations);
  } catch (error) {
    console.error('Integration status error:', error);
    res.status(500).json({ error: 'Failed to fetch integration status' });
  }
});

module.exports = router;
