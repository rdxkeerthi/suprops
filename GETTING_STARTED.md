# 🚀 Getting Started with AgentCore MSP

Welcome to **AgentCore MSP** - your enterprise-grade SaaS platform for MSP intelligence!

## 📋 Quick Start (5 Minutes)

### Option 1: Automated Setup (Recommended)

```bash
# Navigate to project directory
cd /home/sec/mini_project/superops

# Run automated setup script
./scripts/setup_local.sh
```

This script will:
- ✅ Check prerequisites (Docker, Docker Compose)
- ✅ Create `.env.local` from template
- ✅ Pull and build Docker images
- ✅ Start all services
- ✅ Initialize database
- ✅ Optionally seed demo data

### Option 2: Manual Setup

```bash
# 1. Create environment file
cp .env.example .env.local

# 2. Edit .env.local and add your OpenAI API key
nano .env.local
# Set: OPENAI_API_KEY=sk-your-key-here

# 3. Start all services
docker-compose up -d

# 4. Check service status
docker-compose ps

# 5. View logs
docker-compose logs -f
```

## 🌐 Access the Application

Once setup is complete, access:

| Service | URL | Credentials |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | demo@agentcore.com / Demo123!@# |
| **Backend API** | http://localhost:8000 | - |
| **API Documentation** | http://localhost:8000/docs | - |
| **Grafana** | http://localhost:3001 | admin / admin |
| **MinIO Console** | http://localhost:9001 | minioadmin / minioadmin |

## 🎯 What You Can Do

### 1. Explore the Dashboard
- View client profitability metrics
- Monitor SLA compliance
- Track IT budget optimization
- Analyze sales opportunities

### 2. Interact with AI Agents
- Ask the **Profitability Agent** about client margins
- Query the **Compliance Agent** for SLA violations
- Get recommendations from the **Budget Agent**
- Discover upsell opportunities with the **Sales Agent**

### 3. Manage Clients
- Add new clients
- Update contract details
- Track health scores
- Monitor churn risk

### 4. View Analytics
- Real-time profitability dashboards
- SLA compliance reports
- Budget vs. actual spend
- Sales pipeline metrics

## 🛠️ Development Workflow

### Backend Development

```bash
# Access backend container
docker-compose exec backend bash

# Run database migrations
alembic upgrade head

# Create new migration
alembic revision --autogenerate -m "description"

# Run tests
pytest tests/ -v

# Check code quality
bandit -r . -f json
```

### Frontend Development

```bash
# Access frontend container
docker-compose exec frontend sh

# Install new package
npm install <package-name>

# Run linter
npm run lint

# Build for production
npm run build
```

### Database Operations

```bash
# Access PostgreSQL
docker-compose exec postgres psql -U postgres -d agentcore_dev

# Backup database
docker-compose exec postgres pg_dump -U postgres agentcore_dev > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres agentcore_dev < backup.sql
```

## 📊 Monitoring & Debugging

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend

# Last 100 lines
docker-compose logs --tail=100 backend
```

### Check Service Health

```bash
# Backend health
curl http://localhost:8000/api/v1/health

# Frontend
curl http://localhost:3000

# Prometheus metrics
curl http://localhost:8000/metrics
```

### Access Grafana Dashboards

1. Open http://localhost:3001
2. Login with `admin` / `admin`
3. Navigate to Dashboards
4. View pre-configured dashboards:
   - System Metrics
   - Application Performance
   - Database Performance
   - API Request Rates

## 🔧 Common Tasks

### Restart a Service

```bash
docker-compose restart backend
```

### Rebuild a Service

```bash
docker-compose up -d --build backend
```

### Stop All Services

```bash
docker-compose down
```

### Stop and Remove All Data

```bash
docker-compose down -v
```

### Update Dependencies

```bash
# Backend
docker-compose exec backend pip install -r requirements.txt

# Frontend
docker-compose exec frontend npm install
```

## 🐛 Troubleshooting

### Services Won't Start

```bash
# Check Docker daemon
sudo systemctl status docker

# Check logs for errors
docker-compose logs backend

# Remove old containers and volumes
docker-compose down -v
docker-compose up -d
```

### Database Connection Issues

```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Check connection
docker-compose exec postgres pg_isready

# Reset database
docker-compose down -v
docker-compose up -d postgres
```

### Port Already in Use

```bash
# Find process using port
sudo lsof -i :8000

# Kill process
sudo kill -9 <PID>

# Or change port in docker-compose.yml
```

### Out of Memory

```bash
# Check Docker resources
docker stats

# Increase Docker memory limit in Docker Desktop settings
# Recommended: 8GB RAM, 4 CPUs
```

## 📚 Next Steps

### Learn the Architecture
- Read [Architecture Documentation](docs/architecture.md)
- Understand [Security Model](docs/security_model.md)
- Review [API Reference](docs/api_reference.md)

### Customize the Platform
- Add new AI agents
- Create custom dashboards
- Integrate with your PSA/RMM/CRM
- Configure alerts and notifications

### Deploy to Production
- Follow [Deployment Guide](docs/deployment_guide.md)
- Set up AWS infrastructure with Terraform
- Configure CI/CD pipeline
- Enable monitoring and alerting

## 🆘 Getting Help

### Documentation
- **Architecture**: `docs/architecture.md`
- **Security**: `docs/security_model.md`
- **Deployment**: `docs/deployment_guide.md`
- **API Reference**: `docs/api_reference.md`

### Community
- **GitHub Issues**: Report bugs and request features
- **Slack**: Join our community (coming soon)
- **Email**: support@agentcore-msp.com

### Useful Commands Reference

```bash
# View all running containers
docker-compose ps

# Follow logs for all services
docker-compose logs -f

# Execute command in container
docker-compose exec <service> <command>

# Scale a service
docker-compose up -d --scale backend=3

# View resource usage
docker stats

# Clean up unused resources
docker system prune -a
```

## ✅ Verification Checklist

After setup, verify everything is working:

- [ ] Frontend loads at http://localhost:3000
- [ ] Backend API responds at http://localhost:8000/api/v1/health
- [ ] API docs accessible at http://localhost:8000/docs
- [ ] Can login with demo credentials
- [ ] Grafana dashboards show metrics
- [ ] Database contains demo data
- [ ] Redis is caching requests
- [ ] Kafka topics are created

## 🎉 You're Ready!

Congratulations! You now have a fully functional enterprise SaaS platform running locally.

Start exploring the features, customize it to your needs, and when ready, deploy to production!

**Happy building! 🚀**

---

**Need help?** Check the [Troubleshooting](#-troubleshooting) section or reach out to the community.
