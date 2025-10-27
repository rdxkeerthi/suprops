# AgentCore MSP - Deployment Guide

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ & Python 3.11+
- AWS CLI configured
- Terraform 1.5+
- kubectl & helm

## 🏠 Local Development Setup

### 1. Clone and Setup

```bash
cd /home/sec/mini_project/superops
git clone <repo-url> agentcore-msp
cd agentcore-msp

# Create environment file
cp .env.example .env.local
```

### 2. Configure Environment

Edit `.env.local`:
```bash
# Database
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=agentcore_dev
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# OpenAI (for AI agents)
OPENAI_API_KEY=sk-your-key-here

# JWT
JWT_SECRET_KEY=generate_with_openssl_rand_hex_32
JWT_ALGORITHM=RS256

# AWS (for local S3 using MinIO)
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
AWS_ENDPOINT_URL=http://localhost:9000
```

### 3. Start Services

```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
```

### 4. Initialize Database

```bash
# Run migrations
docker-compose exec backend alembic upgrade head

# Seed demo data
docker-compose exec backend python scripts/seed_demo_data.py
```

### 5. Access Applications

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Grafana**: http://localhost:3001 (admin/admin)
- **MinIO Console**: http://localhost:9001 (minioadmin/minioadmin)

### 6. Demo Login

```
Email: demo@agentcore.com
Password: Demo123!@#
```

## ☁️ AWS Production Deployment

### Architecture Overview

```
Route53 → CloudFront → ALB → EKS → [Backend Pods]
                                  → [Frontend Pods]
                                  → [AI Engine Pods]
                         ↓
                    RDS, ElastiCache, MSK, S3
```

### Step 1: AWS Prerequisites

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure AWS credentials
aws configure
# Enter: Access Key, Secret Key, Region (us-east-1), Output (json)

# Verify
aws sts get-caller-identity
```

### Step 2: Provision Infrastructure with Terraform

```bash
cd infra/terraform

# Initialize Terraform
terraform init

# Create workspace
terraform workspace new production

# Review plan
terraform plan -var-file=environments/production.tfvars

# Apply (creates VPC, EKS, RDS, etc.)
terraform apply -var-file=environments/production.tfvars

# Save outputs
terraform output -json > outputs.json
```

**Resources Created**:
- VPC with public/private subnets (3 AZs)
- EKS cluster with managed node groups
- RDS PostgreSQL (Multi-AZ)
- ElastiCache Redis cluster
- MSK Kafka cluster
- S3 buckets (encrypted)
- Secrets Manager secrets
- CloudWatch log groups
- IAM roles and policies

### Step 3: Configure kubectl

```bash
# Update kubeconfig
aws eks update-kubeconfig --region us-east-1 --name agentcore-msp-production

# Verify connection
kubectl get nodes
kubectl get namespaces
```

### Step 4: Install Kubernetes Add-ons

```bash
cd infra/helm

# Install NGINX Ingress Controller
helm install ingress-nginx ingress-nginx/ingress-nginx \
  --namespace ingress-nginx --create-namespace \
  -f values/ingress-nginx.yaml

# Install Cert-Manager (for TLS)
helm install cert-manager jetstack/cert-manager \
  --namespace cert-manager --create-namespace \
  --set installCRDs=true

# Install Prometheus + Grafana
helm install monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace \
  -f values/monitoring.yaml

# Install ArgoCD (GitOps)
helm install argocd argo/argo-cd \
  --namespace argocd --create-namespace \
  -f values/argocd.yaml
```

### Step 5: Deploy Application

#### Option A: Using Helm

```bash
cd infra/helm/agentcore-msp

# Create namespace
kubectl create namespace agentcore-production

# Create secrets
kubectl create secret generic agentcore-secrets \
  --from-literal=postgres-password=$(aws secretsmanager get-secret-value --secret-id agentcore/postgres --query SecretString --output text) \
  --from-literal=jwt-secret=$(aws secretsmanager get-secret-value --secret-id agentcore/jwt --query SecretString --output text) \
  --from-literal=openai-api-key=$(aws secretsmanager get-secret-value --secret-id agentcore/openai --query SecretString --output text) \
  --namespace agentcore-production

