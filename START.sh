#!/bin/bash

# AgentCore MSP - Quick Start Script
# Run this to start the entire platform

set -e

echo "🚀 AgentCore MSP - Quick Start"
echo "=============================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo -e "${YELLOW}⚠️  .env.local not found. Creating from template...${NC}"
    cp .env.example .env.local
    echo -e "${GREEN}✅ Environment file created${NC}"
    echo -e "${GREEN}✅ Using local AI models (no API keys required!)${NC}"
fi

echo -e "${GREEN}✅ Environment configured${NC}"
echo -e "${GREEN}✅ AI Engine: Using local open-source models${NC}"
echo ""

# Train ML models first
echo "🧠 Training IntelliCore ML models..."
cd ai_engine && python3 train_models.py && cd ..
echo ""

# Start services
echo "🚀 Starting all services..."
docker compose -f docker-compose.simple.yml up -d --build

echo ""
echo "⏳ Waiting for services to be ready (30 seconds)..."
sleep 30

# Check service health
echo ""
echo "🏥 Checking service health..."

services=(
    "http://localhost:8000/api/v1/health|Backend API"
    "http://localhost:8001/health|AI Engine"
    "http://localhost:9090/-/healthy|Prometheus"
)

for service in "${services[@]}"; do
    IFS='|' read -r url name <<< "$service"
    if curl -s -f "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $name${NC}"
    else
        echo -e "${YELLOW}⚠️  $name (starting...)${NC}"
    fi
done

echo ""
echo "=============================="
echo -e "${GREEN}✅ AgentCore MSP is running!${NC}"
echo "=============================="
echo ""
echo "📍 Access URLs:"
echo "   Frontend:        http://localhost:3000"
echo "   Backend API:     http://localhost:8000/docs"
echo "   AI Engine:       http://localhost:8001/docs"
echo "   Grafana:         http://localhost:3001 (admin/admin)"
echo "   Prometheus:      http://localhost:9090"
echo "   MinIO Console:   http://localhost:9001 (minioadmin/minioadmin)"
echo ""
echo "📊 Power BI Endpoints:"
echo "   Profitability:   http://localhost:8000/api/v1/powerbi/profitability"
echo "   SLA Compliance:  http://localhost:8000/api/v1/powerbi/sla-compliance"
echo "   Violations:      http://localhost:8000/api/v1/powerbi/violations"
echo "   Summary:         http://localhost:8000/api/v1/powerbi/summary"
echo ""
echo "🔧 Useful Commands:"
echo "   View logs:       docker-compose logs -f"
echo "   Stop services:   docker-compose down"
echo "   Restart:         docker-compose restart"
echo ""
echo "📚 Documentation:"
echo "   Quick Start:     RUN_PROJECT.md"
echo "   Architecture:    docs/architecture.md"
echo "   API Reference:   http://localhost:8000/docs"
echo ""
echo -e "${GREEN}🎉 Happy coding!${NC}"
