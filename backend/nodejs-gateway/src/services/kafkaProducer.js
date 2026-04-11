/**
 * Kafka Producer Service for Node.js Gateway
 * Publishes structured logs to Kafka topics
 */

const { Kafka } = require('kafkajs');
const logger = require('../utils/logger');

class KafkaProducerService {
  constructor() {
    this.kafka = new Kafka({
      clientId: 'nodejs-gateway-producer',
      brokers: [process.env.KAFKA_BROKER || 'kafka:9092'],
      connectionTimeout: 10000,
      requestTimeout: 30000,
      retry: {
        initialRetryTime: 100,
        retries: 8,
        factor: 0.2,
        minRandomTime: 0,
        maxRandomTime: 1000,
      },
    });

    this.producer = this.kafka.producer({
      maxInFlightRequests: 5,
      allowAutoTopicCreation: false,
      transactionalId: undefined,
      idempotent: true,
    });

    this.connected = false;
  }

  /**
   * Connect to Kafka broker
   */
  async connect() {
    if (this.connected) return;

    try {
      await this.producer.connect();
      this.connected = true;
      logger.info('Kafka producer connected successfully');
    } catch (error) {
      logger.error('Failed to connect Kafka producer', { error: error.message });
      throw error;
    }
  }

  /**
   * Publish structured log to api-logs topic
   */
  async publishLog(logData) {
    if (!this.connected) {
      try {
        await this.connect();
      } catch (error) {
        logger.error('Cannot connect to Kafka for log publishing', { error: error.message });
        return;
      }
    }

    try {
      const message = {
        timestamp: new Date().toISOString(),
        service_name: 'nodejs-gateway',
        service_version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        log_level: 'INFO',
        ...logData,
      };

      await this.producer.send({
        topic: 'api-logs',
        messages: [
          {
            key: message.trace_id || 'unknown',
            value: JSON.stringify(message),
            headers: {
              'service': 'nodejs-gateway',
              'version': '1.0.0',
            },
          },
        ],
      });

      logger.debug('Log published to Kafka', {
        traceId: message.trace_id,
        endpoint: message.endpoint,
      });
    } catch (error) {
      logger.error('Failed to publish log to Kafka', {
        error: error.message,
        topic: 'api-logs',
      });
    }
  }

  /**
   * Publish metric to service-metrics topic
   */
  async publishMetric(metricData) {
    if (!this.connected) {
      try {
        await this.connect();
      } catch (error) {
        logger.error('Cannot connect to Kafka for metric publishing', { error: error.message });
        return;
      }
    }

    try {
      const message = {
        timestamp: new Date().toISOString(),
        service_name: 'nodejs-gateway',
        metric_type: metricData.metric_type || 'custom',
        ...metricData,
      };

      await this.producer.send({
        topic: 'service-metrics',
        messages: [
          {
            key: message.metric_type,
            value: JSON.stringify(message),
          },
        ],
      });

      logger.debug('Metric published to Kafka', { metricType: message.metric_type });
    } catch (error) {
      logger.error('Failed to publish metric to Kafka', {
        error: error.message,
        topic: 'service-metrics',
      });
    }
  }

  /**
   * Publish trace event to trace-events topic
   */
  async publishTraceEvent(traceData) {
    if (!this.connected) {
      try {
        await this.connect();
      } catch (error) {
        logger.error('Cannot connect to Kafka for trace event publishing', {
          error: error.message,
        });
        return;
      }
    }

    try {
      const message = {
        timestamp: new Date().toISOString(),
        service_name: 'nodejs-gateway',
        ...traceData,
      };

      await this.producer.send({
        topic: 'trace-events',
        messages: [
          {
            key: message.trace_id,
            value: JSON.stringify(message),
          },
        ],
      });

      logger.debug('Trace event published to Kafka', { traceId: message.trace_id });
    } catch (error) {
      logger.error('Failed to publish trace event to Kafka', {
        error: error.message,
        topic: 'trace-events',
      });
    }
  }

  /**
   * Batch publish multiple logs
   */
  async publishLogs(logsArray) {
    if (!this.connected) {
      try {
        await this.connect();
      } catch (error) {
        logger.error('Cannot connect to Kafka for batch logging', { error: error.message });
        return;
      }
    }

    try {
      const messages = logsArray.map((logData) => ({
        key: logData.trace_id || 'unknown',
        value: JSON.stringify({
          timestamp: new Date().toISOString(),
          service_name: 'nodejs-gateway',
          ...logData,
        }),
      }));

      await this.producer.send({
        topic: 'api-logs',
        messages,
      });

      logger.debug('Batch logs published to Kafka', { count: messages.length });
    } catch (error) {
      logger.error('Failed to publish batch logs to Kafka', { error: error.message });
    }
  }

  /**
   * Disconnect from Kafka broker
   */
  async disconnect() {
    if (this.connected) {
      try {
        await this.producer.disconnect();
        this.connected = false;
        logger.info('Kafka producer disconnected');
      } catch (error) {
        logger.error('Error disconnecting Kafka producer', { error: error.message });
      }
    }
  }

  /**
   * Health check for Kafka producer
   */
  isConnected() {
    return this.connected;
  }
}

// Singleton instance
const kafkaProducerService = new KafkaProducerService();

// Graceful shutdown
process.on('SIGINT', async () => {
  await kafkaProducerService.disconnect();
  process.exit(0);
});

module.exports = kafkaProducerService;
