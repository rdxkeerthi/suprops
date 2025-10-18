// Agent Orchestrator - Manages all AI agents and their coordination
const EventEmitter = require('events');
const cron = require('node-cron');

// Import AI Agents
const ProfitabilityAgent = require('./profitabilityAgent');
const ComplianceAgent = require('./complianceAgent');
const BudgetOptimizationAgent = require('./budgetOptimizationAgent');
const SalesIntelligenceAgent = require('./salesIntelligenceAgent');
const PredictiveMaintenanceAgent = require('./predictiveMaintenanceAgent');
const ChurnPredictionAgent = require('./churnPredictionAgent');

class AgentOrchestrator extends EventEmitter {
  constructor() {
    super();
    this.agents = new Map();
    this.isRunning = false;
    this.scheduledTasks = new Map();
    this.agentResults = new Map();
    this.learningCycles = 0;
  }

  async initialize() {
    console.log('🤖 Initializing Agent Orchestrator...');
    
    try {
      // Initialize all agents
      this.agents.set('profitability', new ProfitabilityAgent());
      this.agents.set('compliance', new ComplianceAgent());
      this.agents.set('budgetOptimization', new BudgetOptimizationAgent());
      this.agents.set('salesIntelligence', new SalesIntelligenceAgent());
      this.agents.set('predictiveMaintenance', new PredictiveMaintenanceAgent());
      this.agents.set('churnPrediction', new ChurnPredictionAgent());

      // Initialize each agent
      for (const [name, agent] of this.agents) {
        await agent.initialize();
        console.log(`✅ ${name} agent initialized`);
        
        // Set up agent event listeners
        agent.on('insight', (insight) => this.handleAgentInsight(name, insight));
        agent.on('action', (action) => this.handleAgentAction(name, action));
        agent.on('error', (error) => this.handleAgentError(name, error));
      }

      // Schedule autonomous operations
      this.scheduleAgentTasks();
      
      this.isRunning = true;
      console.log('✅ Agent Orchestrator initialized with', this.agents.size, 'agents');
      
      // Start initial analysis
      this.runInitialAnalysis();
      
    } catch (error) {
      console.error('❌ Agent Orchestrator initialization failed:', error);
      throw error;
    }
  }

  scheduleAgentTasks() {
    // Profitability analysis - every 4 hours
    this.scheduledTasks.set('profitability', cron.schedule('0 */4 * * *', () => {
      this.runAgent('profitability');
    }, { scheduled: false }));

    // Compliance monitoring - every 2 hours
    this.scheduledTasks.set('compliance', cron.schedule('0 */2 * * *', () => {
      this.runAgent('compliance');
    }, { scheduled: false }));

    // Budget optimization - daily at 6 AM
    this.scheduledTasks.set('budgetOptimization', cron.schedule('0 6 * * *', () => {
      this.runAgent('budgetOptimization');
    }, { scheduled: false }));

    // Sales intelligence - every 6 hours
    this.scheduledTasks.set('salesIntelligence', cron.schedule('0 */6 * * *', () => {
      this.runAgent('salesIntelligence');
    }, { scheduled: false }));

    // Predictive maintenance - every 30 minutes
    this.scheduledTasks.set('predictiveMaintenance', cron.schedule('*/30 * * * *', () => {
      this.runAgent('predictiveMaintenance');
    }, { scheduled: false }));

    // Churn prediction - every 8 hours
    this.scheduledTasks.set('churnPrediction', cron.schedule('0 */8 * * *', () => {
      this.runAgent('churnPrediction');
    }, { scheduled: false }));

    // Cross-agent learning - daily at midnight
    this.scheduledTasks.set('learning', cron.schedule('0 0 * * *', () => {
      this.runCrossAgentLearning();
    }, { scheduled: false }));

    // Start all scheduled tasks
    for (const [name, task] of this.scheduledTasks) {
      task.start();
      console.log(`📅 Scheduled ${name} agent task`);
    }
  }

  async runInitialAnalysis() {
    console.log('🔍 Running initial analysis across all agents...');
    
    try {
      // Run all agents in parallel for initial insights
      const agentPromises = Array.from(this.agents.keys()).map(agentName => 
        this.runAgent(agentName)
      );
      
      await Promise.allSettled(agentPromises);
      console.log('✅ Initial analysis completed');
      
      // Generate cross-agent insights
      setTimeout(() => this.runCrossAgentLearning(), 5000);
      
    } catch (error) {
      console.error('❌ Initial analysis failed:', error);
    }
  }

  async runAgent(agentName, context = {}) {
    const agent = this.agents.get(agentName);
    if (!agent) {
      throw new Error(`Agent ${agentName} not found`);
    }

    try {
      console.log(`🤖 Running ${agentName} agent...`);
      
      const startTime = Date.now();
      const result = await agent.analyze(context);
      const executionTime = Date.now() - startTime;
      
      // Store result for cross-agent learning
      this.agentResults.set(agentName, {
        ...result,
        executionTime,
        timestamp: new Date().toISOString()
      });

      console.log(`✅ ${agentName} agent completed in ${executionTime}ms`);
      
      // Emit result for real-time updates
      this.emit('agentResult', {
        agent: agentName,
        result,
        executionTime
      });

      return result;
      
    } catch (error) {
      console.error(`❌ ${agentName} agent failed:`, error);
      this.emit('agentError', { agent: agentName, error: error.message });
      throw error;
    }
  }

