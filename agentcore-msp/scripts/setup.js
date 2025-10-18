#!/usr/bin/env node

// AgentCore MSP Setup Script
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    AgentCore MSP Setup                      ║
║           Agentic AI-Driven Command Center for MSPs         ║
╚══════════════════════════════════════════════════════════════╝
`);

async function setup() {
  try {
    console.log('🚀 Starting AgentCore MSP setup...\n');

    // Step 1: Install dependencies
    console.log('📦 Installing dependencies...');
    await installDependencies();

    // Step 2: Initialize database
    console.log('🗄️  Initializing database...');
    await initializeDatabase();

    // Step 3: Seed sample data
    console.log('🌱 Seeding sample data...');
    await seedSampleData();

    // Step 4: Create environment files
    console.log('⚙️  Creating environment configuration...');
    await createEnvironmentFiles();

    // Step 5: Setup complete
    console.log(`
✅ AgentCore MSP setup completed successfully!

🎯 Next steps:
1. Start the development server:
   npm run dev

2. Open your browser to:
   http://localhost:3000

3. Login with demo credentials:
   Email: admin@agentcore.com
   Password: admin123

🤖 AI Agents will start automatically and begin analyzing your MSP data.
📊 Check the dashboard for real-time insights and recommendations.

Happy MSP managing! 🚀
    `);

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    process.exit(1);
  }
}

async function installDependencies() {
  const commands = [
    'npm install',
    'cd server && npm install',
    'cd ../client && npm install'
  ];

  for (const command of commands) {
    console.log(`   Running: ${command}`);
    try {
      execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    } catch (error) {
      throw new Error(`Failed to run: ${command}`);
    }
  }
  console.log('✅ Dependencies installed\n');
}

async function initializeDatabase() {
  try {
    // Initialize database with tables
    const database = require('../server/database/database');
    await database.connect();
    console.log('✅ Database initialized\n');
  } catch (error) {
    throw new Error(`Database initialization failed: ${error.message}`);
  }
}

async function seedSampleData() {
  try {
    const database = require('../server/database/database');
    const bcrypt = require('bcryptjs');

    // Check if data already exists
    const existingUsers = await database.get('SELECT COUNT(*) as count FROM users');
    if (existingUsers.count > 0) {
      console.log('   Sample data already exists, skipping...');
      return;
    }

    // Create sample company
    const companyResult = await database.run(
      'INSERT INTO companies (name, industry, size, settings) VALUES (?, ?, ?, ?)',
      [
        'AgentCore MSP Demo',
        'IT Services',
        'medium',
        JSON.stringify({
          timezone: 'UTC-5',
          currency: 'USD',
          fiscalYearStart: '01-01'
        })
      ]
    );
    const companyId = companyResult.id;

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await database.run(
      'INSERT INTO users (email, password, name, role, company_id, permissions) VALUES (?, ?, ?, ?, ?, ?)',
      [
        'admin@agentcore.com',
        hashedPassword,
        'AgentCore Admin',
        'admin',
        companyId,
        JSON.stringify(['all'])
      ]
    );

    // Create sample clients
    const clients = [
      {
        name: 'TechCorp Solutions',
        industry: 'Technology',
        contract_value: 75000,
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        monthly_revenue: 6250,
        satisfaction_score: 4.5,
        health_score: 92,
        churn_probability: 0.08
      },
      {
        name: 'HealthCare Plus',
        industry: 'Healthcare',
        contract_value: 45000,
        start_date: '2024-02-01',
        end_date: '2024-12-31',
        monthly_revenue: 3750,
        satisfaction_score: 4.2,
        health_score: 85,
        churn_probability: 0.15
      },
      {
        name: 'Finance First',
        industry: 'Finance',
        contract_value: 60000,
        start_date: '2024-01-15',
        end_date: '2024-12-31',
        monthly_revenue: 5000,
        satisfaction_score: 3.8,
        health_score: 72,
        churn_probability: 0.35
      },
      {
        name: 'Manufacturing Inc',
        industry: 'Manufacturing',
        contract_value: 35000,
        start_date: '2024-03-01',
        end_date: '2024-12-31',
        monthly_revenue: 2916.67,
        satisfaction_score: 4.7,
        health_score: 95,
        churn_probability: 0.05
      },
      {
        name: 'Retail Dynamics',
        industry: 'Retail',
        contract_value: 28000,
        start_date: '2024-04-01',
        end_date: '2024-12-31',
        monthly_revenue: 2333.33,
        satisfaction_score: 3.2,
        health_score: 58,
        churn_probability: 0.78
      }
    ];

    const clientIds = [];
    for (const client of clients) {
      const result = await database.run(
        `INSERT INTO clients (
          company_id, name, industry, contract_value, start_date, end_date,
          monthly_revenue, satisfaction_score, health_score, churn_probability
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          companyId,
          client.name,
          client.industry,
          client.contract_value,
          client.start_date,
          client.end_date,
          client.monthly_revenue,
          client.satisfaction_score,
          client.health_score,
          client.churn_probability
        ]
      );
      clientIds.push(result.id);
    }

    // Create sample services
    const services = [
      { client_id: clientIds[0], name: '24/7 Monitoring', category: 'monitoring', monthly_cost: 2000, monthly_revenue: 3500, sla_uptime: 99.9, actual_uptime: 99.8 },
      { client_id: clientIds[0], name: 'Cloud Backup', category: 'backup', monthly_cost: 1200, monthly_revenue: 2750, sla_uptime: 99.5, actual_uptime: 99.7 },
      { client_id: clientIds[1], name: 'Help Desk Support', category: 'support', monthly_cost: 1500, monthly_revenue: 2500, sla_uptime: 99.0, actual_uptime: 98.8 },
      { client_id: clientIds[1], name: 'Security Monitoring', category: 'security', monthly_cost: 800, monthly_revenue: 1250, sla_uptime: 99.9, actual_uptime: 99.9 },
      { client_id: clientIds[2], name: 'Network Management', category: 'networking', monthly_cost: 2000, monthly_revenue: 3000, sla_uptime: 99.5, actual_uptime: 99.2 },
      { client_id: clientIds[2], name: 'Patch Management', category: 'maintenance', monthly_cost: 800, monthly_revenue: 2000, sla_uptime: 99.0, actual_uptime: 99.5 },
      { client_id: clientIds[3], name: 'Premium Support', category: 'support', monthly_cost: 1000, monthly_revenue: 1916.67, sla_uptime: 99.5, actual_uptime: 99.6 },
      { client_id: clientIds[3], name: 'Advanced Security', category: 'security', monthly_cost: 600, monthly_revenue: 1000, sla_uptime: 99.9, actual_uptime: 99.9 },
      { client_id: clientIds[4], name: 'Basic Monitoring', category: 'monitoring', monthly_cost: 1000, monthly_revenue: 1333.33, sla_uptime: 99.0, actual_uptime: 98.5 },
      { client_id: clientIds[4], name: 'Email Support', category: 'support', monthly_cost: 500, monthly_revenue: 1000, sla_uptime: 99.0, actual_uptime: 99.1 }
    ];

    for (const service of services) {
      const margin = service.monthly_revenue > 0 ? (service.monthly_revenue - service.monthly_cost) / service.monthly_revenue : 0;
      await database.run(
        'INSERT INTO services (client_id, name, category, monthly_cost, monthly_revenue, margin, sla_uptime, actual_uptime) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [service.client_id, service.name, service.category, service.monthly_cost, service.monthly_revenue, margin, service.sla_uptime, service.actual_uptime]
      );
    }

    // Create sample integrations
    const integrations = [
      { integration_type: 'PSA', name: 'ConnectWise Manage', status: 'active' },
      { integration_type: 'RMM', name: 'N-able N-central', status: 'active' },
      { integration_type: 'CRM', name: 'HubSpot', status: 'inactive' },
      { integration_type: 'Financial', name: 'QuickBooks Online', status: 'active' }
    ];

    for (const integration of integrations) {
      await database.run(
        'INSERT INTO integrations (company_id, integration_type, name, status, config) VALUES (?, ?, ?, ?, ?)',
        [companyId, integration.integration_type, integration.name, integration.status, JSON.stringify({})]
      );
    }

    // Create sample budget allocations
    const budgets = [
      { department: 'IT Operations', category: 'Software Licenses', allocated_amount: 50000, spent_amount: 35000 },
      { department: 'IT Operations', category: 'Hardware', allocated_amount: 30000, spent_amount: 22000 },
      { department: 'Sales & Marketing', category: 'Marketing Tools', allocated_amount: 25000, spent_amount: 18000 },
      { department: 'Human Resources', category: 'Training', allocated_amount: 15000, spent_amount: 8000 }
    ];

    for (const budget of budgets) {
      await database.run(
        'INSERT INTO budget_allocations (company_id, department, category, allocated_amount, spent_amount, period_start, period_end) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [companyId, budget.department, budget.category, budget.allocated_amount, budget.spent_amount, '2024-01-01', '2024-12-31']
      );
    }

    // Create sample sales opportunities
    const opportunities = [
      { client_id: clientIds[0], opportunity_type: 'upsell', description: 'Additional security services', estimated_value: 15000, probability: 0.8 },
      { client_id: clientIds[1], opportunity_type: 'expansion', description: 'New office location support', estimated_value: 25000, probability: 0.6 },
      { client_id: clientIds[2], opportunity_type: 'renewal', description: 'Contract renewal with 20% increase', estimated_value: 72000, probability: 0.7 }
    ];

    for (const opportunity of opportunities) {
      await database.run(
        'INSERT INTO sales_opportunities (company_id, client_id, opportunity_type, description, estimated_value, probability) VALUES (?, ?, ?, ?, ?, ?)',
        [companyId, opportunity.client_id, opportunity.opportunity_type, opportunity.description, opportunity.estimated_value, opportunity.probability]
      );
    }

    console.log('✅ Sample data seeded successfully');
    console.log(`   - 1 company created`);
    console.log(`   - 1 admin user created`);
    console.log(`   - ${clients.length} clients created`);
    console.log(`   - ${services.length} services created`);
    console.log(`   - ${integrations.length} integrations configured`);
    console.log(`   - ${budgets.length} budget allocations created`);
    console.log(`   - ${opportunities.length} sales opportunities created\n`);

  } catch (error) {
    throw new Error(`Sample data seeding failed: ${error.message}`);
  }
}

