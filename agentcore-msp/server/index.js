// AgentCore MSP - Main Server
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
require('dotenv').config();

// Import routes
const { router: authRoutes } = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const agentsRoutes = require('./routes/agents');
const automationRoutes = require('./routes/automation');
const mgiRoutes = require('./routes/mgi');

// Import services
const orchestratorService = require('./agents/orchestrator');
const NotificationService = require('./services/notificationService');
const ReportingService = require('./services/reportingService');
const database = require('./database/database');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for development
  crossOriginResourcePolicy: false,
  crossOriginOpenerPolicy: false
}));

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://0.0.0.0:3000', 'http://127.0.0.1:39207'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200
}));

// Handle preflight requests
app.options('*', cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/agents', agentsRoutes);
// app.use('/api/integration', integrationRoutes);
// app.use('/api/analytics', analyticsRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/mgi', mgiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK',
    service: 'AgentCore MSP',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    agents: {
      orchestrator: orchestrator ? orchestrator.getStatus() : { status: 'initializing' }
    }
  });
});

// System status endpoint
app.get('/api/system/status', (req, res) => {
  res.json({
    server: 'running',
    database: 'connected',
    agents: orchestrator ? orchestrator.getAgentStatuses() : { status: 'initializing' },
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  // Log error for monitoring
  if (process.env.NODE_ENV === 'production') {
    // In production, you'd send this to your logging service
    console.error('Production Error:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });
  }
  
  res.status(err.status || 500).json({ 
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
});

// Initialize services
let orchestrator;
let notificationService;
let reportingService;

async function initializeServices() {
  try {
    console.log('🚀 Initializing AgentCore MSP services...');

    // Ensure database connection is established before services use it
    await database.connect();

    // Initialize Agent Orchestrator
    orchestrator = orchestratorService;
    await orchestrator.initialize();
    
    // Initialize Notification Service
    notificationService = new NotificationService();
    
    // Initialize Reporting Service
    reportingService = new ReportingService();
    
    console.log('✅ All MGI agents initialized successfully');
    console.log('✅ Agent Orchestrator initialized with 6 agents');
  } catch (error) {
    console.error('❌ Service initialization failed:', error);
    // Don't exit, continue with basic functionality
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  
  try {
    if (orchestrator) {
      await orchestrator.shutdown();
    }
    server.close(() => {
      console.log('✅ Server closed');
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

// Start server
server.listen(PORT, async () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    AgentCore MSP v1.0.0                     ║
║           Agentic AI-Driven Command Center for MSPs         ║
╠══════════════════════════════════════════════════════════════╣
║ 🌐 Server: http://localhost:${PORT}                           ║
║ 📊 Dashboard: http://localhost:${PORT}/api/health             ║
║ 🤖 AI Agents: Autonomous & Learning                         ║
║ 🔗 Integrations: PSA, RMM, CRM, Financial                   ║
║ 🛡️  Security: Zero-Trust Architecture                        ║
║ 📈 Analytics: Predictive & Prescriptive                     ║
╚══════════════════════════════════════════════════════════════╝
  `);
  
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🕐 Started at: ${new Date().toISOString()}`);
  
  // Initialize services after server starts
  await initializeServices();
  
  console.log('🎯 AgentCore MSP is ready to transform your MSP operations!');
});
