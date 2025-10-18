#!/bin/bash

echo "🚀 Starting MGI Platform..."
echo "================================"

# Check if ports are available
if lsof -i :5000 > /dev/null 2>&1; then
    echo "⚠️  Port 5000 is busy. Killing existing process..."
    lsof -ti:5000 | xargs kill -9 2>/dev/null
    sleep 2
fi

if lsof -i :3000 > /dev/null 2>&1; then
    echo "⚠️  Port 3000 is busy. Killing existing process..."
    lsof -ti:3000 | xargs kill -9 2>/dev/null
    sleep 2
fi

echo ""
echo "📡 Starting Backend API Server..."
echo "Run this command in Terminal 1:"
echo "cd /home/sec/mini_project/superops/agentcore-msp/server && npm start"
echo ""

echo "🖥️  Starting Dashboard Client..."
echo "Run this command in Terminal 2:"
echo "cd /home/sec/mini_project/superops/agentcore-msp/client && python3 -m http.server 3000"
echo ""

echo "🌐 Then open in browser:"
echo "http://localhost:3000/mgi-dashboard.html"
echo ""

echo "📊 Check status anytime with:"
echo "./check-status.sh"
echo ""

echo "🎯 MGI Platform startup guide complete!"
echo "Follow the commands above in separate terminals."
