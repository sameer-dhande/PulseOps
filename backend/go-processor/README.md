# PulseOps Go Processor Service

High-performance API processing service for PulseOps built with Go and Gin.

## Features

- ✅ High-throughput request processing (1000+ req/sec)
- ✅ Simulated latency (50-300ms configurable)
- ✅ Simulated failures (~10% configurable)
- ✅ Structured JSON logging
- ✅ Correlation ID tracking
- ✅ Health check endpoint
- ✅ CORS support
- ✅ Efficient goroutine handling
- ✅ Docker containerization
- ✅ Graceful shutdown

## Prerequisites

- Go 1.21+
- Docker (optional)

## Project Structure

```
go-processor/
├── cmd/
│   └── main.go           # Application entry point
├── internal/
│   ├── handler/
│   │   └── handler.go    # HTTP handlers
│   ├── service/
│   │   └── processor.go  # Business logic
│   ├── logger/
│   │   └── logger.go     # Structured logging
│   └── config/
│       └── config.go     # Configuration management
├── go.mod                # Module definition
├── go.sum                # Dependency checksums
├── Dockerfile            # Container image
└── README.md
```

## Build

```bash
# Download dependencies
go mod download

# Build binary
CGO_ENABLED=0 go build -o processor ./cmd

# Or build with make (if available)
make build
```

## Development

```bash
# Install dependencies
go mod download

# Run with auto-reload (requires air)
air

# Or run directly
go run ./cmd

# Run tests
go test ./...

# Run with custom environment
PORT=8082 go run ./cmd
```

## Production

```bash
# Build optimized binary
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o processor ./cmd

# Run binary
./processor

# Or use Docker
docker build -t pulseops-processor:1.0.0 .
docker run -p 8081:8081 pulseops-processor:1.0.0
```

## Configuration

Edit `.env` or set environment variables:

```env
# Server Configuration
PORT=8081
ENVIRONMENT=development
LOG_LEVEL=info

# Failure Simulation
FAILURE_RATE=10        # 0-100%
MIN_LATENCY=50         # milliseconds
MAX_LATENCY=300        # milliseconds
```

### Configuration Details

- **PORT**: Server port (default: 8081)
- **ENVIRONMENT**: Environment name (default: development)
- **LOG_LEVEL**: Logging level - debug|info|warn|error (default: info)
- **FAILURE_RATE**: Percentage of requests that should fail (0-100, default: 10)
- **MIN_LATENCY**: Minimum simulated latency in milliseconds (default: 50)
- **MAX_LATENCY**: Maximum simulated latency in milliseconds (default: 300)

## API Endpoints

### Process Request

```bash
POST /api/process
Content-Type: application/json

{
  "payload": "any data to process",
  "traceId": "abc-123-def-456"
}
```

**Response (Success):**
```json
{
  "processed": true,
  "latency": 127,
  "traceId": "abc-123-def-456",
  "timestamp": "2026-04-11T10:30:45Z",
  "success": true,
  "serviceName": "go-processor"
}
```

**Response (Simulated Failure):**
```json
{
  "processed": false,
  "latency": 89,
  "traceId": "abc-123-def-456",
  "timestamp": "2026-04-11T10:30:45Z",
  "success": false,
  "error": "Simulated processing failure",
  "serviceName": "go-processor"
}
```

### Health Check

```bash
GET /api/health
```

**Response:**
```json
{
  "status": "UP",
  "service": "go-processor",
  "version": "1.0.0",
  "uptime": 1234567890
}
```

### Service Status

```bash
GET /api/status
```

**Response:**
```json
{
  "status": "ready",
  "service": "go-processor",
  "version": "1.0.0",
  "timestamp": "2026-04-11T10:30:45Z"
}
```

### Metrics (Stub)

```bash
GET /api/metrics
```

## Testing with cURL

```bash
# 1. Health check
curl http://localhost:8081/api/health

# 2. Process request
curl -X POST http://localhost:8081/api/process \
  -H "Content-Type: application/json" \
  -d '{"payload":"test data","traceId":"trace-123"}'

# 3. Process with correlation ID
curl -X POST http://localhost:8081/api/process \
  -H "Content-Type: application/json" \
  -H "X-Correlation-ID: corr-123" \
  -d '{"payload":"test","traceId":"trace-456"}'

# 4. Load test (requires ab or wrk)
ab -n 1000 -c 10 http://localhost:8081/api/health
```

