# MGI Platform - MSP Growth Intelligence Suite

A comprehensive business intelligence platform that helps MSPs grow through advanced financial forecasting, cost optimization, and sales intelligence using cutting-edge AI and machine learning.

## Platform Overview

The **MSP Growth Intelligence Suite (MGI Platform)** unifies three core modules into one intelligent, cloud-based system:

### Core Modules

#### 1. **MSP-FinSight** - Financial Intelligence & Profitability
- **ARIMA/Prophet Revenue Forecasting** with 95% confidence intervals
- **Dynamic Pricing Recommender** based on margin optimization
- **Profitability Scoring** with risk assessment
- **QuickBooks/FreshBooks Integration** for real-time data sync
- **Automated PDF/CSV Reports** with executive summaries

#### 2. **OptiSpend** - IT Budget & Resource Optimization  
- **SaaS License Utilization Analysis** with waste detection
- **ML-Based Spend Prediction** using TensorFlow.js
- **Anomaly Detection** for budget overruns
- **AI Cost-Saving Recommendations** with ROI calculations
- **Departmental Spend Visualization** and optimization

#### 3. **GrowTrack** - Sales & Marketing Growth Intelligence
- **Advanced Churn Prediction** using Random Forest + XGBoost
- **Lead Scoring & Conversion Optimization** 
- **Campaign ROI Analysis** with attribution modeling
- **Upsell & Cross-sell Assistant** with opportunity matrix
- **CRM Integration** (HubSpot/Salesforce/Pipedrive)

## 🚀 Running the Platform Locally

### Prerequisites
- **Node.js** (v16+ recommended)
- **Python 3** (for serving dashboard)
- **Git** (for cloning)

### Quick Start Guide

#### 1. **Start the Backend API Server**
Open Terminal 1:
```bash
cd /home/sec/mini_project/superops/agentcore-msp/server
npm install
npm start
```

**Expected Output:**
```
🚀 Initializing AgentCore MSP services...
✅ All MGI agents initialized successfully
✅ Agent Orchestrator initialized with 6 agents
🎯 AgentCore MSP is ready to transform your MSP operations!
```

- **Backend URL:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

#### 2. **Start the Dashboard Client**
Open Terminal 2 (keep Terminal 1 running):
```bash
cd /home/sec/mini_project/superops/agentcore-msp/client
python3 -m http.server 3000
```

**Expected Output:**
```
Serving HTTP on 0.0.0.0 port 3000 (http://0.0.0.0:3000/) ...
```

#### 3. **Access the Dashboard**
- **Dashboard URL:** `http://localhost:3000/mgi-dashboard.html`
- Open in your browser and you should see the MGI Platform dashboard
- Check browser console (F12) for connection status logs

### 🔧 Troubleshooting

#### Backend Issues
```bash
# If port 5000 is busy:
lsof -ti:5000 | xargs kill -9
npm start

# Check if backend is responding:
curl http://localhost:5000/api/health
```

#### Dashboard Issues
```bash
# If dashboard won't load, restart client:
# Press Ctrl+C in Terminal 2, then:
python3 -m http.server 3000

# Check both servers are running:
lsof -i :5000  # Should show node process
lsof -i :3000  # Should show python process
```

#### Environment Configuration
- Edit `agentcore-msp/server/.env` for API keys and settings
- Default `CLIENT_URL=http://localhost:3000` should work for local development

### 🧪 Testing the Integration
1. **Backend Health:** Visit `http://localhost:5000/api/health`
2. **Dashboard:** Visit `http://localhost:3000/mgi-dashboard.html`
3. **Console Logs:** Open browser DevTools (F12) → Console tab
4. **Expected Console Output:**
   ```
   🟢 Backend Status: OK
   🤖 Active Agents: 6
   ✅ Dashboard data loaded successfully
   ```

### 🛑 Stopping the Platform
- **Terminal 1 (Backend):** Press `Ctrl+C`
- **Terminal 2 (Dashboard):** Press `Ctrl+C`

### 📊 Status Check Script
Run the automated status checker:
```bash
cd /home/sec/mini_project/superops/agentcore-msp
./check-status.sh
```

This will verify:
- ✅ Backend API server status (Port 5000)
- ✅ Dashboard client server status (Port 3000)  
- ✅ API health endpoint response
- ✅ Dashboard accessibility

