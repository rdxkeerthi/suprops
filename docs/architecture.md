# AgentCore MSP - Enterprise Architecture Documentation

## 🏗️ System Architecture Overview

AgentCore MSP is a production-grade, multi-tenant SaaS platform designed for Managed Service Providers (MSPs) to gain unified intelligence across profitability, compliance, IT spend, and growth metrics.

### Architecture Principles
- **Multi-tenant isolation**: Strict data segregation using `org_id` and `client_id`
- **Zero Trust Security**: End-to-end encryption, OAuth2/OIDC, RBAC
- **Microservices Design**: Loosely coupled, independently deployable services
- **Event-Driven**: Kafka-based messaging for real-time data processing
- **Cloud-Native**: Kubernetes-ready, horizontally scalable

## 🎯 System Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                        │
│  Next.js + Tailwind + shadcn/ui + Conversational UI         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway Layer                         │
│  Kong/AWS API Gateway + WAF + Rate Limiting + JWT Auth      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   Application Layer                          │
│  FastAPI Microservices + WebSocket + GraphQL                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    AI/Agent Layer                            │
│  LangChain Agents + RAG + Vector DB + LLM Orchestration     │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                │
│  PostgreSQL + Redis + Kafka + S3 + Vector DB                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Integration Layer                         │
│  PSA/RMM/CRM Connectors + ETL Pipelines + Webhooks         │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **UI Library**: shadcn/ui + Tailwind CSS
- **State Management**: Zustand + React Query
- **Charts**: Recharts + D3.js
- **Real-time**: Socket.io Client
- **Auth**: NextAuth.js with OAuth2

### Backend
- **API Framework**: FastAPI (Python 3.11+)
- **ORM**: SQLAlchemy 2.0
- **Database**: PostgreSQL 15 (with pgvector extension)
- **Cache**: Redis 7.x
- **Message Queue**: Apache Kafka / AWS MSK
- **Task Queue**: Celery + Redis

### AI/ML Layer
- **LLM Framework**: LangChain + LangGraph
- **Vector Database**: Milvus / pgvector
- **Embeddings**: OpenAI Ada-002 / Sentence Transformers
- **Agent Framework**: AutoGen / CrewAI
- **ML Pipeline**: Apache Airflow / Prefect

### Infrastructure
- **Container**: Docker + Docker Compose
- **Orchestration**: Kubernetes (EKS)
- **IaC**: Terraform + Helm Charts
- **CI/CD**: GitHub Actions + ArgoCD
- **Monitoring**: Prometheus + Grafana + CloudWatch
- **Logging**: Fluentd + OpenSearch / ELK
- **Secrets**: AWS Secrets Manager / HashiCorp Vault

### AWS Services
- **Compute**: EKS, Lambda, Fargate
- **Database**: RDS (PostgreSQL), ElastiCache (Redis)
- **Storage**: S3, EFS
- **Messaging**: MSK (Kafka), SQS, SNS
- **Security**: Cognito, WAF, GuardDuty, KMS, Secrets Manager
- **Monitoring**: CloudWatch, X-Ray
- **CDN**: CloudFront
- **DNS**: Route53

## 🏛️ Microservices Architecture

### Core Services

#### 1. **Auth Service** (`/backend/services/auth`)
- User authentication (OAuth2, JWT)
- Role-based access control (RBAC)
- Multi-tenant authorization
- Session management
- API: `/api/v1/auth/*`

#### 2. **Client Management Service** (`/backend/services/client-mgmt`)
- Client CRUD operations
- Contract management
- Health score tracking
- API: `/api/v1/clients/*`

#### 3. **Profitability Service** (`/backend/services/profitability`)
- Real-time margin calculations
- Revenue vs cost analysis
- Churn risk scoring
- API: `/api/v1/profitability/*`

#### 4. **Compliance Service** (`/backend/services/compliance`)
- SLA tracking and monitoring
- Breach detection and alerting
- Compliance reporting
- API: `/api/v1/compliance/*`

#### 5. **Budget Optimization Service** (`/backend/services/budget`)
- IT spend analysis
- SaaS license optimization
- Cloud cost recommendations
- API: `/api/v1/budget/*`

#### 6. **Sales Intelligence Service** (`/backend/services/sales`)
- Opportunity detection
- Upsell/cross-sell recommendations
- Campaign ROI tracking
- API: `/api/v1/sales/*`

#### 7. **AI Agent Service** (`/backend/services/ai-agents`)
- Agent orchestration
- LLM integration
- RAG pipeline
- Vector search
- API: `/api/v1/agents/*`

#### 8. **Integration Service** (`/backend/services/integrations`)
- PSA/RMM/CRM connectors
- Webhook management
- Data ingestion pipelines
- API: `/api/v1/integrations/*`

