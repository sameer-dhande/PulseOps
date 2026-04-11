#!/usr/bin/env node

/**
 * PulseOps Alert Service
 * 
 * Real-time alert processing with:
 * - Kafka consumer for ML predictions
 * - Alert rule engine
 * - Multiple handlers (Email, Telegram)
 * - Severity-based routing
 */

require('dotenv').config();

const { Kafka } = require('kafkajs');
const logger = require('./logger');
const AlertRulesEngine = require('./alertRules');
const EmailAlertHandler = require('./handlers/emailHandler');
const TelegramAlertHandler = require('./handlers/telegramHandler');

class AlertService {
  constructor(config = {}) {
    this.config = {
      brokers: config.brokers || (process.env.KAFKA_BROKERS || 'kafka:9092').split(','),
      groupId: config.groupId || process.env.KAFKA_GROUP_ID || 'pulseops-alert-service',
      topic: config.topic || process.env.KAFKA_TOPIC || 'ml-predictions',
      ...config
    };

    this.kafka = null;
    this.consumer = null;
    this.rulesEngine = null;
    this.handlers = {};
    this.recentAlerts = [];
    this.metrics = {
      processedPredictions: 0,
      alertsTriggered: 0,
      alertsFailed: 0,
      startTime: new Date()
    };

    this.initialize();
  }

