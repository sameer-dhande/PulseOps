/**
 * Telegram Alert Handler
 * 
 * Sends alerts via Telegram bot
 * Supports individual chats and group chats
 */

const TelegramBot = require('node-telegram-bot-api');
const BaseAlertHandler = require('./baseHandler');
const logger = require('../logger');

class TelegramAlertHandler extends BaseAlertHandler {
  constructor(config = {}) {
    super(config);
    this.name = 'TelegramHandler';
    this.bot = null;
    this.chatIds = config.chatIds || [];
    this.initialized = false;

    // Telegram Configuration
    this.token = config.token || process.env.TELEGRAM_BOT_TOKEN;
    this.parseMode = 'HTML'; // Use HTML formatting

    this.initialize();
  }

  /**
   * Initialize Telegram bot
   */
  initialize() {
    try {
      if (!this.token) {
        logger.warn('TelegramHandler: Bot token not configured');
        this.enabled = false;
        return;
      }

      this.bot = new TelegramBot(this.token, { polling: false });

      // Set up webhook or polling if needed
      logger.info('TelegramHandler: Initialized');
      this.initialized = true;
    } catch (error) {
      logger.error(`TelegramHandler initialization failed: ${error.message}`);
      this.enabled = false;
    }
  }

  /**
   * Send Telegram alert
   * 
   * @param {Object} alert - Alert object
   * @returns {Promise<Object>} Result with status and messageIds
   */
  async send(alert) {
    if (!this.enabled || !this.initialized) {
      logger.warn('TelegramHandler not enabled or initialized');
      return { status: 'skipped', reason: 'handler_disabled' };
    }

    if (this.chatIds.length === 0) {
      logger.warn('TelegramHandler: No chat IDs configured');
      return { status: 'skipped', reason: 'no_chat_ids' };
    }

    try {
      this.validateAlert(alert);

      const message = this.generateTelegramMessage(alert);
      const messageIds = [];
      const failedChats = [];

      // Send to all configured chats
      for (const chatId of this.chatIds) {
        try {
          const result = await this.withRetry(async () => {
            return await this.bot.sendMessage(chatId, message, {
              parse_mode: this.parseMode,
              disable_web_page_preview: true
            });
          });

          messageIds.push({
            chatId,
            messageId: result.message_id,
            timestamp: new Date().toISOString()
          });

          logger.info(`TelegramHandler: Alert sent to chat ${chatId}`);
        } catch (error) {
          logger.error(`TelegramHandler: Failed to send to chat ${chatId}: ${error.message}`);
          failedChats.push({ chatId, error: error.message });
        }
      }

      return {
        status: messageIds.length > 0 ? 'sent' : 'failed',
        messageIds,
        failedChats,
        totalAttempts: this.chatIds.length,
        successful: messageIds.length
      };
    } catch (error) {
      logger.error(`TelegramHandler send failed: ${error.message}`);
      return {
        status: 'failed',
        error: error.message
      };
    }
  }

  /**
   * Test Telegram connection
   * 
   * @returns {Promise<boolean>} True if connection successful
   */
  async test() {
    if (!this.initialized || !this.bot) {
      return false;
    }

    try {
      const me = await this.bot.getMe();
      logger.info(`TelegramHandler: Connection test successful - Bot: @${me.username}`);
      return true;
    } catch (error) {
      logger.error(`TelegramHandler: Connection test failed - ${error.message}`);
      return false;
    }
  }

  /**
   * Generate Telegram formatted message
   * 
   * @param {Object} alert - Alert object
   * @returns {string} Telegram message
   */
  generateTelegramMessage(alert) {
    const severityEmoji = {
      CRITICAL: '🔴',
      HIGH: '🟠',
      MEDIUM: '🟡',
      LOW: '🔵'
    };

    const emoji = severityEmoji[alert.severity] || '❓';
    const timestamp = new Date(alert.timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    let message = `${emoji} <b>${alert.severity}</b> Alert\n`;
    message += `<b>${alert.title}</b>\n\n`;
    message += `${alert.message}\n\n`;
    message += `<i>Time: ${timestamp}</i>\n`;

    if (alert.anomaly) {
      message += `\n<b>Anomaly Details:</b>\n`;
      message += `• <b>Endpoint:</b> <code>${alert.anomaly.endpoint}</code>\n`;
      message += `• <b>Score:</b> ${(alert.anomaly.anomaly_score * 100).toFixed(1)}%\n`;
      message += `• <b>Response Time:</b> ${alert.anomaly.response_time_ms}ms\n`;
      message += `• <b>Status Code:</b> ${alert.anomaly.status_code}\n`;

      if (alert.anomaly.trace_id) {
        message += `• <b>Trace ID:</b> <code>${alert.anomaly.trace_id}</code>\n`;
      }

      if (alert.anomaly.source_ip) {
        message += `• <b>Source IP:</b> <code>${alert.anomaly.source_ip}</code>\n`;
      }
    }

    message += `\n<i>From: PulseOps Monitoring</i>`;

    return message;
  }

  /**
   * Add chat ID
   * 
   * @param {number|string} chatId - Telegram chat ID
   */
  addChatId(chatId) {
    if (!this.chatIds.includes(chatId)) {
      this.chatIds.push(chatId);
      logger.info(`TelegramHandler: Added chat ${chatId}`);
    }
  }

  /**
   * Remove chat ID
   * 
   * @param {number|string} chatId - Telegram chat ID
   */
  removeChatId(chatId) {
    const index = this.chatIds.indexOf(chatId);
    if (index > -1) {
      this.chatIds.splice(index, 1);
      logger.info(`TelegramHandler: Removed chat ${chatId}`);
    }
  }

  /**
   * Get bot info
   * 
   * @returns {Promise<Object>} Bot information
   */
  async getBot() {
    if (!this.bot) return null;

    try {
      return await this.bot.getMe();
    } catch (error) {
      logger.error(`Failed to get bot info: ${error.message}`);
      return null;
    }
  }

  /**
   * Send message to specific chat (utility method)
   * 
   * @param {number|string} chatId - Chat ID
   * @param {string} text - Message text
   * @returns {Promise<Object>} Message result
   */
  async sendMessage(chatId, text) {
    if (!this.initialized || !this.bot) {
      throw new Error('TelegramHandler not initialized');
    }

    return this.bot.sendMessage(chatId, text, {
      parse_mode: this.parseMode,
      disable_web_page_preview: true
    });
  }

  /**
   * Get handler status
   * @returns {Object} Status info
   */
  getStatus() {
    return {
      ...super.getStatus(),
      chatIds: this.chatIds,
      initialized: this.initialized,
      chatCount: this.chatIds.length
    };
  }
}

module.exports = TelegramAlertHandler;