# Install application
helm install agentcore . \
  --namespace agentcore-production \
  -f values/production.yaml \
  --set image.tag=$(git rev-parse --short HEAD)

# Check status
kubectl get pods -n agentcore-production
kubectl get ingress -n agentcore-production
```

#### Option B: Using ArgoCD (GitOps)

```bash
# Get ArgoCD admin password
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d

# Port-forward ArgoCD UI
kubectl port-forward svc/argocd-server -n argocd 8080:443

# Login to ArgoCD UI: https://localhost:8080
# Username: admin, Password: <from above>

# Create application via UI or CLI
argocd app create agentcore-msp \
  --repo https://github.com/your-org/agentcore-msp.git \
  --path infra/helm/agentcore-msp \
  --dest-server https://kubernetes.default.svc \
  --dest-namespace agentcore-production \
  --values values/production.yaml \
  --sync-policy automated \
  --auto-prune \
  --self-heal
```

### Step 6: Configure DNS

```bash
# Get LoadBalancer hostname
LOAD_BALANCER=$(kubectl get ingress -n agentcore-production agentcore-ingress -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')

echo "LoadBalancer: $LOAD_BALANCER"

# Create Route53 record (via AWS Console or CLI)
aws route53 change-resource-record-sets \
  --hosted-zone-id Z1234567890ABC \
  --change-batch '{
    "Changes": [{
      "Action": "CREATE",
      "ResourceRecordSet": {
        "Name": "app.agentcore-msp.com",
        "Type": "CNAME",
        "TTL": 300,
        "ResourceRecords": [{"Value": "'$LOAD_BALANCER'"}]
      }
    }]
  }'
```

### Step 7: Enable HTTPS

```bash
# Create ClusterIssuer for Let's Encrypt
kubectl apply -f - <<EOF
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: admin@agentcore-msp.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
    - http01:
        ingress:
          class: nginx
EOF

# Update Ingress to use TLS
kubectl patch ingress agentcore-ingress -n agentcore-production --type=json -p='[
  {"op": "add", "path": "/spec/tls", "value": [
    {"hosts": ["app.agentcore-msp.com"], "secretName": "agentcore-tls"}
  ]},
  {"op": "add", "path": "/metadata/annotations/cert-manager.io~1cluster-issuer", "value": "letsencrypt-prod"}
]'
```

### Step 8: Verify Deployment

```bash
# Check pod health
kubectl get pods -n agentcore-production

# Check logs
kubectl logs -n agentcore-production deployment/backend -f

# Test API
curl https://app.agentcore-msp.com/api/v1/health

# Run smoke tests
kubectl run smoke-test --image=curlimages/curl --rm -it --restart=Never -- \
  curl -f https://app.agentcore-msp.com/api/v1/health || echo "FAILED"
```

## 🔄 CI/CD Pipeline

### GitHub Actions Workflow

Located at `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run tests
        run: |
          docker-compose -f docker-compose.test.yml up --abort-on-container-exit
      - name: Security scan
        run: |
          docker run --rm -v $(pwd):/src aquasec/trivy fs /src

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Configure AWS
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Login to ECR
        run: |
          aws ecr get-login-password | docker login --username AWS --password-stdin ${{ secrets.ECR_REGISTRY }}
      
      - name: Build and push images
        run: |
          docker build -t ${{ secrets.ECR_REGISTRY }}/backend:${{ github.sha }} ./backend
          docker push ${{ secrets.ECR_REGISTRY }}/backend:${{ github.sha }}
          
          docker build -t ${{ secrets.ECR_REGISTRY }}/frontend:${{ github.sha }} ./frontend
          docker push ${{ secrets.ECR_REGISTRY }}/frontend:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Update EKS deployment
        run: |
          kubectl set image deployment/backend backend=${{ secrets.ECR_REGISTRY }}/backend:${{ github.sha }} -n agentcore-production
          kubectl rollout status deployment/backend -n agentcore-production
