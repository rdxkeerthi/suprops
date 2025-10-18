// Automation routes
const express = require('express');
const database = require('../database/database');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Get automation rules
router.get('/rules', authenticateToken, async (req, res) => {
  try {
    const rules = await database.all(`
      SELECT * FROM automation_rules 
      WHERE company_id = ?
      ORDER BY created_at DESC
    `, [req.user.companyId]);

    res.json(rules);
  } catch (error) {
    console.error('Get automation rules error:', error);
    res.status(500).json({ error: 'Failed to fetch automation rules' });
  }
});

// Create automation rule
router.post('/rules', authenticateToken, async (req, res) => {
  try {
    const { rule_name, trigger_conditions, actions, enabled } = req.body;
    
    const result = await database.run(`
      INSERT INTO automation_rules (company_id, rule_name, trigger_conditions, actions, enabled)
      VALUES (?, ?, ?, ?, ?)
    `, [req.user.companyId, rule_name, JSON.stringify(trigger_conditions), JSON.stringify(actions), enabled]);

    const newRule = await database.get(
      'SELECT * FROM automation_rules WHERE id = ?',
      [result.id]
    );

    res.status(201).json(newRule);
  } catch (error) {
    console.error('Create automation rule error:', error);
    res.status(500).json({ error: 'Failed to create automation rule' });
  }
});

module.exports = router;
