# 🚀 AgentCore MSP - Quick Reference Guide

## 📍 Essential URLs

| Service | URL | Purpose |
|---------|-----|---------|
| **Frontend** | http://localhost:3000 | Main application UI |
| **Backend API** | http://localhost:8000 | REST API |
| **API Docs** | http://localhost:8000/docs | Interactive API documentation |
| **Grafana** | http://localhost:3001 | Monitoring dashboards |
| **Prometheus** | http://localhost:9090 | Metrics database |
| **MinIO** | http://localhost:9001 | S3-compatible storage console |

## 🔐 Default Credentials

```
Application:
  Email:    demo@agentcore.com
  Password: Demo123!@#

Grafana:
  Username: admin
  Password: admin

MinIO:
  Username: minioadmin
  Password: minioadmin
```

## ⚡ Quick Commands

### Start Everything
```bash
./scripts/setup_local.sh
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Restart Services
```bash
# All services
docker-compose restart

# Specific service
docker-compose restart backend
```

### Stop Everything
```bash
docker-compose down
```

### Clean Reset (Remove all data)
```bash
docker-compose down -v
docker-compose up -d
```

## 🗂️ Project Structure

```
superops/
├── backend/              # FastAPI backend
│   ├── api/             # REST endpoints
│   ├── core/            # Config, database, security
│   ├── models/          # SQLAlchemy models
│   ├── services/        # Business logic
│   └── middleware/      # Security, rate limiting
│
├── frontend/            # Next.js frontend
│   ├── app/            # Pages (App Router)
│   ├── components/     # UI components
│   └── lib/            # Utilities
│
├── infra/              # Infrastructure
│   ├── terraform/      # AWS provisioning
│   ├── helm/           # Kubernetes deployment
│   └── monitoring/     # Prometheus, Grafana
│
├── docs/               # Documentation
│   ├── architecture.md
│   ├── security_model.md
│   └── deployment_guide.md
│
└── docker-compose.yml  # Local development
```

## 🔧 Common Tasks

### Database Operations
```bash
# Access PostgreSQL
docker-compose exec postgres psql -U postgres -d agentcore_dev

# Run migrations
docker-compose exec backend alembic upgrade head

# Create migration
docker-compose exec backend alembic revision --autogenerate -m "description"

# Backup database
docker-compose exec postgres pg_dump -U postgres agentcore_dev > backup.sql
```

### Backend Development
```bash
# Access backend shell
docker-compose exec backend bash

# Install new package
docker-compose exec backend pip install <package>

# Run tests
docker-compose exec backend pytest tests/ -v

# Check code quality
docker-compose exec backend bandit -r . -f json
```

### Frontend Development
```bash
# Access frontend shell
docker-compose exec frontend sh

# Install new package
docker-compose exec frontend npm install <package>

# Run linter
docker-compose exec frontend npm run lint

# Build for production
docker-compose exec frontend npm run build
```

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Find process
sudo lsof -i :8000

# Kill process
sudo kill -9 <PID>
```

### Services Won't Start
```bash
# Check Docker
sudo systemctl status docker

# Remove old containers
docker-compose down -v
docker-compose up -d
```

### Database Connection Issues
```bash
# Check PostgreSQL
docker-compose exec postgres pg_isready

# Restart database
docker-compose restart postgres
```

### Out of Memory
```bash
# Check resources
docker stats

# Increase Docker memory in Docker Desktop settings
# Recommended: 8GB RAM, 4 CPUs
```

## 📊 Health Checks

```bash
# Backend health
curl http://localhost:8000/api/v1/health

# Frontend
curl http://localhost:3000

# Database
docker-compose exec postgres pg_isready

# Redis
docker-compose exec redis redis-cli ping

# Prometheus metrics
curl http://localhost:8000/metrics
```

## 🔍 Monitoring

### View Metrics in Grafana
1. Open http://localhost:3001
2. Login: admin / admin
3. Navigate to Dashboards
4. View system metrics

### Check Logs
```bash
# Real-time logs
docker-compose logs -f backend

# Last 100 lines
docker-compose logs --tail=100 backend

# Search logs
docker-compose logs backend | grep ERROR
```

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| `README.md` | Project overview |
| `GETTING_STARTED.md` | Step-by-step setup |
| `FINAL_SUMMARY.md` | Complete implementation details |
| `docs/architecture.md` | System architecture (50+ pages) |
| `docs/security_model.md` | Security documentation |
| `docs/deployment_guide.md` | Deployment instructions |
| `PROJECT_STRUCTURE.md` | Directory layout |

## 🚀 Deployment

### Local Development
```bash
./scripts/setup_local.sh
```

### AWS Production
```bash
# Provision infrastructure
cd infra/terraform
terraform init
terraform apply -var-file=environments/production.tfvars

# Deploy application
cd ../helm/agentcore-msp
helm install agentcore . -n agentcore-production -f values/production.yaml
```

## 🎯 Key Features

### Core Modules
- ✅ Client Profitability Analysis
- ✅ SLA Compliance Monitoring
- ✅ IT Budget Optimization
- ✅ Sales Intelligence
- ✅ Churn Prediction

### AI Agents
- 🤖 Profitability Agent
- 🤖 Compliance Agent
- 🤖 Budget Optimization Agent
- 🤖 Sales Intelligence Agent
- 🤖 Churn Prediction Agent

### Security
- 🔒 OAuth2/OIDC Authentication
- 🔒 RBAC Authorization
- 🔒 Multi-tenant Isolation
- 🔒 Encryption (at rest & in transit)
- 🔒 AI Guardrails

## 💡 Tips

### Performance
- Use Redis caching for frequently accessed data
- Enable database query optimization
- Use CDN for static assets in production

### Security
- Rotate secrets regularly
- Enable MFA for admin accounts
- Review audit logs weekly
- Keep dependencies updated

### Development
- Use hot reload for faster development
- Write tests for new features
- Follow code style guidelines
- Document API changes

## 🆘 Getting Help

### Quick Links
- **GitHub Issues**: Report bugs
- **Documentation**: Check `/docs` directory
- **Email**: support@agentcore-msp.com

### Useful Resources
- FastAPI Docs: https://fastapi.tiangolo.com
- Next.js Docs: https://nextjs.org/docs
- PostgreSQL Docs: https://www.postgresql.org/docs
- Docker Docs: https://docs.docker.com

## ✅ Verification Checklist

After setup, verify:
- [ ] Frontend loads at http://localhost:3000
- [ ] Backend responds at http://localhost:8000/api/v1/health
- [ ] Can login with demo credentials
- [ ] Grafana shows metrics
- [ ] Database contains demo data
- [ ] All containers are running (`docker-compose ps`)

## 🎉 You're All Set!

Everything you need is now running locally. Start exploring, customizing, and building!

**Need more details?** Check `GETTING_STARTED.md` or `FINAL_SUMMARY.md`

---

**Version**: 1.0.0  
**Last Updated**: 2025-10-26
