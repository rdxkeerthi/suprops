// Agent management routes
const express = require('express');
const database = require('../database/database');
const { authenticateToken } = require('./auth');
const AgentOrchestrator = require('../agents/orchestrator');

const router = express.Router();

// Get all agent statuses
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const orchestratorStatus = AgentOrchestrator.getStatus();
    const agentStatuses = AgentOrchestrator.getAgentStatuses();
    
    res.json({
      orchestrator: orchestratorStatus,
      agents: agentStatuses,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Agent status error:', error);
    res.status(500).json({ error: 'Failed to get agent status' });
  }
});

// Run specific agent
router.post('/run/:agentName', authenticateToken, async (req, res) => {
  try {
    const { agentName } = req.params;
    const { context } = req.body;
    
    const result = await AgentOrchestrator.runAgent(agentName, {
      ...context,
      companyId: req.user.companyId,
      triggeredBy: req.user.userId
    });
    
    res.json({
      agent: agentName,
      result,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error(`Agent ${req.params.agentName} run error:`, error);
    res.status(500).json({ error: `Failed to run ${req.params.agentName} agent` });
  }
});

// Get agent insights
router.get('/insights', authenticateToken, async (req, res) => {
  try {
    const { agent, priority, limit = 50 } = req.query;
    
    let query = 'SELECT * FROM agent_insights WHERE status = "active"';
    const params = [];
    
    if (agent) {
      query += ' AND agent_name = ?';
      params.push(agent);
    }
    
    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const insights = await database.all(query, params);
    
    res.json(insights);
  } catch (error) {
    console.error('Agent insights error:', error);
    res.status(500).json({ error: 'Failed to fetch agent insights' });
  }
});

// Get agent actions
router.get('/actions', authenticateToken, async (req, res) => {
  try {
    const { agent, status, limit = 50 } = req.query;
    
    let query = 'SELECT * FROM agent_actions WHERE 1=1';
    const params = [];
    
    if (agent) {
      query += ' AND agent_name = ?';
      params.push(agent);
    }
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const actions = await database.all(query, params);
    
    res.json(actions);
  } catch (error) {
    console.error('Agent actions error:', error);
    res.status(500).json({ error: 'Failed to fetch agent actions' });
  }
});

// Update insight status
router.put('/insights/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    await database.run(
      'UPDATE agent_insights SET status = ? WHERE id = ?',
      [status, id]
    );
    
    const updatedInsight = await database.get(
      'SELECT * FROM agent_insights WHERE id = ?',
      [id]
    );
    
    res.json(updatedInsight);
  } catch (error) {
    console.error('Update insight error:', error);
    res.status(500).json({ error: 'Failed to update insight' });
  }
});

// Get agent performance metrics
router.get('/metrics', authenticateToken, async (req, res) => {
  try {
    const metrics = await database.all(`
      SELECT 
        agent_name,
        COUNT(*) as total_insights,
        COUNT(CASE WHEN priority = 'critical' THEN 1 END) as critical_insights,
        COUNT(CASE WHEN priority = 'high' THEN 1 END) as high_insights,
        AVG(confidence) as avg_confidence,
        AVG(impact) as avg_impact,
        MAX(created_at) as last_insight
      FROM agent_insights 
      WHERE created_at > date('now', '-7 days')
      GROUP BY agent_name
      ORDER BY total_insights DESC
    `);
    
    res.json(metrics);
  } catch (error) {
    console.error('Agent metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch agent metrics' });
  }
});

module.exports = router;