async function createEnvironmentFiles() {
  // Server .env file
  const serverEnvContent = `NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000
JWT_SECRET=agentcore-msp-super-secret-jwt-key-change-in-production
DATABASE_PATH=./database/agentcore_msp.db

# AI/ML Configuration
OPENAI_API_KEY=your-openai-api-key-here
TENSORFLOW_BACKEND=cpu

# Integration Configuration
CONNECTWISE_API_URL=https://api.connectwisedev.com
NCENTRAL_API_URL=https://api.n-able.com
HUBSPOT_API_KEY=your-hubspot-api-key
QUICKBOOKS_CLIENT_ID=your-quickbooks-client-id

# Monitoring & Logging
LOG_LEVEL=info
ENABLE_METRICS=true
ENABLE_WEBSOCKETS=true`;

  const serverEnvPath = path.join(__dirname, '../server/.env');
  if (!fs.existsSync(serverEnvPath)) {
    fs.writeFileSync(serverEnvPath, serverEnvContent);
    console.log('   ✅ Server .env file created');
  }

  // Client package.json (if it doesn't exist)
  const clientPackageJson = {
    "name": "agentcore-msp-client",
    "version": "1.0.0",
    "private": true,
    "dependencies": {
      "@testing-library/jest-dom": "^5.16.4",
      "@testing-library/react": "^13.3.0",
      "@testing-library/user-event": "^13.5.0",
      "react": "^18.2.0",
      "react-dom": "^18.2.0",
      "react-router-dom": "^6.3.0",
      "react-scripts": "5.0.1",
      "axios": "^1.4.0",
      "recharts": "^2.7.2",
      "lucide-react": "^0.263.1",
      "tailwindcss": "^3.3.0",
      "autoprefixer": "^10.4.14",
      "postcss": "^8.4.24",
      "react-hot-toast": "^2.4.1",
      "date-fns": "^2.30.0",
      "ws": "^8.13.0"
    },
    "scripts": {
      "start": "react-scripts start",
      "build": "react-scripts build",
      "test": "react-scripts test",
      "eject": "react-scripts eject"
    },
    "eslintConfig": {
      "extends": [
        "react-app",
        "react-app/jest"
      ]
    },
    "browserslist": {
      "production": [
        ">0.2%",
        "not dead",
        "not op_mini all"
      ],
      "development": [
        "last 1 chrome version",
        "last 1 firefox version",
        "last 1 safari version"
      ]
    },
    "proxy": "http://localhost:5000"
  };

  const clientPackagePath = path.join(__dirname, '../client/package.json');
  if (!fs.existsSync(clientPackagePath)) {
    // Create client directory if it doesn't exist
    const clientDir = path.dirname(clientPackagePath);
    if (!fs.existsSync(clientDir)) {
      fs.mkdirSync(clientDir, { recursive: true });
    }
    fs.writeFileSync(clientPackagePath, JSON.stringify(clientPackageJson, null, 2));
    console.log('   ✅ Client package.json created');
  }

  console.log('✅ Environment files configured\n');
}

// Run setup if called directly
if (require.main === module) {
  setup().catch(error => {
    console.error('Setup failed:', error);
    process.exit(1);
  });
}

module.exports = setup;
