/**
 * Base Alert Handler
 * 
 * Abstract base class for all alert handlers.
 * Provides common functionality for email, Telegram, Slack, etc.
 */

const logger = require('../logger');

class BaseAlertHandler {
  constructor(config = {}) {
    this.config = config;
    this.name = 'BaseHandler';
    this.enabled = config.enabled !== false;
    this.retryAttempts = config.retryAttempts || 3;
    this.retryDelay = config.retryDelay || 1000; // ms
  }

  /**
   * Send alert via this handler
   * Must be implemented by subclass
   * 
   * @param {Object} alert - Alert object
   * @param {string} alert.severity - CRITICAL, HIGH, MEDIUM, LOW
   * @param {string} alert.title - Alert title
   * @param {string} alert.message - Alert message
   * @param {Object} alert.anomaly - Anomaly details from ML service
   * @returns {Promise<Object>} Result with status and messageId
   */
  async send(alert) {
    throw new Error(`${this.name}.send() must be implemented`);
  }

  /**
   * Test connection to service
   * @returns {Promise<boolean>} True if connection successful
   */
  async test() {
    throw new Error(`${this.name}.test() must be implemented`);
  }

  /**
   * Format alert for display
   * 
   * @param {Object} alert - Alert object
   * @returns {string} Formatted alert text
   */
  formatAlert(alert) {
    const severityEmoji = {
      CRITICAL: '🔴',
      HIGH: '🟠',
      MEDIUM: '🟡',
      LOW: '🔵'
    };

    const severity = alert.severity || 'UNKNOWN';
    const emoji = severityEmoji[severity] || '❓';

    const header = `${emoji} [${severity}] ${alert.title}`;
    const timestamp = new Date(alert.timestamp).toISOString();

    let body = `\nTime: ${timestamp}\n`;
    body += `Message: ${alert.message}\n`;

    if (alert.anomaly) {
      body += `\nAnomaly Details:\n`;
      body += `  Endpoint: ${alert.anomaly.endpoint}\n`;
      body += `  Score: ${(alert.anomaly.anomaly_score * 100).toFixed(1)}%\n`;
      body += `  Response Time: ${alert.anomaly.response_time_ms}ms\n`;
      body += `  Status Code: ${alert.anomaly.status_code}\n`;
      if (alert.anomaly.trace_id) {
        body += `  Trace ID: ${alert.anomaly.trace_id}\n`;
      }
    }

    return `${header}${body}`;
  }

  /**
   * Retry logic with exponential backoff
   * 
   * @param {Function} fn - Async function to retry
   * @returns {Promise} Result of function
   */
  async withRetry(fn) {
    let lastError;

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        logger.debug(`${this.name} attempt ${attempt}/${this.retryAttempts}`);
        return await fn();
      } catch (error) {
        lastError = error;
        logger.warn(
          `${this.name} attempt ${attempt} failed: ${error.message}`
        );

        if (attempt < this.retryAttempts) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }

  /**
   * Validate alert object
   * 
   * @param {Object} alert - Alert to validate
   * @throws {Error} If alert is invalid
   */
  validateAlert(alert) {
    if (!alert.severity) {
      throw new Error('Alert must have severity');
    }

    const validSeverities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
    if (!validSeverities.includes(alert.severity)) {
      throw new Error(`Invalid severity: ${alert.severity}`);
    }

    if (!alert.title || typeof alert.title !== 'string') {
      throw new Error('Alert must have title');
    }

    if (!alert.message || typeof alert.message !== 'string') {
      throw new Error('Alert must have message');
    }
  }

  /**
   * Get handler status
   * @returns {Object} Status info
   */
  getStatus() {
    return {
      name: this.name,
      enabled: this.enabled,
      ready: this.enabled
    };
  }
}

module.exports = BaseAlertHandler;
