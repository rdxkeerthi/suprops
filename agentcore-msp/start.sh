#!/bin/bash

# AgentCore MSP Startup Script

echo "🚀 Starting AgentCore MSP..."

# Kill any existing processes
echo "🛑 Stopping existing processes..."
pkill -f "node.*agentcore-msp"
pkill -f "python3.*http.server.*3000"

# Wait a moment for processes to stop
sleep 2

# Start the backend server
echo "🔧 Starting backend server..."
cd server
npm start &
BACKEND_PID=$!

# Wait for backend to start
echo "⏳ Waiting for backend to initialize..."
sleep 8

# Start the frontend server
echo "🎨 Starting frontend server..."
cd ../client
python3 -m http.server 3000 &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 3

echo ""
echo "✅ AgentCore MSP is now running!"
echo ""
echo "🌐 Frontend Dashboard: http://localhost:3000"
echo "🔧 Backend API: http://localhost:5000"
echo "📊 Health Check: http://localhost:5000/api/health"
echo ""
echo "🔑 Demo Login Credentials:"
echo "   Email: admin@agentcore.com"
echo "   Password: admin123"
echo ""
echo "🤖 AI Agents Status:"
echo "   - Profitability Agent: Analyzing client margins"
echo "   - Compliance Agent: Monitoring SLA violations"
echo "   - Churn Prediction: Identifying at-risk clients"
echo "   - Budget Optimization: Finding cost savings"
echo "   - Sales Intelligence: Discovering opportunities"
echo "   - Predictive Maintenance: Preventing failures"
echo ""
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down AgentCore MSP..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    pkill -f "node.*agentcore-msp"
    pkill -f "python3.*http.server.*3000"
    echo "✅ All services stopped"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Wait for user to stop
wait
