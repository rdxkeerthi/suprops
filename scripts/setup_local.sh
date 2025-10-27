#!/bin/bash

# AgentCore MSP - Local Development Setup Script
# This script sets up the complete local development environment

set -e  # Exit on error

echo "🚀 AgentCore MSP - Local Development Setup"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Docker found${NC}"

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Docker Compose found${NC}"

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo -e "${YELLOW}⚠️  .env.local not found. Creating from .env.example...${NC}"
    cp .env.example .env.local
    echo -e "${GREEN}✅ Created .env.local${NC}"
    echo -e "${YELLOW}⚠️  Please edit .env.local and add your OpenAI API key${NC}"
    echo ""
    read -p "Press Enter to continue after editing .env.local..."
fi

# Stop any existing containers
echo ""
echo "🛑 Stopping any existing containers..."
docker-compose down -v 2>/dev/null || true

# Pull latest images
echo ""
echo "📥 Pulling latest Docker images..."
docker-compose pull

# Build custom images
echo ""
echo "🔨 Building custom images..."
docker-compose build

# Start services
echo ""
echo "🚀 Starting services..."
docker-compose up -d

# Wait for services to be healthy
echo ""
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check service health
echo ""
echo "🏥 Checking service health..."

services=("postgres" "redis" "kafka" "minio" "backend" "frontend")
for service in "${services[@]}"; do
    if docker-compose ps | grep -q "$service.*Up"; then
        echo -e "${GREEN}✅ $service is running${NC}"
    else
        echo -e "${RED}❌ $service failed to start${NC}"
    fi
done

# Initialize database
echo ""
echo "🗄️  Initializing database..."
docker-compose exec -T backend python -c "
from core.database import init_db
import asyncio
asyncio.run(init_db())
print('✅ Database initialized')
" 2>/dev/null || echo -e "${YELLOW}⚠️  Database initialization skipped (may already be initialized)${NC}"

# Seed demo data (optional)
echo ""
read -p "Do you want to seed demo data? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🌱 Seeding demo data..."
    docker-compose exec -T backend python scripts/seed_demo_data.py 2>/dev/null || echo -e "${YELLOW}⚠️  Demo data seeding skipped${NC}"
fi

# Display access information
echo ""
echo "=========================================="
echo -e "${GREEN}✅ Setup complete!${NC}"
echo "=========================================="
echo ""
echo "📍 Access URLs:"
echo "   Frontend:        http://localhost:3000"
echo "   Backend API:     http://localhost:8000"
echo "   API Docs:        http://localhost:8000/docs"
echo "   Grafana:         http://localhost:3001 (admin/admin)"
echo "   MinIO Console:   http://localhost:9001 (minioadmin/minioadmin)"
echo ""
echo "🔐 Demo Credentials:"
echo "   Email:    demo@agentcore.com"
echo "   Password: Demo123!@#"
echo ""
echo "📊 Useful Commands:"
echo "   View logs:       docker-compose logs -f [service]"
echo "   Stop services:   docker-compose down"
echo "   Restart:         docker-compose restart [service]"
echo "   Shell access:    docker-compose exec [service] bash"
echo ""
echo "📚 Documentation:"
echo "   Architecture:    docs/architecture.md"
echo "   Security:        docs/security_model.md"
echo "   Deployment:      docs/deployment_guide.md"
echo ""
echo -e "${GREEN}Happy coding! 🎉${NC}"
