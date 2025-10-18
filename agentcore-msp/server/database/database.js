// Database connection and initialization for AgentCore MSP
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'agentcore_msp.db');

class Database {
  constructor() {
    this.db = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('✅ Connected to AgentCore MSP database');
          this.initializeTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async initializeTables() {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        company_id INTEGER,
        permissions TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Companies table
      `CREATE TABLE IF NOT EXISTS companies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        industry TEXT,
        size TEXT,
        settings TEXT DEFAULT '{}',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Clients table
      `CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        industry TEXT,
        contract_value DECIMAL(10,2),
        start_date DATE,
        end_date DATE,
        status TEXT DEFAULT 'active',
        health_score INTEGER DEFAULT 75,
        churn_probability DECIMAL(3,2) DEFAULT 0.1,
        monthly_revenue DECIMAL(10,2),
        satisfaction_score DECIMAL(3,2) DEFAULT 4.0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id)
      )`,

      // Services table
      `CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        category TEXT,
        monthly_cost DECIMAL(10,2),
        monthly_revenue DECIMAL(10,2),
        margin DECIMAL(5,4),
        sla_uptime DECIMAL(5,2) DEFAULT 99.5,
        actual_uptime DECIMAL(5,2) DEFAULT 99.0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (client_id) REFERENCES clients (id)
      )`,

      // Agent insights table
      `CREATE TABLE IF NOT EXISTS agent_insights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agent_name TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT,
        priority TEXT DEFAULT 'medium',
        confidence DECIMAL(3,2) DEFAULT 0.5,
        impact INTEGER DEFAULT 50,
        data TEXT DEFAULT '{}',
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Agent actions table
      `CREATE TABLE IF NOT EXISTS agent_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        agent_name TEXT NOT NULL,
        action_type TEXT NOT NULL,
        description TEXT,
        autonomous BOOLEAN DEFAULT FALSE,
        status TEXT DEFAULT 'pending',
        data TEXT DEFAULT '{}',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Integration connections table
      `CREATE TABLE IF NOT EXISTS integrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        integration_type TEXT NOT NULL,
        name TEXT NOT NULL,
        config TEXT DEFAULT '{}',
        status TEXT DEFAULT 'inactive',
        last_sync DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id)
      )`,

      // Compliance violations table
      `CREATE TABLE IF NOT EXISTS compliance_violations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        client_id INTEGER,
        violation_type TEXT NOT NULL,
        severity TEXT DEFAULT 'medium',
        description TEXT,
        status TEXT DEFAULT 'open',
        resolved_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id),
        FOREIGN KEY (client_id) REFERENCES clients (id)
      )`,

      // Budget allocations table
      `CREATE TABLE IF NOT EXISTS budget_allocations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        department TEXT NOT NULL,
        category TEXT NOT NULL,
        allocated_amount DECIMAL(10,2),
        spent_amount DECIMAL(10,2) DEFAULT 0,
        period_start DATE,
        period_end DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id)
      )`,

      // Sales opportunities table
      `CREATE TABLE IF NOT EXISTS sales_opportunities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        client_id INTEGER,
        opportunity_type TEXT,
        description TEXT,
        estimated_value DECIMAL(10,2),
        probability DECIMAL(3,2),
        stage TEXT DEFAULT 'identified',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id),
        FOREIGN KEY (client_id) REFERENCES clients (id)
      )`,

      // System metrics table
      `CREATE TABLE IF NOT EXISTS system_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        metric_name TEXT NOT NULL,
        metric_value DECIMAL(15,4),
        metric_type TEXT,
        company_id INTEGER,
        recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id)
      )`,

      // Automation rules table
      `CREATE TABLE IF NOT EXISTS automation_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_id INTEGER NOT NULL,
        rule_name TEXT NOT NULL,
        trigger_conditions TEXT,
        actions TEXT,
        enabled BOOLEAN DEFAULT TRUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (company_id) REFERENCES companies (id)
      )`
    ];

    for (const table of tables) {
      await this.run(table);
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_clients_company_id ON clients(company_id)',
      'CREATE INDEX IF NOT EXISTS idx_services_client_id ON services(client_id)',
      'CREATE INDEX IF NOT EXISTS idx_agent_insights_agent_name ON agent_insights(agent_name)',
      'CREATE INDEX IF NOT EXISTS idx_agent_insights_priority ON agent_insights(priority)',
      'CREATE INDEX IF NOT EXISTS idx_agent_actions_agent_name ON agent_actions(agent_name)',
      'CREATE INDEX IF NOT EXISTS idx_integrations_company_id ON integrations(company_id)',
      'CREATE INDEX IF NOT EXISTS idx_compliance_violations_company_id ON compliance_violations(company_id)',
      'CREATE INDEX IF NOT EXISTS idx_budget_allocations_company_id ON budget_allocations(company_id)',
      'CREATE INDEX IF NOT EXISTS idx_sales_opportunities_company_id ON sales_opportunities(company_id)',
      'CREATE INDEX IF NOT EXISTS idx_system_metrics_company_id ON system_metrics(company_id)'
    ];

    for (const index of indexes) {
      await this.run(index);
    }

    console.log('✅ AgentCore MSP database tables initialized');
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Database connection closed');
          resolve();
        }
      });
    });
  }
}

// Create singleton instance
const database = new Database();

module.exports = database;