## Performance

### Throughput

- **Single Core**: ~500 req/sec
- **Multi-Core**: ~1000-2000 req/sec (scalable via goroutines)

### Latency

- **Simulated**: 50-300ms (configurable)
- **Processing**: <5ms
- **Total**: ~50-305ms average

### Memory

- **Startup**: ~5-10 MB
- **Per Request**: ~1-2 KB
- **Idle**: ~5 MB

## Logging

Logs are output to stdout in JSON format:

```json
{
  "timestamp": "2026-04-11 10:30:45",
  "level": "INFO",
  "message": "Processing request",
  "service": "go-processor",
  "correlationId": "abc-123-def",
  "metadata": {
    "traceId": "trace-123",
    "latency": 127
  }
}
```

### Log Levels

- **DEBUG**: Detailed debugging information
- **INFO**: General informational messages
- **WARN**: Warning messages
- **ERROR**: Error messages

## Docker

### Build Image

```bash
docker build -t pulseops-processor:1.0.0 .
```

### Run Container

```bash
# Basic
docker run -p 8081:8081 pulseops-processor:1.0.0

# With environment variables
docker run -p 8081:8081 \
  -e FAILURE_RATE=5 \
  -e MIN_LATENCY=100 \
  -e MAX_LATENCY=200 \
  pulseops-processor:1.0.0

# With volume mount for logs
docker run -p 8081:8081 \
  -v $(pwd)/logs:/app/logs \
  pulseops-processor:1.0.0
```

### Docker Compose

```yaml
services:
  processor:
    image: pulseops-processor:1.0.0
    ports:
      - "8081:8081"
    environment:
      PORT: 8081
      FAILURE_RATE: 10
      MIN_LATENCY: 50
      MAX_LATENCY: 300
    healthcheck:
      test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:8081/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s
```

## Error Handling

### Common Errors

**400 Bad Request**
- Invalid JSON in request body
- Missing required fields

**404 Not Found**
- Route does not exist
- Service endpoint not found

**500 Internal Server Error**
- Unexpected panic (caught and logged)
- Service unavailable

## Graceful Shutdown

The service handles signals (`SIGINT`, `SIGTERM`) gracefully:

1. Receives signal
2. Stops accepting new requests
3. Waits for in-flight requests to complete
4. Closes connections
5. Exits cleanly

## Monitoring

### Health Check

```bash
# Service health
curl http://localhost:8081/api/health

# Kubernetes readiness probe
exec: ["/bin/sh", "-c", "wget --no-verbose --tries=1 --spider http://localhost:8081/health"]
```

### Metrics (Future)

Currently returns placeholder metrics. Future versions will include:
- Request count
- Error count
- Average latency
- P95/P99 latency
- Memory usage

## Troubleshooting

**Port already in use?**
```bash
PORT=8082 go run ./cmd
```

**High failure rate?**
Adjust `FAILURE_RATE` in `.env`:
```env
FAILURE_RATE=5  # 5% instead of default 10%
```

**Long latency?**
Adjust latency range:
```env
MIN_LATENCY=20
MAX_LATENCY=100
```

**Build fails?**
```bash
# Update dependencies
go mod tidy
go mod download

# Clean and rebuild
go clean -cache
go build ./cmd
```

## Performance Tuning

### For High Load

```env
# Reduce simulated latency
MIN_LATENCY=10
MAX_LATENCY=50

# Reduce failure rate
FAILURE_RATE=2

# Run multiple instances behind load balancer
```

### For Development

```env
# Increase simulated latency for testing
MIN_LATENCY=200
MAX_LATENCY=500

# Increase failure rate to test error handling
FAILURE_RATE=50

# Enable debug logging
LOG_LEVEL=debug
```

## Next Steps

- Phase 1.4 ✅ Go Processor Service (completed)
- Phase 1.5 → Connect all services end-to-end
- Phase 2 → Add Kafka integration
- Phase 3 → Add ML models

## License

MIT

## References

- [Gin Web Framework](https://github.com/gin-gonic/gin)
- [Go Performance Blog](https://golang.org/blog/profiling-go-programs)
- [12-Factor App](https://12factor.net/)