  /**
   * Initialize service components
   */
  async initialize() {
    logger.info('Initializing Alert Service...');

    try {
      // Initialize Kafka
      this.kafka = new Kafka({
        clientId: 'pulseops-alert-service',
        brokers: this.config.brokers,
        retry: {
          initialRetryTime: 100,
          retries: 8
        }
      });

      this.consumer = this.kafka.consumer({
        groupId: this.config.groupId,
        sessionTimeout: 30000,
        heartbeatInterval: 3000
      });

      // Initialize Rules Engine
      this.rulesEngine = new AlertRulesEngine({
        rules: this.parseRulesConfig(),
        severityThresholds: this.parseSeverityThresholds()
      });

      // Initialize Handlers
      this.handlers = {
        email: new EmailAlertHandler({
          recipients: (process.env.ALERT_EMAIL_RECIPIENTS || 'admin@pulseops.local').split(','),
          host: process.env.SMTP_HOST,
          port: process.env.SMTP_PORT,
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
          from: process.env.SMTP_FROM
        }),
        telegram: new TelegramAlertHandler({
          token: process.env.TELEGRAM_BOT_TOKEN,
          chatIds: (process.env.TELEGRAM_CHAT_IDS || '').split(',').filter(id => id)
        })
      };

      logger.info('Alert Service initialized successfully');
    } catch (error) {
      logger.error(`Initialization failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse rules configuration from environment
   * @returns {Object} Rules config
   */
  parseRulesConfig() {
    return {
      responseTimeAnomaly: {
        enabled: process.env.RULE_RESPONSE_TIME_ENABLED !== 'false',
        threshold: parseInt(process.env.RULE_RESPONSE_TIME_THRESHOLD || '5000'),
        severity: process.env.RULE_RESPONSE_TIME_SEVERITY || 'HIGH'
      },
      httpErrorSpike: {
        enabled: process.env.RULE_HTTP_ERROR_ENABLED !== 'false',
        errorRateThreshold: parseFloat(process.env.RULE_HTTP_ERROR_THRESHOLD || '0.1'),
        severity: process.env.RULE_HTTP_ERROR_SEVERITY || 'CRITICAL'
      },
      serverErrorDetection: {
        enabled: process.env.RULE_SERVER_ERROR_ENABLED !== 'false',
        severity: process.env.RULE_SERVER_ERROR_SEVERITY || 'CRITICAL'
      },
      anomalyScore: {
        enabled: process.env.RULE_ANOMALY_SCORE_ENABLED !== 'false',
        criticalThreshold: parseFloat(process.env.RULE_ANOMALY_CRITICAL || '0.9'),
        highThreshold: parseFloat(process.env.RULE_ANOMALY_HIGH || '0.75'),
        mediumThreshold: parseFloat(process.env.RULE_ANOMALY_MEDIUM || '0.5')
      }
    };
  }

  /**
   * Parse severity thresholds from environment
   * @returns {Object} Severity thresholds
   */
  parseSeverityThresholds() {
    return {
      CRITICAL: {
        handlers: (process.env.SEVERITY_CRITICAL_HANDLERS || 'email,telegram').split(','),
        maxAlertsPerMinute: parseInt(process.env.SEVERITY_CRITICAL_MAX_PER_MIN || '100')
      },
      HIGH: {
        handlers: (process.env.SEVERITY_HIGH_HANDLERS || 'email,telegram').split(','),
        maxAlertsPerMinute: parseInt(process.env.SEVERITY_HIGH_MAX_PER_MIN || '50')
      },
      MEDIUM: {
        handlers: (process.env.SEVERITY_MEDIUM_HANDLERS || 'telegram').split(','),
        maxAlertsPerMinute: parseInt(process.env.SEVERITY_MEDIUM_MAX_PER_MIN || '10')
      },
      LOW: {
        handlers: (process.env.SEVERITY_LOW_HANDLERS || 'telegram').split(','),
        maxAlertsPerMinute: parseInt(process.env.SEVERITY_LOW_MAX_PER_MIN || '5')
      }
    };
  }

  /**
   * Start consuming Kafka messages
   */
  async start() {
    try {
      logger.info('Starting Alert Service...');

      await this.consumer.connect();
      logger.info(`Connected to Kafka brokers: ${this.config.brokers}`);

      await this.consumer.subscribe({ topic: this.config.topic, fromBeginning: false });
      logger.info(`Subscribed to topic: ${this.config.topic}`);

      // Test handlers
      await this.testHandlers();

      // Start consuming
      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          await this.handleMessage(message);
        }
      });

      logger.info('Alert Service started successfully');
    } catch (error) {
      logger.error(`Failed to start service: ${error.message}`);
      throw error;
    }
  }

  /**
   * Test all configured handlers
   */
  async testHandlers() {
    logger.info('Testing configured handlers...');

    for (const [name, handler] of Object.entries(this.handlers)) {
      try {
        if (handler.enabled) {
          const result = await handler.test();
          logger.info(`${name} handler: ${result ? '✓ OK' : '✗ FAILED'}`);
        } else {
          logger.info(`${name} handler: DISABLED`);
        }
      } catch (error) {
        logger.warn(`${name} handler test failed: ${error.message}`);
      }
    }
  }

  /**
   * Handle Kafka message
   * 
   * @param {Object} message - Kafka message
   */
  async handleMessage(message) {
    try {
      const prediction = JSON.parse(message.value.toString());
      this.metrics.processedPredictions++;

      logger.debug(`Processing prediction: ${prediction.endpoint}`);

      // Evaluate prediction against rules
      const alert = this.rulesEngine.evaluatePrediction(prediction);

      if (!alert) {
        logger.debug('No alert triggered');
        return;
      }

      // Check throttling
      if (this.rulesEngine.shouldThrottle(alert.severity, this.recentAlerts)) {
        logger.warn(`Alert throttled: ${alert.severity}`);
        return;
      }

      // Send alerts via configured handlers
      await this.sendAlert(alert);

      // Track alert
      this.recentAlerts.push(alert);

      // Keep recent alerts memory bounded
      if (this.recentAlerts.length > 1000) {
        this.recentAlerts.shift();
      }

      this.metrics.alertsTriggered++;
    } catch (error) {
      logger.error(`Error processing message: ${error.message}`);
      this.metrics.alertsFailed++;
    }
  }

  /**
   * Send alert via configured handlers
   * 
   * @param {Object} alert - Alert object
   */
  async sendAlert(alert) {
    logger.info(`Sending ${alert.severity} alert: ${alert.title}`);

    const results = {};

    for (const handlerName of alert.handlers) {
      const handler = this.handlers[handlerName];

      if (!handler) {
        logger.warn(`Handler not found: ${handlerName}`);
        results[handlerName] = { status: 'not_found' };
        continue;
      }

      try {
        const result = await handler.send(alert);
        results[handlerName] = result;

        if (result.status === 'sent') {
          logger.info(`Alert sent via ${handlerName}: ${result.messageId || 'OK'}`);
        } else {
          logger.warn(`Alert failed via ${handlerName}: ${result.reason || result.error}`);
        }
      } catch (error) {
        logger.error(`Error sending via ${handlerName}: ${error.message}`);
        results[handlerName] = { status: 'error', error: error.message };
      }
    }

    // Add results to alert
    alert.deliveryResults = results;
  }

  /**
   * Gracefully shutdown service
   */
  async stop() {
    logger.info('Shutting down Alert Service...');

    try {
      if (this.consumer) {
        await this.consumer.disconnect();
        logger.info('Kafka consumer disconnected');
      }

      logger.info('Alert Service stopped');
      process.exit(0);
    } catch (error) {
      logger.error(`Error during shutdown: ${error.message}`);
      process.exit(1);
    }
  }

  /**
   * Get service metrics
   * @returns {Object} Current metrics
   */
  getMetrics() {
    const uptime = Date.now() - this.metrics.startTime.getTime();

    return {
      ...this.metrics,
      uptime: Math.floor(uptime / 1000),
      uptimeFormatted: `${Math.floor(uptime / 60000)}m ${Math.floor((uptime % 60000) / 1000)}s`,
      processedPerMinute: Math.round(
        (this.metrics.processedPredictions / (uptime / 60000)) * 10
      ) / 10,
      alertsPerMinute: Math.round(
        (this.metrics.alertsTriggered / (uptime / 60000)) * 10
      ) / 10,
      handlers: Object.entries(this.handlers).map(([name, handler]) => ({
        name,
        status: handler.getStatus()
      })),
      rules: this.rulesEngine.getStats()
    };
  }
}

// Main execution
async function main() {
  const service = new AlertService();

  // Handle signals
  process.on('SIGINT', async () => {
    logger.info('Received SIGINT, shutting down...');
    await service.stop();
  });

  process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, shutting down...');
    await service.stop();
  });

  // Start service
  try {
    await service.start();

    // Periodic metrics logging
    setInterval(() => {
      const metrics = service.getMetrics();
      logger.info('Service metrics:', metrics);
    }, 60000); // Every minute
  } catch (error) {
    logger.error(`Fatal error: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = AlertService;
