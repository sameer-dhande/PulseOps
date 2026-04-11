# PulseOps - AI-Powered Distributed API Observability & Anomaly Detection Platform

An enterprise-ready, distributed system for collecting, analyzing, and monitoring API logs, metrics, and traces across microservices deployed in cloud, on-prem, and multi-cloud environments.

[![PulseOps Demo](https://img.youtube.com/vi/4IWgjSIT8co/maxresdefault.jpg)](https://youtu.be/4IWgjSIT8co)

## 🏗️ System Architecture

![PulseOps Architecture](images/PulseOps-Architecture.png)

---

## 📋 Project Phases

**Part 1**:Core microservices built and integrated
- ✅ System design & architecture
- ✅ Java Spring Boot authentication service
- ✅ Node.js Express API Gateway
- ✅ Go high-performance processor service
- ✅ End-to-end integration & testing

**Part 2**: Observability infrastructure
- ✅ OpenTelemetry distributed tracing (Java, Node.js, Go)
- ✅ Prometheus metrics collection
- ✅ Grafana dashboards & visualization
- ✅ Jaeger trace UI
- ✅ Alert rules & monitoring

---

## 🎯 What This Project Does

PulseOps solves the observability challenge in distributed systems by:

1. **Centralizing Data**: Collects logs, metrics, and traces from all microservices
2. **Detecting Anomalies**: Uses ML to identify unusual API behavior patterns
3. **Predicting Failures**: ML models predict potential service failures before they happen
4. **Real-Time Dashboards**: Visualizes system health and anomalies in real-time
5. **Intelligent Alerting**: Smart alerts via Email, Slack, Telegram

---

## � Screenshots & UI

### Login Interface
![Login Page](images/login-page.png)

### Dashboard & Analytics
![Dashboard](images/dashboard.png)

### Analytics Views
![Analytics 1](images/analytics-1.png)
![Analytics 2](images/analytics-2.png)

### Services Monitoring
![Services 1](images/services-1.png)
![Services 2](images/services-2.png)

### User Profile
![Profile 1](images/profile-1.png)
![Profile 2](images/profile-2.png)

### Settings & Configuration
![Settings 1](images/settings-1.png)
![Settings 2](images/settings-2.png)
![Settings 3](images/settings-3.png)

---

## �🚀 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Clone and enter project
cd /media/sameer/New\ Volume/amzn-resume-projects/PulseOps

# Build all microservices
docker-compose -f infrastructure/docker/docker-compose.yml build

# Start all services (includes Phase 2 observability stack)
docker-compose -f infrastructure/docker/docker-compose.yml up

# Verify health in another terminal
curl http://localhost:3000/health
curl http://localhost:8080/api/auth/health
curl http://localhost:8081/api/health
```

**⏱️ Time to startup**: ~30 seconds

### Option 2: Local Development

**Terminal 1 - Java Service** (Port 8080)
```bash
cd backend/java-core-service
mvn spring-boot:run
```

**Terminal 2 - Node.js Gateway** (Port 3000)
```bash
cd backend/nodejs-gateway
npm install
npm run dev
```

**Terminal 3 - Go Service** (Port 8081)
```bash
cd backend/go-processor
go mod download
go run ./cmd
```
---

## 🔄 Complete Request Flow

```bash
# 1. Login (get JWT token)
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@pulseops.com","password":"demo123"}' | jq -r '.accessToken')

# 2. Process request (requires auth)
curl -X POST http://localhost:3000/process \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"payload":"test data"}'

# 3. Ingest logs (requires auth)
curl -X POST http://localhost:3000/logs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"serviceName":"myapp","endpoint":"/api","method":"POST","statusCode":200,"latency":100}'

# 4. Search logs (requires auth)
curl -X GET 'http://localhost:3000/logs/search?query=myapp&limit=50' \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🏗️ Architecture Overview


### Request Flow

```
Client
  ↓ (1) POST /auth/login
  ↓ (2) JWT token returned
  ├─→ (3) POST /process (Bearer token)
  ├─→ (4) POST /logs (Bearer token)
  └─→ (5) GET /logs/search?query=...

Gateway (Port 3000)
  ├─→ Validates JWT
  ├─→ Routes requests
  └─→ Logs all requests

Java Core (Port 8080)
  ├─→ Authenticates users
  ├─→ Validates tokens
  ├─→ Stores logs
  └─→ Queries logs

Go Processor (Port 8081)
  ├─→ Simulates API processing
  ├─→ Realistic latency (50-300ms)
  ├─→ Simulated failures (~10%)
  └─→ Returns structured responses
```

---

## � Observability Stack (Phase 2)

### Observability Services

| Service | Tech | Port | Purpose |
|---------|------|------|---------|
| **Jaeger** | OpenTelemetry | 16686 | Trace visualization & analysis |
| **Prometheus** | Metrics | 9090 | Metrics collection & queries |
| **Grafana** | Dashboards | 3001 | Real-time visualization |
| **OTel Collector** | gRPC/HTTP | 4317 | Trace & metric aggregation |

### What You Get

- ✅ **Distributed Tracing**: End-to-end request tracing across all services
- ✅ **Metrics Collection**: 50+ metrics including latency, errors, throughput
- ✅ **Pre-built Dashboards**: System overview, services, and detailed metrics
- ✅ **Alert Rules**: 8 configured alerts for anomalies and failures
- ✅ **OpenTelemetry Integration**: Standards-based across Java, Node.js, and Go

### Quick Access

```bash
# After running 'docker-compose up':
curl http://localhost:3000/auth/login          # API Gateway
curl http://localhost:8080/api/auth/health     # Java Core
curl http://localhost:8081/api/health          # Go Processor

# Observability dashboards
open http://localhost:16686  # Jaeger traces
open http://localhost:9090   # Prometheus metrics
open http://localhost:3001   # Grafana (admin/admin)
```

See [OBSERVABILITY_QUICK_REFERENCE.md](docs/OBSERVABILITY_QUICK_REFERENCE.md) for detailed guide.

---

## 📦 Project Structure

```
PulseOps/
├── backend/
│   ├── java-core-service/        (Spring Boot - Auth & Logs)
│   │   └── src/main/java/com/pulseops/config/
│   │       └── ObservabilityConfig.java  (OpenTelemetry)
│   ├── nodejs-gateway/           (Express - API Gateway)
│   │   └── src/observability/    (OpenTelemetry + Prometheus)
│   └── go-processor/             (Go/Gin - Processing)
│       └── internal/observability/(OpenTelemetry + Prometheus)
├── infrastructure/
│   ├── otel/
│   │   └── otel-collector-config.yml
│   ├── prometheus/
│   │   ├── prometheus.yml
│   │   └── rules/alerts.yml
│   ├── grafana/
│   │   ├── provisioning/
│   │   │   ├── datasources/
│   │   │   └── dashboards/json/
│   │   └── provisioning/dashboards/
│   └── docker/
│       └── docker-compose.yml
├── docs/
│   ├── PHASE_1_ARCHITECTURE.md
│   ├── PHASE_1_INTEGRATION_TESTING.md
│   ├── PHASE_2_OBSERVABILITY.md         (400+ line guide)
│   ├── PROMETHEUS_QUERIES.md            (50+ queries)
│   ├── OBSERVABILITY_QUICK_REFERENCE.md (Quick guide)
│   └── PulseOps_Phase1_Postman_Collection.json
├── PHASE_1_COMPLETION_SUMMARY.md
├── PHASE_2_COMPLETION_SUMMARY.md
└── README.md
```

---

## ✨ Key Features

### Authentication & Security
- ✅ JWT token based authentication
- ✅ Bearer token validation
- ✅ CORS support
- ✅ Rate limiting (100 req/15min)
- ✅ Security headers (Helmet)

### Observability
- ✅ **OpenTelemetry Tracing**: Distributed tracing across all services (Java, Node.js, Go)
- ✅ **Prometheus Metrics**: 50+ metrics covering latency, errors, throughput
- ✅ **Grafana Dashboards**: Pre-built system and service dashboards
- ✅ **Jaeger UI**: Trace visualization and analysis
- ✅ **Structured Logging**: JSON logs with correlation IDs
- ✅ **Alert Rules**: 8 configured alerts for anomalies
- ✅ **Health Checks**: Continuous service health monitoring
- ✅ **Correlation IDs**: Request tracking across service boundaries

### API Processing
- ✅ RESTful endpoints
- ✅ Configurable latency simulation (50-300ms)
- ✅ Configurable failure simulation (~10%)
- ✅ Concurrent request handling (1000+ req/sec)
- ✅ Error tracking & logging

### Deployment Ready
- ✅ Docker containerization
- ✅ Multi-stage builds
- ✅ Health checks for orchestration
- ✅ Graceful shutdown
- ✅ Environment configuration

---

## 🧪 Testing

### Health Checks

```bash
# Gateway health
curl http://localhost:3000/health

# Java Core health
curl http://localhost:8080/api/auth/health

# Go Processor health
curl http://localhost:8081/api/health
```

### Full Integration Test

```bash
# Run test script
bash test-integration.sh
```

## 🔐 Demo Credentials

| Field | Value |
|-------|-------|
| Email | demo@pulseops.com |
| Password | demo123 |
| Auto-created on startup | ✅ Yes |

---

## 🎓 Technology Stack

### Backend Services
- **Spring Boot 3.3**: Enterprise Java framework with OpenTelemetry
- **Express.js**: Lightweight Node.js with OTel instrumentation
- **Go 1.21**: Compiled, efficient systems language with OTel SDK

### Observability Stack
- **OpenTelemetry**: Distributed tracing standard
- **Prometheus**: Time-series metrics database
- **Grafana**: Visualization and dashboards
- **Jaeger**: Trace visualization and analysis

### Infrastructure
- **Docker**: Containerization
- **Docker Compose**: Multi-container orchestration
- Kubernetes ready (manifests in Phase 3)

### APIs & Protocols
- **REST**: Standard HTTP/HTTPS
- **JWT**: Stateless authentication
- **JSON**: Data serialization

### Observability (Ready to integrate)
- **Prometheus**: Metrics collection
- **Elasticsearch**: Log indexing
- **Kafka**: Event streaming
- **Grafana**: Visualization
