/**
 * Email Alert Handler
 * 
 * Sends alerts via email using Nodemailer
 * Supports SMTP configuration with retry logic
 */

const nodemailer = require('nodemailer');
const BaseAlertHandler = require('./baseHandler');
const logger = require('../logger');

class EmailAlertHandler extends BaseAlertHandler {
  constructor(config = {}) {
    super(config);
    this.name = 'EmailHandler';
    this.transporter = null;
    this.recipients = config.recipients || [];
    this.initialized = false;

    // SMTP Configuration
    this.smtpConfig = {
      host: config.host || process.env.SMTP_HOST || 'smtp.gmail.com',
      port: config.port || process.env.SMTP_PORT || 587,
      secure: config.secure || process.env.SMTP_SECURE === 'true' || false,
      auth: {
        user: config.user || process.env.SMTP_USER,
        pass: config.pass || process.env.SMTP_PASS
      },
      from: config.from || process.env.SMTP_FROM || 'alerts@pulseops.local'
    };

    this.initialize();
  }

  /**
   * Initialize email transporter
   */
  initialize() {
    try {
      if (!this.smtpConfig.auth.user || !this.smtpConfig.auth.pass) {
        logger.warn('EmailHandler: SMTP credentials not configured');
        this.enabled = false;
        return;
      }

      this.transporter = nodemailer.createTransport(this.smtpConfig);
      logger.info('EmailHandler: Initialized');
      this.initialized = true;
    } catch (error) {
      logger.error(`EmailHandler initialization failed: ${error.message}`);
      this.enabled = false;
    }
  }

  /**
   * Send email alert
   * 
   * @param {Object} alert - Alert object
   * @returns {Promise<Object>} Result with status and messageId
   */
  async send(alert) {
    if (!this.enabled || !this.initialized) {
      logger.warn('EmailHandler not enabled or initialized');
      return { status: 'skipped', reason: 'handler_disabled' };
    }

    if (this.recipients.length === 0) {
      logger.warn('EmailHandler: No recipients configured');
      return { status: 'skipped', reason: 'no_recipients' };
    }

    try {
      this.validateAlert(alert);

      const htmlContent = this.generateHtmlEmail(alert);
      const textContent = this.formatAlert(alert);
      const subject = this.generateSubject(alert);

      const mailOptions = {
        from: this.smtpConfig.from,
        to: this.recipients.join(', '),
        subject,
        text: textContent,
        html: htmlContent
      };

      const result = await this.withRetry(async () => {
        const info = await this.transporter.sendMail(mailOptions);
        return info;
      });

      logger.info(`EmailHandler: Alert sent to ${this.recipients.join(', ')} - ${result.messageId}`);

      return {
        status: 'sent',
        messageId: result.messageId,
        recipients: this.recipients,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error(`EmailHandler send failed: ${error.message}`);
      return {
        status: 'failed',
        error: error.message
      };
    }
  }

  /**
   * Test email connection
   * 
   * @returns {Promise<boolean>} True if connection successful
   */
  async test() {
    if (!this.initialized || !this.transporter) {
      return false;
    }

    try {
      await this.transporter.verify();
      logger.info('EmailHandler: Connection test successful');
      return true;
    } catch (error) {
      logger.error(`EmailHandler: Connection test failed - ${error.message}`);
      return false;
    }
  }

  /**
   * Generate email subject
   * 
   * @param {Object} alert - Alert object
   * @returns {string} Email subject
   */
  generateSubject(alert) {
    const severityPrefix = {
      CRITICAL: '[🔴 CRITICAL]',
      HIGH: '[🟠 HIGH]',
      MEDIUM: '[🟡 MEDIUM]',
      LOW: '[🔵 LOW]'
    };

    return `${severityPrefix[alert.severity] || '[?]'} ${alert.title}`;
  }

  /**
   * Generate HTML formatted email
   * 
   * @param {Object} alert - Alert object
   * @returns {string} HTML email content
   */
  generateHtmlEmail(alert) {
    const severityColors = {
      CRITICAL: '#d32f2f',
      HIGH: '#f57c00',
      MEDIUM: '#f9a825',
      LOW: '#1976d2'
    };

    const color = severityColors[alert.severity] || '#999';
    const timestamp = new Date(alert.timestamp).toLocaleString();

    let anomalyDetails = '';
    if (alert.anomaly) {
      anomalyDetails = `
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr style="background-color: #f5f5f5;">
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Endpoint:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${alert.anomaly.endpoint}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Anomaly Score:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${(alert.anomaly.anomaly_score * 100).toFixed(1)}%</td>
          </tr>
          <tr style="background-color: #f5f5f5;">
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Response Time:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${alert.anomaly.response_time_ms}ms</td>
          </tr>
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Status Code:</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${alert.anomaly.status_code}</td>
          </tr>
          ${alert.anomaly.trace_id ? `
          <tr style="background-color: #f5f5f5;">
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Trace ID:</td>
            <td style="padding: 8px; border: 1px solid #ddd;"><code>${alert.anomaly.trace_id}</code></td>
          </tr>
          ` : ''}
        </table>
      `;
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { border-left: 5px solid ${color}; padding: 15px; background-color: #f9f9f9; margin-bottom: 20px; }
          .severity { font-size: 14px; font-weight: bold; color: ${color}; }
          .title { font-size: 24px; font-weight: bold; margin: 10px 0; }
          .timestamp { color: #666; font-size: 12px; }
          .content { margin-bottom: 20px; }
          .footer { border-top: 1px solid #ddd; padding-top: 15px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="severity">${alert.severity} SEVERITY ALERT</div>
            <div class="title">${alert.title}</div>
            <div class="timestamp">${timestamp}</div>
          </div>

          <div class="content">
            <p><strong>Alert Message:</strong></p>
            <p>${alert.message}</p>
            
            ${anomalyDetails}
          </div>

          <div class="footer">
            <p>This is an automated alert from PulseOps Monitoring System.</p>
            <p>Please review and take appropriate action if necessary.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Add recipient email
   * 
   * @param {string} email - Email address
   */
  addRecipient(email) {
    if (!this.recipients.includes(email)) {
      this.recipients.push(email);
      logger.info(`EmailHandler: Added recipient ${email}`);
    }
  }

  /**
   * Get handler status
   * @returns {Object} Status info
   */
  getStatus() {
    return {
      ...super.getStatus(),
      recipients: this.recipients,
      initialized: this.initialized,
      smtpHost: this.smtpConfig.host
    };
  }
}

module.exports = EmailAlertHandler;
