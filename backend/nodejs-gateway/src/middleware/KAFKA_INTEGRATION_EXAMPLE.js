/**
 * Example: Node.js Middleware for Kafka Log Publishing
 * Shows how to integrate kafkaProducer into middleware for automatic request logging
 */

const kafkaProducer = require('../services/kafkaProducer');
const logger = require('../utils/logger');

/**
 * Middleware that logs all HTTP requests to Kafka
 * Should be added after request initialization but before route handlers
 *
 * Usage in app.js:
 *   app.use(requestKafkaLogger);
 */
const requestKafkaLogger = (req, res, next) => {
  const startTime = Date.now();

  // Generate or use existing trace IDs
  req.traceId = req.traceId || req.get('X-Trace-ID') || generateTraceId();
  req.spanId = req.spanId || req.get('X-Span-ID') || generateSpanId();
  req.correlationId = req.get('X-Correlation-ID') || req.traceId;
  req.requestId = req.get('X-Request-ID') || generateRequestId();

  // Capture response finish event
  res.on('finish', async () => {
    const responseTime = Date.now() - startTime;

    try {
      // Determine log level based on status code
      let logLevel = 'INFO';
      if (res.statusCode >= 500) {
        logLevel = 'ERROR';
      } else if (res.statusCode >= 400) {
        logLevel = 'WARN';
      }

      // Create structured log
      const logData = {
        trace_id: req.traceId,
        span_id: req.spanId,
        correlation_id: req.correlationId,
        request_id: req.requestId,
        endpoint: req.path,
        method: req.method,
        status_code: res.statusCode,
        response_time_ms: responseTime,
        message: `${req.method} ${req.path} - ${res.statusCode}`,
        log_level: logLevel,
        request_size_bytes: req.get('content-length') || 0,
        response_size_bytes: res.get('content-length') || 0,
        user_id: req.user?.id || 'anonymous',
        ip_address: req.ip,
      };

      // Add error details if status code is 4xx or 5xx
      if (res.statusCode >= 400) {
        logData.error = res.errorMessage || `HTTP ${res.statusCode}`;
      }

      // Publish to Kafka asynchronously
      await kafkaProducer.publishLog(logData);

      logger.debug('Request logged to Kafka', {
        traceId: req.traceId,
        endpoint: req.path,
        statusCode: res.statusCode,
        responseTime: responseTime,
      });
    } catch (error) {
      // Don't fail the request if logging fails
      logger.error('Failed to publish request log to Kafka', {
        error: error.message,
        traceId: req.traceId,
      });
    }
  });

  next();
};

/**
 * Example: Route handler with additional Kafka logging
 */
const exampleRouteHandler = async (req, res) => {
  const startTime = Date.now();

  try {
    // Your business logic here
    const result = useYourBusinessLogic();

    const responseTime = Date.now() - startTime;

    // Additional structured logging with custom fields
    const logData = {
      trace_id: req.traceId,
      span_id: req.spanId,
      endpoint: req.path,
      method: req.method,
      status_code: 200,
      response_time_ms: responseTime,
      message: 'Operation completed successfully',
      log_level: 'INFO',
      custom_fields: {
        operation: 'example_operation',
        result_count: result?.length || 0,
        processing_stage: 'completed',
      },
    };

    await kafkaProducer.publishLog(logData);

    res.json({
      status: 'success',
      traceId: req.traceId,
      data: result,
    });
  } catch (error) {
    const responseTime = Date.now() - startTime;

    // Log error with trace information
    const errorLogData = {
      trace_id: req.traceId,
      span_id: req.spanId,
      endpoint: req.path,
      method: req.method,
      status_code: 500,
      response_time_ms: responseTime,
      message: 'Operation failed',
      log_level: 'ERROR',
      error: error.message,
      custom_fields: {
        operation: 'example_operation',
        error_type: error.constructor.name,
        stack_trace_available: !!error.stack,
      },
    };

    await kafkaProducer.publishLog(errorLogData);

    res.status(500).json({
      status: 'error',
      traceId: req.traceId,
      message: error.message,
    });
  }
};

/**
 * Example: Error handler middleware that logs to Kafka
 */
const kafkaErrorHandler = (err, req, res, next) => {
  const traceId = req.traceId || generateTraceId();

  try {
    const errorLogData = {
      trace_id: traceId,
      span_id: req.spanId || generateSpanId(),
      endpoint: req.path,
      method: req.method,
      status_code: err.status || 500,
      response_time_ms: Date.now() - req.startTime,
      message: 'Unhandled error occurred',
      log_level: 'ERROR',
      error: err.message,
      custom_fields: {
        error_type: err.constructor.name,
        error_code: err.code,
        is_operational: err.isOperational || false,
      },
    };

    kafkaProducer.publishLog(errorLogData).catch((kafkaErr) => {
      logger.error('Failed to log error to Kafka', { error: kafkaErr.message });
    });
  } catch (loggingError) {
    logger.error('Error in error handler logging', { error: loggingError.message });
  }

  res.status(err.status || 500).json({
    status: 'error',
    traceId,
    message: err.message,
  });
};

/**
 * Example: Health check endpoint with metric logging
 */
const healthCheckHandler = async (req, res) => {
  try {
    const startTime = Date.now();

    // Check service health
    const health = {
      status: 'up',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };

    const checkTime = Date.now() - startTime;

    // Log health check metric
    const metricData = {
      trace_id: req.traceId || generateTraceId(),
      metric_type: 'health_check_duration',
      metric_value: checkTime,
      unit: 'milliseconds',
      labels: {
        service: 'nodejs-gateway',
        endpoint: '/health',
      },
    };

    await kafkaProducer.publishMetric(metricData);

    res.json(health);
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    res.status(503).json({ status: 'down', error: error.message });
  }
};

// ===== Helper Functions =====

function generateTraceId() {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateSpanId() {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateRequestId() {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = 'req-';
  for (let i = 0; i < 12; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function useYourBusinessLogic() {
  // Replace with your actual business logic
  return { status: 'completed' };
}

module.exports = {
  requestKafkaLogger,
  kafkaErrorHandler,
  exampleRouteHandler,
  healthCheckHandler,
};

/**
 * INTEGRATION STEPS:
 *
 * 1. In app.js, add the kafka logger middleware early:
 *    const { requestKafkaLogger } = require('./middleware/kafkaLogging');
 *    app.use(requestKafkaLogger);
 *
 * 2. For error handling, add before the app.listen():
 *    const { kafkaErrorHandler } = require('./middleware/kafkaLogging');
 *    app.use(kafkaErrorHandler);
 *
 * 3. Use in route handlers:
 *    const { exampleRouteHandler } = require('./middleware/kafkaLogging');
 *    router.get('/process', exampleRouteHandler);
 *
 * 4. Make sure kafkaProducer is connected in your app startup:
 *    const kafkaProducer = require('./services/kafkaProducer');
 *    await kafkaProducer.connect(); // in your app initialization
 *
 * 5. All logs will be published to Kafka topics automatically
 */
