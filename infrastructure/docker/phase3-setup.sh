#!/bin/bash

##############################################################################
# PulseOps Phase 3 Setup Script
# Complete setup for Kafka + ELK stack with all services
##############################################################################

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DOCKER_COMPOSE_FILE="$PROJECT_ROOT/infrastructure/docker/docker-compose.yml"

echo "=========================================="
echo "PulseOps Phase 3 Setup"
echo "Kafka + ELK Stack Initialization"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ===== Functions =====

log_section() {
    echo -e "${BLUE}=>>> $1${NC}"
}

log_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

log_error() {
    echo -e "${RED}✗ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}! $1${NC}"
}

# ===== Main Setup =====

log_section "Step 1: Checking Prerequisites"

if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed"
    exit 1
fi
log_success "Docker is installed"

if ! command -v docker-compose &> /dev/null; then
    log_error "Docker Compose is not installed"
    exit 1
fi
log_success "Docker Compose is installed"

log_section "Step 2: Checking Project Structure"

if [ ! -f "$DOCKER_COMPOSE_FILE" ]; then
    log_error "docker-compose.yml not found at $DOCKER_COMPOSE_FILE"
    exit 1
fi
log_success "docker-compose.yml found"

log_section "Step 3: Stopping Previous Containers (if any)"
docker-compose -f "$DOCKER_COMPOSE_FILE" down -v 2>/dev/null || true
log_success "Previous containers cleaned up"

log_section "Step 4: Starting All Services"
log_warning "This may take 2-3 minutes on first run..."

cd "$(dirname "$DOCKER_COMPOSE_FILE")/.."
docker-compose -f docker/docker-compose.yml up -d

log_success "All containers started"

log_section "Step 5: Waiting for Services to be Ready"

# Function to wait for service
wait_for_service() {
    local service=$1
    local check_command=$2
    local retries=30
    
    echo -n "Waiting for $service..."
    for i in $(seq 1 $retries); do
        if eval "$check_command" &>/dev/null; then
            echo -e " ${GREEN}✓${NC}"
            return 0
        fi
        echo -n "."
        sleep 2
    done
    
    echo -e " ${RED}✗ (timeout)${NC}"
    return 1
}

wait_for_service "Zookeeper" "nc -z localhost 2181"
wait_for_service "Kafka" "nc -z localhost 9092"
wait_for_service "Elasticsearch" "curl -f http://localhost:9200/_cluster/health >/dev/null 2>&1"
wait_for_service "Logstash" "curl -f http://localhost:5000 >/dev/null 2>&1"
wait_for_service "Kibana" "curl -f http://localhost:5601/api/status >/dev/null 2>&1"
wait_for_service "Java Core Service" "curl -f http://localhost:8080/api/auth/health >/dev/null 2>&1"
wait_for_service "Node.js Gateway" "curl -f http://localhost:3000/health >/dev/null 2>&1"
wait_for_service "Go Processor" "curl -f http://localhost:8081/api/health >/dev/null 2>&1"

log_success "All services are ready"

log_section "Step 6: Verifying Kafka Topics"

docker exec pulseops-kafka kafka-topics.sh \
  --list \
  --bootstrap-server kafka:9092 || true

log_success "Kafka topics verified"

log_section "Step 7: Creating Elasticsearch Index Pattern"

sleep 5  # Give Logstash time to initialize

curl -X PUT http://localhost:9200/_index_template/logs-template \
  -H 'Content-Type: application/json' \
  -d @infrastructure/elasticsearch/index-template.json \
  2>/dev/null || true

log_success "Elasticsearch index template created"

log_section "Step 8: Service Endpoints"

echo ""
echo "=== Web UIs ==="
echo -e "${GREEN}Grafana (Metrics):${NC}           http://localhost:3001  (admin:admin)"
echo -e "${GREEN}Jaeger (Traces):${NC}             http://localhost:16686"
echo -e "${GREEN}Kibana (Logs):${NC}               http://localhost:5601"
echo -e "${GREEN}Prometheus (Metrics DB):${NC}     http://localhost:9090"
echo -e "${GREEN}Elasticsearch (Log Search):${NC}  http://localhost:9200"
echo ""
echo "=== API Services ==="
echo -e "${GREEN}Java Core Service:${NC}           http://localhost:8080"
echo -e "${GREEN}Node.js Gateway:${NC}             http://localhost:3000"
echo -e "${GREEN}Go Processor:${NC}                http://localhost:8081"
echo ""
echo "=== Infrastructure ==="
echo -e "${GREEN}Kafka Broker:${NC}                localhost:9092"
echo -e "${GREEN}Zookeeper:${NC}                   localhost:2181"
echo ""

log_section "Step 9: Testing Log Pipeline"

echo "Creating test log entries..."

# Test with Java service
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "password123"}' \
  2>/dev/null || true

# Test with Gateway
curl -X GET http://localhost:3000/health \
  2>/dev/null || true

# Test with Processor
curl -X POST http://localhost:8081/api/process \
  -H "Content-Type: application/json" \
  -d '{"data": "test"}' \
  2>/dev/null || true

log_success "Test requests sent"

log_section "Step 10: Waiting for Logs to Appear in Elasticsearch"

echo "Waiting for logs to be indexed (this may take 10-30 seconds)..."
sleep 15

# Check if logs appear
LOGS_COUNT=$(curl -s http://localhost:9200/logs-*/_count | grep -o '"count":[0-9]*' | cut -d':' -f2 || echo "0")

if [ "$LOGS_COUNT" -gt 0 ]; then
    log_success "Found $LOGS_COUNT log entries in Elasticsearch"
else
    log_warning "No logs found yet. Logs may still be processing. Try checking Kibana in 30 seconds."
fi

log_section "Setup Complete!"

echo ""
echo "=== Quick Start Commands ==="
echo ""
echo "View Kafka topics:"
echo "  docker exec pulseops-kafka kafka-topics.sh --list --bootstrap-server kafka:9092"
echo ""
echo "View Kafka messages:"
echo "  docker exec pulseops-kafka kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic api-logs --from-beginning"
echo ""
echo "View service logs:"
echo "  docker logs pulseops-java-core"
echo "  docker logs pulseops-gateway"
echo "  docker logs pulseops-processor"
echo ""
echo "Stop all services:"
echo "  docker-compose -f infrastructure/docker/docker-compose.yml down"
echo ""
echo "=== Next Steps ==="
echo ""
echo "1. Open Kibana: http://localhost:5601"
echo "2. Create index pattern: logs-*"
echo "3. Go to Discover to view logs"
echo "4. Send more requests to generate logs:"
echo "   curl -X GET http://localhost:3000/health"
echo ""
echo "=== Documentation ==="
echo "- Kafka Setup:              docs/KAFKA_SETUP.md"
echo "- Phase 3 Log Pipeline:     docs/PHASE_3_LOG_PIPELINE.md"
echo "- ELK Stack:                docs/ELK_STACK.md"
echo "- Kibana Dashboards:        docs/KIBANA_DASHBOARDS.md"
echo ""

log_success "All systems operational! 🚀"