#### 9. **Analytics Service** (`/backend/services/analytics`)
- Real-time metrics aggregation
- Dashboard data preparation
- Report generation
- API: `/api/v1/analytics/*`

#### 10. **Notification Service** (`/backend/services/notifications`)
- Email/SMS/Slack alerts
- In-app notifications
- Webhook delivery
- API: `/api/v1/notifications/*`

## 🤖 AI Agent Architecture

### Agent Types

#### 1. **Profitability Agent**
- **Purpose**: Analyze client profitability and margins
- **Inputs**: Revenue, costs, service data
- **Outputs**: Margin analysis, unprofitable client alerts
- **Tools**: SQL queries, financial calculators

#### 2. **Compliance Agent**
- **Purpose**: Monitor SLA compliance and violations
- **Inputs**: SLA definitions, uptime data, tickets
- **Outputs**: Breach alerts, compliance reports
- **Tools**: Monitoring APIs, ticket system queries

#### 3. **Budget Optimization Agent**
- **Purpose**: Identify cost-saving opportunities
- **Inputs**: Spend data, SaaS licenses, cloud usage
- **Outputs**: Optimization recommendations
- **Tools**: Cloud cost APIs, license auditing

#### 4. **Sales Intelligence Agent**
- **Purpose**: Detect upsell/cross-sell opportunities
- **Inputs**: Client usage, satisfaction, contracts
- **Outputs**: Opportunity recommendations
- **Tools**: CRM queries, usage analytics

#### 5. **Churn Prediction Agent**
- **Purpose**: Predict and prevent client churn
- **Inputs**: Satisfaction scores, ticket volume, engagement
- **Outputs**: Churn risk scores, retention strategies
- **Tools**: ML models, sentiment analysis

### Agent Orchestration Flow

```
User Query → Decision Mesh → Agent Selection → Tool Execution → Response Synthesis
                ↓                                       ↓
          Context Retrieval (RAG)              Guardrails & Validation
                ↓                                       ↓
          Vector Search                         Audit Logging
```

### RAG (Retrieval-Augmented Generation) Pipeline

1. **Document Ingestion**
   - Parse client data, contracts, SLAs, tickets
   - Chunk documents (512 tokens)
   - Generate embeddings (OpenAI Ada-002)
   - Store in vector DB (Milvus/pgvector)

2. **Query Processing**
   - User query → embedding
   - Semantic search in vector DB
   - Retrieve top-k relevant chunks (k=5)
   - Rerank using cross-encoder

3. **Response Generation**
   - Construct prompt with retrieved context
   - LLM generates response
   - Apply guardrails (toxicity, bias, PII)
   - Return structured response

## 🔒 Security Architecture

### Authentication & Authorization

#### OAuth2/OIDC Flow
```
User → Frontend → Auth Service → AWS Cognito/Auth0
                      ↓
                  JWT Token (RS256)
                      ↓
              API Gateway (Validate JWT)
                      ↓
              Backend Services (RBAC Check)
```

#### Role-Based Access Control (RBAC)

**Roles**:
- `super_admin`: Full system access
- `msp_admin`: MSP organization admin
- `msp_manager`: Read/write for assigned clients
- `msp_analyst`: Read-only access
- `client_user`: Limited client portal access

**Permissions**:
- `clients:read`, `clients:write`, `clients:delete`
- `analytics:read`, `analytics:export`
- `agents:execute`, `agents:configure`
- `integrations:manage`

### Data Encryption

#### At Rest
- **Database**: AES-256-GCM encryption (AWS RDS encryption)
- **S3**: Server-side encryption (SSE-KMS)
- **Secrets**: AWS Secrets Manager with automatic rotation
- **PII Fields**: Application-level encryption (Fernet)

#### In Transit
- **TLS 1.3**: All API communication
- **Certificate Pinning**: Mobile/desktop clients
- **VPN**: Internal service communication (optional)

### Multi-Tenant Isolation

#### Database Strategy
```sql
-- Row-Level Security (RLS)
CREATE POLICY tenant_isolation ON clients
  USING (org_id = current_setting('app.current_org_id')::INTEGER);

-- All queries automatically filtered by org_id
```

#### Application-Level Isolation
- JWT contains `org_id` claim
- Middleware injects `org_id` into all queries
- Separate Redis namespaces per tenant
- S3 bucket prefixes: `s3://bucket/{org_id}/...`

### AI Agent Guardrails

#### Input Validation
- SQL injection prevention (parameterized queries)
- Prompt injection detection
- Input sanitization (XSS, command injection)

#### Output Validation
- PII redaction (regex + NER models)
- Toxicity filtering (Perspective API)
- Hallucination detection (fact-checking)

