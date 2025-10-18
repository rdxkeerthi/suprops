#!/bin/bash

echo "🚀 AgentCore MSP Quick Start"
echo "=============================="

# Kill existing processes
echo "🛑 Stopping existing processes..."
pkill -f "node.*agentcore-msp" 2>/dev/null
pkill -f "python3.*http.server.*3000" 2>/dev/null
lsof -ti:5000 | xargs kill -9 2>/dev/null
lsof -ti:3000 | xargs kill -9 2>/dev/null

sleep 2

# Start backend
echo "🔧 Starting backend server..."
cd /home/sec/mini_project/superops/agentcore-msp/server
npm start &
BACKEND_PID=$!

# Wait for backend
echo "⏳ Waiting for backend to initialize..."
for i in {1..20}; do
    if curl -s http://localhost:5000/api/health > /dev/null 2>&1; then
        echo "✅ Backend is ready!"
        break
    fi
    echo "   Attempt $i/20..."
    sleep 1
done

# Start frontend
echo "🎨 Starting frontend server..."
cd /home/sec/mini_project/superops/agentcore-msp/client
python3 -m http.server 3000 &
FRONTEND_PID=$!

sleep 2

# Test connection
echo "🔍 Testing API connection..."
if curl -s http://localhost:5000/api/health > /dev/null; then
    echo "✅ Backend API: http://localhost:5000"
else
    echo "❌ Backend API failed"
fi

if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend: http://localhost:3000"
else
    echo "❌ Frontend failed"
fi

echo ""
echo "🎯 AgentCore MSP is ready!"
echo "=========================="
echo "🌐 Dashboard: http://localhost:3000"
echo "🔧 API: http://localhost:5000"
echo "🔑 Login: admin@agentcore.com / admin123"
echo ""
echo "🤖 AI Agents Status:"
curl -s http://localhost:5000/api/health | grep -o '"agentCount":[0-9]*' | cut -d':' -f2 | xargs -I {} echo "   {} agents active and analyzing data"
echo ""
echo "Press Ctrl+C to stop all services"

# Cleanup function
cleanup() {
    echo ""
    echo "🛑 Shutting down AgentCore MSP..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    pkill -f "node.*agentcore-msp" 2>/dev/null
    pkill -f "python3.*http.server.*3000" 2>/dev/null
    echo "✅ All services stopped"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Keep running
wait