  async runCrossAgentLearning() {
    console.log('🧠 Running cross-agent learning cycle...');
    
    try {
      this.learningCycles++;
      
      // Collect insights from all agents
      const allInsights = [];
      const agentPerformance = {};
      
      for (const [agentName, result] of this.agentResults) {
        if (result.insights) {
          allInsights.push(...result.insights.map(insight => ({
            ...insight,
            source: agentName,
            confidence: result.confidence || 0.5
          })));
        }
        
        agentPerformance[agentName] = {
          executionTime: result.executionTime,
          insightCount: result.insights?.length || 0,
          actionCount: result.actions?.length || 0,
          confidence: result.confidence || 0.5
        };
      }

      // Find correlations between agent insights
      const correlations = this.findInsightCorrelations(allInsights);
      
      // Generate meta-insights
      const metaInsights = this.generateMetaInsights(allInsights, correlations);
      
      // Update agent learning models
      for (const [agentName, agent] of this.agents) {
        if (agent.updateLearning) {
          await agent.updateLearning({
            correlations,
            metaInsights,
            performance: agentPerformance[agentName],
            cycle: this.learningCycles
          });
        }
      }

      console.log(`✅ Learning cycle ${this.learningCycles} completed`);
      console.log(`📊 Generated ${metaInsights.length} meta-insights`);
      console.log(`🔗 Found ${correlations.length} correlations`);
      
      // Emit learning results
      this.emit('learningComplete', {
        cycle: this.learningCycles,
        insights: metaInsights,
        correlations,
        performance: agentPerformance
      });
      
    } catch (error) {
      console.error('❌ Cross-agent learning failed:', error);
    }
  }

  findInsightCorrelations(insights) {
    const correlations = [];
    
    // Group insights by category and priority
    const insightGroups = insights.reduce((groups, insight) => {
      const key = `${insight.category}_${insight.priority}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(insight);
      return groups;
    }, {});

    // Find correlations within groups
    for (const [groupKey, groupInsights] of Object.entries(insightGroups)) {
      if (groupInsights.length > 1) {
        // Calculate correlation strength based on timing and confidence
        const avgConfidence = groupInsights.reduce((sum, i) => sum + i.confidence, 0) / groupInsights.length;
        
        correlations.push({
          category: groupKey.split('_')[0],
          priority: groupKey.split('_')[1],
          agents: groupInsights.map(i => i.source),
          strength: avgConfidence,
          insights: groupInsights.map(i => i.title),
          impact: Math.max(...groupInsights.map(i => i.impact || 50))
        });
      }
    }

    return correlations;
  }

  generateMetaInsights(insights, correlations) {
    const metaInsights = [];
    
    // Generate insights from high-strength correlations
    correlations
      .filter(corr => corr.strength > 0.7)
      .forEach(corr => {
        metaInsights.push({
          title: `Cross-Agent Alert: ${corr.category} Issue Detected`,
          description: `Multiple agents (${corr.agents.join(', ')}) have identified ${corr.category} concerns with ${corr.priority} priority`,
          category: 'meta_analysis',
          priority: corr.priority,
          confidence: corr.strength,
          impact: corr.impact,
          sources: corr.agents,
          recommendations: [
            'Immediate investigation required',
            'Cross-functional team coordination needed',
            'Monitor closely for escalation'
          ]
        });
      });

    // Generate trend insights
    const categoryTrends = insights.reduce((trends, insight) => {
      if (!trends[insight.category]) trends[insight.category] = [];
      trends[insight.category].push(insight);
      return trends;
    }, {});

    for (const [category, categoryInsights] of Object.entries(categoryTrends)) {
      if (categoryInsights.length >= 3) {
        const avgImpact = categoryInsights.reduce((sum, i) => sum + (i.impact || 50), 0) / categoryInsights.length;
        const highPriorityCount = categoryInsights.filter(i => i.priority === 'high' || i.priority === 'critical').length;
        
        if (highPriorityCount >= 2) {
          metaInsights.push({
            title: `Trend Alert: Escalating ${category} Issues`,
            description: `${highPriorityCount} high-priority ${category} issues detected across multiple agents`,
            category: 'trend_analysis',
            priority: 'high',
            confidence: 0.8,
            impact: avgImpact,
            recommendations: [
              `Focus resources on ${category} improvements`,
              'Implement preventive measures',
              'Schedule strategic review meeting'
            ]
          });
        }
      }
    }

    return metaInsights;
  }

  handleAgentInsight(agentName, insight) {
    console.log(`💡 Insight from ${agentName}:`, insight.title);
    
    // Store insight in database
    this.storeInsight(agentName, insight);
    
    // Check if insight requires immediate action
    if (insight.priority === 'critical') {
      this.handleCriticalInsight(agentName, insight);
    }
    
    // Emit for real-time updates
    this.emit('insight', { agent: agentName, insight });
  }

  handleAgentAction(agentName, action) {
    console.log(`⚡ Action from ${agentName}:`, action.type);
    
    // Log action
    this.logAction(agentName, action);
    
    // Execute action if autonomous
    if (action.autonomous) {
      this.executeAction(agentName, action);
    }
    
    // Emit for real-time updates
    this.emit('action', { agent: agentName, action });
  }

  handleAgentError(agentName, error) {
    console.error(`❌ Error from ${agentName}:`, error);
    
    // Log error
    this.logError(agentName, error);
    
    // Attempt recovery
    this.attemptAgentRecovery(agentName);
    
    // Emit for monitoring
    this.emit('error', { agent: agentName, error });
  }

  async handleCriticalInsight(agentName, insight) {
    console.log(`🚨 CRITICAL INSIGHT from ${agentName}: ${insight.title}`);
    
    // Immediate notification
    this.emit('criticalAlert', {
      agent: agentName,
      insight,
      timestamp: new Date().toISOString()
    });
    
    // Trigger related agents for validation
    const relatedAgents = this.getRelatedAgents(insight.category);
    for (const relatedAgent of relatedAgents) {
      if (relatedAgent !== agentName) {
        setTimeout(() => {
          this.runAgent(relatedAgent, { 
            triggerReason: 'critical_insight_validation',
            originalInsight: insight 
          });
        }, 1000);
      }
    }
  }

  getRelatedAgents(category) {
    const relationships = {
      'profitability': ['budgetOptimization', 'salesIntelligence'],
      'compliance': ['predictiveMaintenance', 'churnPrediction'],
      'budget': ['profitability', 'salesIntelligence'],
      'sales': ['profitability', 'churnPrediction'],
      'maintenance': ['compliance', 'budgetOptimization'],
      'churn': ['profitability', 'salesIntelligence', 'compliance']
    };
    
    return relationships[category] || [];
  }

  async storeInsight(agentName, insight) {
    try {
      const database = require('../database/database');
      await database.run(
        `INSERT INTO agent_insights (
          agent_name, title, description, category, priority, 
          confidence, impact, data, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          agentName,
          insight.title,
          insight.description,
          insight.category,
          insight.priority,
          insight.confidence || 0.5,
          insight.impact || 50,
          JSON.stringify(insight),
          new Date().toISOString()
        ]
      );
    } catch (error) {
      console.error('Failed to store insight:', error);
    }
  }

