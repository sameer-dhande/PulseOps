import client from 'prom-client';

const serviceName = process.env.SERVICE_NAME || 'nodejs-gateway';

/**
 * Configure Prometheus metrics for Node.js Gateway
 * Tracks:
 * - HTTP request metrics (count, duration, size)
 * - Application-specific metrics
 * - Node.js runtime metrics
 */

// Enable default metrics collection
client.collectDefaultMetrics({ prefix: 'nodejs_' });

// HTTP Request Counter
export const httpRequestCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'status', 'endpoint', 'service'],
  registers: [client.register],
});

// HTTP Request Duration Histogram
export const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'status', 'endpoint', 'service'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [client.register],
});

// HTTP Request Size Histogram
export const httpRequestSize = new client.Histogram({
  name: 'http_request_size_bytes',
  help: 'Size of HTTP request payloads in bytes',
  labelNames: ['method', 'endpoint'],
  buckets: [100, 1000, 10000, 100000, 1000000],
  registers: [client.register],
});

// HTTP Response Size Histogram
export const httpResponseSize = new client.Histogram({
  name: 'http_response_size_bytes',
  help: 'Size of HTTP response payloads in bytes',
  labelNames: ['method', 'status', 'endpoint'],
  buckets: [100, 1000, 10000, 100000, 1000000],
  registers: [client.register],
});

// Active Connections Gauge
export const activeConnections = new client.Gauge({
  name: 'http_active_connections',
  help: 'Number of active HTTP connections',
  labelNames: ['service'],
  registers: [client.register],
});

// Request Queue Depth Gauge
export const requestQueueDepth = new client.Gauge({
  name: 'http_request_queue_depth',
  help: 'Depth of request queue',
  labelNames: ['service'],
  registers: [client.register],
});

// Auth Operations Counter
export const authOperations = new client.Counter({
  name: 'auth_operations_total',
  help: 'Total number of authentication operations',
  labelNames: ['operation', 'status'],
  registers: [client.register],
});

// Upstream Service Latency Histogram
export const upstreamLatency = new client.Histogram({
  name: 'upstream_request_duration_seconds',
  help: 'Latency of upstream service requests in seconds',
  labelNames: ['service', 'endpoint', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
  registers: [client.register],
});

// Cache Hit/Miss Counter
export const cacheMetrics = new client.Counter({
  name: 'cache_operations_total',
  help: 'Total cache operations',
  labelNames: ['operation', 'result'],
  registers: [client.register],
});

/**
 * Record HTTP request metrics
 */
export function recordHttpRequest(method, status, endpoint, duration, requestSize, responseSize) {
  httpRequestCounter.labels(method, status, endpoint, serviceName).inc();
  httpRequestDuration.labels(method, status, endpoint, serviceName).observe(duration / 1000); // Convert to seconds
  
  if (requestSize) {
    httpRequestSize.labels(method, endpoint).observe(requestSize);
  }
  
  if (responseSize) {
    httpResponseSize.labels(method, status, endpoint).observe(responseSize);
  }
}

/**
 * Record authentication operation
 */
export function recordAuthOperation(operation, status) {
  authOperations.labels(operation, status).inc();
}

/**
 * Record upstream service latency
 */
export function recordUpstreamLatency(service, endpoint, status, duration) {
  upstreamLatency.labels(service, endpoint, status).observe(duration / 1000); // Convert to seconds
}

/**
 * Set active connections
 */
export function setActiveConnections(count) {
  activeConnections.labels(serviceName).set(count);
}

/**
 * Set request queue depth
 */
export function setQueueDepth(count) {
  requestQueueDepth.labels(serviceName).set(count);
}

/**
 * Record cache operation
 */
export function recordCacheOperation(operation, hit) {
  cacheMetrics.labels(operation, hit ? 'hit' : 'miss').inc();
}

/**
 * Get all metrics in Prometheus format
 */
export function getMetrics() {
  return client.register.metrics();
}

/**
 * Get metrics content type
 */
export function getMetricsContentType() {
  return client.register.contentType;
}

export default client;