## 🎯 Complete Startup Commands

**Terminal 1 - Backend:**
```bash
cd /home/sec/mini_project/superops/agentcore-msp/server
npm start
```

**Terminal 2 - Dashboard:**
```bash
cd /home/sec/mini_project/superops/agentcore-msp/client
python3 -m http.server 3000
```

**Browser:**
```
http://localhost:3000/mgi-dashboard.html
```

## ✅ Success Indicators
- Backend shows: `🎯 AgentCore MSP is ready to transform your MSP operations!`
- Dashboard shows: `Serving HTTP on 0.0.0.0 port 3000`
- Browser console shows: `🟢 Backend Status: OK` and `🤖 Active Agents: 6`

## 🎯 Platform Features

### **Integrated Dashboard System**
- **Command Center** (`index.html`) - Main AI agent overview and system status
- **MGI Platform** (`mgi-dashboard.html`) - Complete business intelligence suite
- **Seamless Navigation** - Easy switching between interfaces

### **Real-Time Intelligence**
- ✅ **Live Data Updates** - Automatic refresh every 30 seconds
- ✅ **Interactive Charts** - Revenue forecasts, client health, profitability trends
- ✅ **AI-Powered Insights** - Churn prediction, cost optimization, sales intelligence
- ✅ **Performance Monitoring** - System health and agent status tracking

### **Business Intelligence Modules**
1. **MSP-FinSight** - Financial forecasting and profitability analysis
2. **OptiSpend** - IT budget optimization and license utilization
3. **GrowTrack** - Sales intelligence and churn risk management
4. **Automated Reports** - PDF/CSV generation and executive summaries

### **Technical Architecture**
- **Backend**: Node.js with 6 autonomous AI agents + Decision Mesh
- **Frontend**: Responsive HTML/CSS/JavaScript with Alpine.js
- **Charts**: Chart.js with real-time data visualization
- **API Integration**: RESTful endpoints with health monitoring
- **Real-Time Updates**: WebSocket support and periodic data refresh
- **AI/ML Engine**: LSTM forecasting, TensorFlow.js, Python analytics
- **Security**: RBAC/MFA authentication, JWT tokens, audit logging
- **Data Pipeline**: CRM/ERP integration, automated ETL processes

## 🚀 **Advanced Features (Phase 2)**

### **Autonomous Decision Mesh**
- **Multi-Agent RL**: Agents negotiate decisions using reinforcement learning
- **Auto-Approval**: High-confidence decisions executed automatically (85%+ threshold)
- **Human Escalation**: Complex decisions escalated with full context
- **Learning Loop**: System learns from decision outcomes to improve accuracy

### **Real-Time Alerting & Playbooks**
- **WebSocket Alerts**: Live streaming alerts to all connected dashboards
- **Response Playbooks**: YAML-defined automated response workflows
- **Escalation Management**: Automatic escalation with timeout handling
- **Alert History**: Complete audit trail of all alerts and responses

### **Advanced Analytics Engine**
- **LSTM Revenue Forecasting**: Deep learning models for 6-month revenue prediction
- **Drift Detection**: Automatic model retraining when data patterns change
- **Graph Analytics**: Client relationship mapping and cross-sell opportunities
- **Confidence Intervals**: Statistical confidence bounds on all predictions

### **Enterprise Data Integration**
- **CRM Sync**: HubSpot, Salesforce, Pipedrive real-time synchronization
- **ERP Integration**: QuickBooks, FreshBooks financial data pipeline
- **Automated ETL**: Scheduled data ingestion with transformation
- **Data Caching**: Local SQLite cache for offline analytics

### **Enhanced Reporting Engine**
- **PDF Generation**: Puppeteer-based professional report generation
- **Executive Templates**: Handlebars templates for branded reports
- **Scheduled Reports**: Cron-based automated report delivery
- **Email Distribution**: SMTP integration for report distribution

### **Security & Compliance**
- **RBAC System**: Role-based access control (Admin, Manager, Analyst, Viewer)
- **MFA Support**: TOTP-based two-factor authentication
- **JWT Authentication**: Secure token-based API access
- **Audit Logging**: Complete activity tracking and compliance reporting
- **Rate Limiting**: API protection against abuse and DoS attacks