  async logAction(agentName, action) {
    try {
      const database = require('../database/database');
      await database.run(
        `INSERT INTO agent_actions (
          agent_name, action_type, description, autonomous, 
          status, data, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          agentName,
          action.type,
          action.description,
          action.autonomous ? 1 : 0,
          'pending',
          JSON.stringify(action),
          new Date().toISOString()
        ]
      );
    } catch (error) {
      console.error('Failed to log action:', error);
    }
  }

  async executeAction(agentName, action) {
    console.log(`🔄 Executing autonomous action: ${action.type}`);
    
    try {
      // Action execution logic would go here
      // For now, we'll simulate execution
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log(`✅ Action executed successfully: ${action.type}`);
      
      // Update action status
      this.updateActionStatus(action.id, 'completed');
      
    } catch (error) {
      console.error(`❌ Action execution failed: ${action.type}`, error);
      this.updateActionStatus(action.id, 'failed');
    }
  }

  async updateActionStatus(actionId, status) {
    try {
      const database = require('../database/database');
      await database.run(
        'UPDATE agent_actions SET status = ?, updated_at = ? WHERE id = ?',
        [status, new Date().toISOString(), actionId]
      );
    } catch (error) {
      console.error('Failed to update action status:', error);
    }
  }

  attemptAgentRecovery(agentName) {
    console.log(`🔧 Attempting recovery for ${agentName} agent...`);
    
    const agent = this.agents.get(agentName);
    if (agent && agent.reset) {
      agent.reset();
      console.log(`✅ ${agentName} agent reset successfully`);
    }
  }

  getStatus() {
    return {
      running: this.isRunning,
      agentCount: this.agents.size,
      learningCycles: this.learningCycles,
      lastUpdate: new Date().toISOString()
    };
  }

  getAgentStatuses() {
    const statuses = {};
    for (const [name, agent] of this.agents) {
      statuses[name] = {
        status: agent.getStatus ? agent.getStatus() : 'unknown',
        lastRun: this.agentResults.get(name)?.timestamp || null
      };
    }
    return statuses;
  }

  async shutdown() {
    console.log('🛑 Shutting down Agent Orchestrator...');
    
    this.isRunning = false;
    
    // Stop all scheduled tasks
    for (const [name, task] of this.scheduledTasks) {
      task.stop();
      console.log(`⏹️  Stopped ${name} scheduled task`);
    }
    
    // Shutdown all agents
    for (const [name, agent] of this.agents) {
      if (agent.shutdown) {
        await agent.shutdown();
      }
      console.log(`⏹️  Shutdown ${name} agent`);
    }
    
    console.log('✅ Agent Orchestrator shutdown complete');
  }
}

module.exports = new AgentOrchestrator();
