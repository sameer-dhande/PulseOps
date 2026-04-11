/**
 * OpenTelemetry & Prometheus Observability Integration
 * 
 * This module must be imported at the very start of the application
 * before any other modules are loaded.
 * 
 * Example: import './observability/index.js' at the top of app.js
 */

import sdk from './tracer.js';
import * as metrics from './metrics.js';
import { context, trace, getSpan } from '@opentelemetry/api';
import { logger } from '../utils/logger.js';

const tracer = trace.getTracer('nodejs-gateway-tracer');

/**
 * Initialize OpenTelemetry SDK
 */
export async function initializeObservability() {
  try {
    await sdk.start();
    logger.info('OpenTelemetry SDK started successfully');

    // Set up graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('Shutting down OpenTelemetry SDK');
      await sdk.shutdown();
    });

    return true;
  } catch (error) {
    logger.error('Failed to initialize OpenTelemetry', { error: error.message });
    return false;
  }
}

/**
 * Create a new span with the given name
 */
export function createSpan(spanName, attributes = {}) {
  return tracer.startSpan(spanName, {
    attributes: {
      'service.name': 'nodejs-gateway',
      ...attributes,
    },
  });
}

/**
 * Execute a function within a span context
 */
export async function withSpan(spanName, fn, attributes = {}) {
  const span = createSpan(spanName, attributes);
  
  try {
    return await context.with(trace.setSpan(context.active(), span), async () => {
      return await fn(span);
    });
  } catch (error) {
    span.recordException(error);
    throw error;
  } finally {
    span.end();
  }
}

/**
 * Get the current active span
 */
export function getCurrentSpan() {
  return getSpan(context.active());
}

/**
 * Add attributes to current span
 */
export function addSpanAttributes(attributes) {
  const span = getCurrentSpan();
  if (span) {
    Object.entries(attributes).forEach(([key, value]) => {
      span.setAttribute(key, value);
    });
  }
}

/**
 * Record an exception in the current span
 */
export function recordException(error) {
  const span = getCurrentSpan();
  if (span) {
    span.recordException(error);
    span.setAttribute('error', true);
  }
}

/**
 * Export all metrics utilities
 */
export * from './metrics.js';

/**
 * Export tracer
 */
export { tracer };

export default {
  initializeObservability,
  createSpan,
  withSpan,
  getCurrentSpan,
  addSpanAttributes,
  recordException,
  tracer,
  metrics,
};