#### Tool Access Control
- Agents restricted to read-only tools by default
- Write operations require explicit approval
- Audit logging for all agent actions

### Compliance & Audit

#### Logging
- **Auth Events**: Login, logout, permission changes
- **Data Access**: All read/write operations with `org_id`
- **Agent Actions**: Tool calls, decisions, outputs
- **API Calls**: Request/response, latency, errors

#### Audit Trail
```json
{
  "timestamp": "2025-10-26T17:33:15Z",
  "user_id": "user_123",
  "org_id": "org_456",
  "action": "client.update",
  "resource_id": "client_789",
  "changes": {"health_score": {"old": 75, "new": 82}},
  "ip_address": "203.0.113.42",
  "user_agent": "Mozilla/5.0..."
}
```

## 📊 Data Model

### Core Entities

#### Organizations (Multi-Tenant Root)
```sql
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100) UNIQUE,
  plan_tier VARCHAR(50), -- starter, professional, enterprise
  settings JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255), -- bcrypt
  name VARCHAR(255),
  role VARCHAR(50), -- RBAC role
  permissions JSONB, -- granular permissions
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Clients
```sql
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  name VARCHAR(255) NOT NULL,
  industry VARCHAR(100),
  contract_value DECIMAL(12,2),
  contract_start_date DATE,
  contract_end_date DATE,
  status VARCHAR(50), -- active, churned, at_risk
  health_score INTEGER CHECK (health_score BETWEEN 0 AND 100),
  churn_probability DECIMAL(5,4),
  monthly_revenue DECIMAL(12,2),
  monthly_cost DECIMAL(12,2),
  margin_percentage DECIMAL(5,2),
  satisfaction_score DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_clients_org_id ON clients(org_id);
CREATE INDEX idx_clients_status ON clients(org_id, status);
```

#### Services
```sql
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  client_id UUID REFERENCES clients(id),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100), -- managed_services, cloud, security
  monthly_cost DECIMAL(10,2),
  monthly_revenue DECIMAL(10,2),
  margin DECIMAL(5,4),
  sla_uptime_target DECIMAL(5,2),
  actual_uptime DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### SLA Violations
```sql
CREATE TABLE sla_violations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  client_id UUID REFERENCES clients(id),
  service_id UUID REFERENCES services(id),
  violation_type VARCHAR(100), -- uptime, response_time, resolution_time
  severity VARCHAR(50), -- critical, high, medium, low
  detected_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  impact_score INTEGER,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Agent Insights
```sql
CREATE TABLE agent_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  agent_name VARCHAR(100),
  insight_type VARCHAR(100), -- profitability, compliance, budget, sales
  title VARCHAR(255),
  description TEXT,
  priority VARCHAR(50), -- critical, high, medium, low
  confidence DECIMAL(3,2), -- 0.00 to 1.00
  impact_score INTEGER, -- 0 to 100
  recommended_actions JSONB,
  status VARCHAR(50), -- active, dismissed, actioned
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Vector Embeddings (for RAG)
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE document_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id),
  document_type VARCHAR(100), -- contract, sla, ticket, report
  document_id UUID,
  chunk_text TEXT,
  embedding VECTOR(1536), -- OpenAI Ada-002 dimensions
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_embeddings_vector ON document_embeddings 
  USING ivfflat (embedding vector_cosine_ops);
```

## 🚀 Deployment Architecture

### Local Development (Docker Compose)

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg15
    ports: ["5432:5432"]
  
  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
  
  kafka:
    image: confluentinc/cp-kafka:7.5.0
    ports: ["9092:9092"]
  
  milvus:
    image: milvusdb/milvus:latest
    ports: ["19530:19530"]
  
  backend:
    build: ./backend
    ports: ["8000:8000"]
    depends_on: [postgres, redis, kafka]
  
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
  
  ai-engine:
    build: ./ai_engine
    ports: ["8001:8001"]
```

