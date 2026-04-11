# PulseOps Java Core Service

This is the authentication and core backend service for PulseOps, built with Spring Boot.

## Features

- ✅ User Authentication with JWT tokens
- ✅ JWT token generation and validation
- ✅ RESTful API endpoints
- ✅ Structured JSON logging  
- ✅ Health check endpoint
- ✅ Prometheus metrics exposure
- ✅ Docker containerization
- ✅ H2 in-memory database (demo)
- ✅ PostgreSQL ready (production)

## Prerequisites

- Java 21+
- Maven 3.9+
- Docker (optional)

## Build

```bash
# Build with Maven
mvn clean package

# Build Docker image
docker build -t pulseops-core-service:1.0.0 .
```

## Run

### Local Development

```bash
# Run with Maven
mvn spring-boot:run

# Or run JAR directly
java -jar target/core-service-1.0.0.jar
```

### Docker

```bash
# Build image
docker build -t pulseops-core-service:1.0.0 .

# Run container
docker run -p 8080:8080 pulseops-core-service:1.0.0
```

## API Endpoints

### Authentication

**Login**
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "demo@pulseops.com",
  "password": "demo123"
}
```

**Validate Token**
```bash
POST /api/auth/validate
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzUxMiJ9..."
}
```

**Health Check**
```bash
GET /api/auth/health
```

## Demo User

**Email**: demo@pulseops.com  
**Password**: demo123  

Created automatically on startup.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | User login & JWT token generation |
| POST | `/api/auth/validate` | Validate JWT token |
| GET | `/api/auth/health` | Service health check |
| GET | `/actuator/health` | Spring Boot health check |
| GET | `/actuator/metrics` | Metrics |
| GET | `/actuator/prometheus` | Prometheus metrics |

## Configuration

Edit `src/main/resources/application.yml` to configure:

```yaml
jwt:
  secret: your-secret-key-min-32-chars
  expiration: 3600000  # 1 hour
  refreshExpiration: 604800000  # 7 days

server:
  port: 8080

spring:
  datasource:
    url: jdbc:h2:mem:pulseopsdb
    driverClassName: org.h2.Driver
```

## Security Notes

⚠️ **IMPORTANT**: This is a demo implementation.

- Using NoOpPasswordEncoder (NOT secure) - Use BCryptPasswordEncoder in production
- Storing JWT secret in config file - Use environment variables/secrets manager
- Demo credentials are hardcoded - Use proper user registration

## Testing with cURL

```bash
# 1. Login
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@pulseops.com","password":"demo123"}'

# Response:
# {
#   "accessToken": "eyJhbGc...",
#   "refreshToken": "eyJhbGc...",
#   "tokenType": "Bearer",
#   "expiresIn": 3600,
#   "userId": 1,
#   "email": "demo@pulseops.com"
# }

# 2. Validate token
curl -X POST http://localhost:8080/api/auth/validate \
  -H "Content-Type: application/json" \
  -d '{"token":"eyJhbGc..."}'

# 3. Health check
curl http://localhost:8080/api/auth/health

# 4. Prometheus metrics
curl http://localhost:8080/api/actuator/prometheus
```

## Logging

Logs are written to:
- Console: Real-time output
- File: `logs/pulseops-core.log`

Log level can be configured in `application.yml`:

```yaml
logging:
  level:
    root: INFO
    com.pulseops: DEBUG
```

## Database

### H2 (Development)

H2 console available at: `http://localhost:8080/api/h2-console`

### PostgreSQL (Production)

Update `pom.xml` to use PostgreSQL driver and configure in `application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/pulseops
    username: postgres
    password: password
    driverClassName: org.postgresql.Driver
```

## Next Steps

- Phase 1.2 ✅ Java Core Service (completed)
- Phase 1.3 → Node.js API Gateway
- Phase 1.4 → Go Processor Service
- Phase 1.5 → Connect all services end-to-end

## Troubleshooting

**Port already in use?**
```bash
# Change port in application.yml or use environment variable
java -jar app.jar --server.port=8081
```

**Build fails?**
```bash
# Update Maven and dependencies
mvn clean install -U
```

**JWT secret warning?**
The default secret is for demo only. Change `jwt.secret` in production!

## License

MIT
