# Dockerfile for PulseOps Alert Service (Phase 5)

FROM node:18-slim

WORKDIR /app

# Install dumb-init (for proper signal handling)
RUN apt-get update && apt-get install -y dumb-init && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application
COPY . .

# Create logs directory
RUN mkdir -p logs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "const service = require('./alertService'); console.log('healthy')" || exit 1

# Environment
ENV NODE_ENV=production
ENV LOG_LEVEL=info

# Use dumb-init for proper signal handling
ENTRYPOINT ["dumb-init", "--"]

# Run the service
CMD ["node", "alertService.js"]