```

## 📊 Monitoring Setup

### Access Grafana

```bash
# Port-forward Grafana
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80

# Open http://localhost:3000
# Username: admin
# Password: (from secret)
kubectl get secret -n monitoring monitoring-grafana -o jsonpath="{.data.admin-password}" | base64 -d
```

### Import Dashboards

1. Navigate to Dashboards → Import
2. Import dashboard IDs:
   - **Kubernetes Cluster**: 7249
   - **Node Exporter**: 1860
   - **PostgreSQL**: 9628
   - **Redis**: 11835

### Configure Alerts

```bash
# Create PagerDuty integration
kubectl apply -f - <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: pagerduty-config
  namespace: monitoring
stringData:
  pagerduty.yaml: |
    service_key: YOUR_PAGERDUTY_SERVICE_KEY
EOF

# Apply alerting rules
kubectl apply -f infra/monitoring/alert-rules.yaml
```

## 🔐 Security Hardening

### Enable Pod Security Standards

```bash
kubectl label namespace agentcore-production pod-security.kubernetes.io/enforce=restricted
```

### Enable Network Policies

```bash
kubectl apply -f infra/kubernetes/network-policies/
```

### Rotate Secrets

```bash
# Rotate database password
NEW_PASSWORD=$(openssl rand -base64 32)
aws secretsmanager update-secret --secret-id agentcore/postgres --secret-string "$NEW_PASSWORD"

# Update RDS password
aws rds modify-db-instance --db-instance-identifier agentcore-msp-prod --master-user-password "$NEW_PASSWORD"

# Restart pods to pick up new secret
kubectl rollout restart deployment/backend -n agentcore-production
```

## 🧪 Testing

### Run Integration Tests

```bash
# Local
docker-compose -f docker-compose.test.yml up --abort-on-container-exit

# Production (staging namespace)
kubectl run integration-tests --image=$ECR_REGISTRY/tests:latest \
  --namespace=agentcore-staging \
  --env="API_URL=https://staging.agentcore-msp.com" \
  --restart=Never
```

### Load Testing

```bash
# Install k6
brew install k6  # macOS
# or
sudo apt install k6  # Ubuntu

# Run load test
k6 run tests/load/api-load-test.js
```

## 📈 Scaling

### Horizontal Pod Autoscaler

```bash
# Enable metrics server (if not already)
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# Create HPA
kubectl autoscale deployment backend \
  --cpu-percent=70 \
  --min=3 \
  --max=20 \
  --namespace=agentcore-production
```

### Cluster Autoscaler

Already configured in Terraform. Verify:

```bash
kubectl get deployment cluster-autoscaler -n kube-system
```

## 🔄 Rollback

### Helm Rollback

```bash
# List releases
helm list -n agentcore-production

# Rollback to previous version
helm rollback agentcore -n agentcore-production

# Rollback to specific revision
helm rollback agentcore 5 -n agentcore-production
```

### Kubectl Rollback

```bash
# View rollout history
kubectl rollout history deployment/backend -n agentcore-production

# Rollback to previous version
kubectl rollout undo deployment/backend -n agentcore-production

# Rollback to specific revision
kubectl rollout undo deployment/backend --to-revision=3 -n agentcore-production
```

## 🧹 Cleanup

### Delete Application

```bash
# Helm
helm uninstall agentcore -n agentcore-production

# Kubernetes resources
kubectl delete namespace agentcore-production
```

### Destroy Infrastructure

```bash
cd infra/terraform

# Destroy all AWS resources
terraform destroy -var-file=environments/production.tfvars

# Confirm with 'yes'
```

## 📞 Support

- **Documentation**: https://docs.agentcore-msp.com
- **Issues**: https://github.com/your-org/agentcore-msp/issues
- **Email**: support@agentcore-msp.com
- **Slack**: #agentcore-support

---

**Document Version**: 1.0  
**Last Updated**: 2025-10-26
