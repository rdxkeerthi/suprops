#!/bin/bash

echo "🔍 MGI Platform Status Check"
echo "================================"

# Check Backend (Port 5000)
echo "📡 Backend API (Port 5000):"
if lsof -i :5000 > /dev/null 2>&1; then
    echo "  ✅ Backend server is running"
    if curl -s http://localhost:5000/api/health > /dev/null; then
        echo "  ✅ API is responding"
        HEALTH=$(curl -s http://localhost:5000/api/health | grep -o '"status":"[^"]*"' | cut -d'"' -f4)
        echo "  📊 Status: $HEALTH"
    else
        echo "  ❌ API is not responding"
    fi
else
    echo "  ❌ Backend server is not running"
    echo "  💡 Run: cd agentcore-msp/server && npm start"
fi

echo ""

# Check Dashboard (Port 3000)
echo "🖥️  Dashboard Client (Port 3000):"
if lsof -i :3000 > /dev/null 2>&1; then
    echo "  ✅ Dashboard server is running"
    if curl -s http://localhost:3000/mgi-dashboard.html > /dev/null; then
        echo "  ✅ Dashboard is accessible"
        echo "  🌐 URL: http://localhost:3000/mgi-dashboard.html"
    else
        echo "  ❌ Dashboard is not accessible"
    fi
else
    echo "  ❌ Dashboard server is not running"
    echo "  💡 Run: cd agentcore-msp/client && python3 -m http.server 3000"
fi

echo ""
echo "🎯 Quick Commands:"
echo "  Backend:   cd agentcore-msp/server && npm start"
echo "  Dashboard: cd agentcore-msp/client && python3 -m http.server 3000"
echo "  Health:    curl http://localhost:5000/api/health"
echo "  Browse:    http://localhost:3000/mgi-dashboard.html"