### AWS Production Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Route53 (DNS)                        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              CloudFront (CDN) + WAF + Shield                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│         ALB (Application Load Balancer) + ACM (TLS)          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    EKS Cluster (Kubernetes)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Frontend   │  │   Backend    │  │  AI Engine   │      │
│  │   Pods       │  │   Pods       │  │   Pods       │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      Data Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ RDS Postgres │  │ ElastiCache  │  │   MSK Kafka  │      │
│  │  (Multi-AZ)  │  │   (Redis)    │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │  S3 Buckets  │  │   Milvus     │                        │
│  │  (Encrypted) │  │  (Vector DB) │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    Security & Monitoring                     │
│  Cognito | Secrets Manager | KMS | GuardDuty | CloudWatch   │
└─────────────────────────────────────────────────────────────┘
```

### Infrastructure as Code (Terraform)

Key resources:
- **VPC**: 3 AZs, public/private subnets, NAT gateways
- **EKS**: Managed node groups, auto-scaling
- **RDS**: PostgreSQL 15, Multi-AZ, automated backups
- **ElastiCache**: Redis cluster mode
- **MSK**: Kafka cluster (3 brokers)
- **S3**: Versioned buckets with lifecycle policies
- **Cognito**: User pools with MFA
- **Secrets Manager**: Automatic secret rotation
- **CloudWatch**: Logs, metrics, alarms
- **WAF**: Rate limiting, geo-blocking, SQL injection rules

## 📈 Scalability & Performance

### Horizontal Scaling
- **Frontend**: CloudFront CDN + S3 static hosting
- **Backend**: EKS auto-scaling (HPA) based on CPU/memory
- **Database**: RDS read replicas for analytics queries
- **Cache**: Redis cluster with sharding
- **Message Queue**: Kafka partitioning by `org_id`

### Performance Optimization
- **API Response Time**: < 200ms (p95)
- **Database Queries**: Indexed on `org_id`, `client_id`
- **Caching Strategy**: Redis for hot data (TTL: 5 minutes)
- **CDN**: Static assets cached at edge locations
- **Connection Pooling**: PgBouncer for PostgreSQL

### Cost Optimization
- **Spot Instances**: For non-critical workloads
- **Reserved Instances**: For baseline capacity
- **S3 Lifecycle**: Move old data to Glacier
- **CloudWatch**: Log retention policies (30 days)

## 🔍 Monitoring & Observability

### Metrics (Prometheus + Grafana)
- **System**: CPU, memory, disk, network
- **Application**: Request rate, latency, error rate
- **Business**: Active users, API calls per tenant, revenue metrics

### Logging (Fluentd + OpenSearch)
- **Structured Logging**: JSON format with trace IDs
- **Log Levels**: DEBUG, INFO, WARNING, ERROR, CRITICAL
- **Retention**: 30 days in OpenSearch, 90 days in S3

### Tracing (AWS X-Ray)
- **Distributed Tracing**: Track requests across microservices
- **Performance Bottlenecks**: Identify slow database queries

### Alerting (CloudWatch + PagerDuty)
- **Critical**: Service down, database connection failures
- **High**: Error rate > 5%, latency > 1s
- **Medium**: Disk usage > 80%, memory > 85%

## 🔄 CI/CD Pipeline

### GitHub Actions Workflow

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    - Run unit tests (pytest, jest)
    - Run integration tests
    - Code coverage (>80%)
  
  security:
    - SAST (Bandit, ESLint)
    - Dependency scanning (Snyk, OWASP)
    - Container scanning (Trivy)
  
  build:
    - Build Docker images
    - Push to AWS ECR
    - Tag with commit SHA
  
  deploy:
    - Update Helm values
    - Deploy to EKS (ArgoCD)
    - Run smoke tests
    - Rollback on failure
```

## 📚 API Documentation

### RESTful API Standards
- **Versioning**: `/api/v1/...`
- **Authentication**: Bearer JWT tokens
- **Rate Limiting**: 1000 requests/hour per user
- **Pagination**: Cursor-based for large datasets
- **Error Handling**: RFC 7807 Problem Details

### Example Endpoints

```
GET    /api/v1/clients                    # List clients
POST   /api/v1/clients                    # Create client
GET    /api/v1/clients/{id}               # Get client details
PUT    /api/v1/clients/{id}               # Update client
DELETE /api/v1/clients/{id}               # Delete client

GET    /api/v1/profitability/dashboard    # Profitability metrics
GET    /api/v1/compliance/violations      # SLA violations
GET    /api/v1/budget/recommendations     # Cost optimization

POST   /api/v1/agents/query               # Ask AI agent
GET    /api/v1/agents/insights            # Get AI insights
POST   /api/v1/agents/execute-action      # Execute recommended action
```

## 🎓 Development Guidelines

### Code Standards
- **Python**: PEP 8, type hints, docstrings
- **TypeScript**: ESLint, Prettier, strict mode
- **Git**: Conventional commits, feature branches

### Testing Requirements
- **Unit Tests**: >80% coverage
- **Integration Tests**: Critical user flows
- **E2E Tests**: Playwright for frontend

### Security Best Practices
- **Never commit secrets**: Use environment variables
- **Input validation**: Pydantic models, Zod schemas
- **SQL injection**: Always use parameterized queries
- **XSS prevention**: Sanitize user inputs
- **CSRF protection**: SameSite cookies

---

**Document Version**: 1.0  
**Last Updated**: 2025-10-26  
**Maintained By**: AgentCore MSP Engineering Team
