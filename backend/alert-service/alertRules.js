/**
 * Alert Rules Engine
 * 
 * Determines alert severity based on anomaly data
 * and decides which handlers to trigger
 */

const logger = require('./logger');

class AlertRulesEngine {
  constructor(config = {}) {
    this.config = config;
    this.rules = this.initializeRules(config.rules || {});
    this.severityThresholds = this.initializeSeverityThresholds(
      config.severityThresholds || {}
    );
  }

  /**
   * Initialize alert rules
   * 
   * @param {Object} rulesConfig - Rules configuration
   * @returns {Object} Initialized rules
   */
  initializeRules(rulesConfig) {
    return {
      // Response time rules
      responseTimeAnomaly: {
        enabled: rulesConfig.responseTimeAnomaly?.enabled !== false,
        threshold: rulesConfig.responseTimeAnomaly?.threshold || 5000, // ms
        severity: rulesConfig.responseTimeAnomaly?.severity || 'HIGH'
      },

      // HTTP error rules
      httpErrorSpike: {
        enabled: rulesConfig.httpErrorSpike?.enabled !== false,
        errorRateThreshold: rulesConfig.httpErrorSpike?.errorRateThreshold || 0.1, // 10%
        severity: rulesConfig.httpErrorSpike?.severity || 'CRITICAL'
      },

      // Server error rules
      serverErrorDetection: {
        enabled: rulesConfig.serverErrorDetection?.enabled !== false,
        severity: rulesConfig.serverErrorDetection?.severity || 'CRITICAL'
      },

      // Anomaly score rules
      anomalyScore: {
        enabled: rulesConfig.anomalyScore?.enabled !== false,
        criticalThreshold: rulesConfig.anomalyScore?.criticalThreshold || 0.9, // 90%
        highThreshold: rulesConfig.anomalyScore?.highThreshold || 0.75, // 75%
        mediumThreshold: rulesConfig.anomalyScore?.mediumThreshold || 0.5 // 50%
      },

      // Request size anomalies
      requestSizeAnomaly: {
        enabled: rulesConfig.requestSizeAnomaly?.enabled !== false,
        threshold: rulesConfig.requestSizeAnomaly?.threshold || 10000000, // 10MB
        severity: rulesConfig.requestSizeAnomaly?.severity || 'MEDIUM'
      },

      // Response size anomalies
      responseSizeAnomaly: {
        enabled: rulesConfig.responseSizeAnomaly?.enabled !== false,
        threshold: rulesConfig.responseSizeAnomaly?.threshold || 50000000, // 50MB
        severity: rulesConfig.responseSizeAnomaly?.severity || 'HIGH'
      }
    };
  }

  /**
   * Initialize severity thresholds
   * 
   * @param {Object} config - Threshold configuration
   * @returns {Object} Initialized thresholds
   */
  initializeSeverityThresholds(config) {
    return {
      CRITICAL: {
        handlers: config.CRITICAL?.handlers || ['email', 'telegram'],
        escalationMinutes: config.CRITICAL?.escalationMinutes || 5,
        maxAlertsPerMinute: config.CRITICAL?.maxAlertsPerMinute || 100
      },
      HIGH: {
        handlers: config.HIGH?.handlers || ['email', 'telegram'],
        escalationMinutes: config.HIGH?.escalationMinutes || 15,
        maxAlertsPerMinute: config.HIGH?.maxAlertsPerMinute || 50
      },
      MEDIUM: {
        handlers: config.MEDIUM?.handlers || ['telegram'],
        escalationMinutes: config.MEDIUM?.escalationMinutes || 30,
        maxAlertsPerMinute: config.MEDIUM?.maxAlertsPerMinute || 10
      },
      LOW: {
        handlers: config.LOW?.handlers || ['telegram'],
        escalationMinutes: config.LOW?.escalationMinutes || 60,
        maxAlertsPerMinute: config.LOW?.maxAlertsPerMinute || 5
      }
    };
  }

  /**
   * Evaluate prediction and generate alert if needed
   * 
   * @param {Object} prediction - ML service prediction
   * @returns {Object|null} Alert object or null if no alert
   */
  evaluatePrediction(prediction) {
    if (!prediction.is_anomaly) {
      return null; // No anomaly, no alert
    }

    const { anomaly_score, response_time_ms, status_code, response_size_bytes } = prediction;

    let severity = 'LOW';
    const reasons = [];

    // Check anomaly score
    if (this.rules.anomalyScore.enabled) {
      if (anomaly_score >= this.rules.anomalyScore.criticalThreshold) {
        severity = 'CRITICAL';
        reasons.push(`Very high anomaly score: ${(anomaly_score * 100).toFixed(1)}%`);
      } else if (anomaly_score >= this.rules.anomalyScore.highThreshold) {
        if (severity !== 'CRITICAL') severity = 'HIGH';
        reasons.push(`High anomaly score: ${(anomaly_score * 100).toFixed(1)}%`);
      } else if (anomaly_score >= this.rules.anomalyScore.mediumThreshold) {
        if (severity === 'LOW') severity = 'MEDIUM';
        reasons.push(`Moderate anomaly score: ${(anomaly_score * 100).toFixed(1)}%`);
      }
    }

    // Check response time
    if (this.rules.responseTimeAnomaly.enabled && response_time_ms) {
      if (response_time_ms > this.rules.responseTimeAnomaly.threshold) {
        const rule = this.rules.responseTimeAnomaly;
        severity = this.elevateSeverity(severity, rule.severity);
        reasons.push(`Excessive response time: ${response_time_ms}ms`);
      }
    }

    // Check server errors (5xx)
    if (this.rules.serverErrorDetection.enabled && status_code >= 500) {
      const rule = this.rules.serverErrorDetection;
      severity = this.elevateSeverity(severity, rule.severity);
      reasons.push(`Server error detected: ${status_code}`);
    }

    // Check HTTP errors (4xx/5xx)
    if (this.rules.httpErrorSpike.enabled && status_code >= 400) {
      const rule = this.rules.httpErrorSpike;
      severity = this.elevateSeverity(severity, rule.severity);
      reasons.push(`HTTP error detected: ${status_code}`);
    }

    // Check response size
    if (this.rules.responseSizeAnomaly.enabled && response_size_bytes) {
      if (response_size_bytes > this.rules.responseSizeAnomaly.threshold) {
        const rule = this.rules.responseSizeAnomaly;
        severity = this.elevateSeverity(severity, rule.severity);
        reasons.push(`Large response size: ${(response_size_bytes / 1000000).toFixed(1)}MB`);
      }
    }

    // Check request size
    if (this.rules.requestSizeAnomaly.enabled && prediction.request_size_bytes) {
      if (prediction.request_size_bytes > this.rules.requestSizeAnomaly.threshold) {
        const rule = this.rules.requestSizeAnomaly;
        severity = this.elevateSeverity(severity, rule.severity);
        reasons.push(`Large request size: ${(prediction.request_size_bytes / 1000000).toFixed(1)}MB`);
      }
    }

    return {
      severity,
      title: `Anomaly Detected: ${prediction.endpoint}`,
      message: reasons.join(' | '),
      timestamp: new Date().toISOString(),
      anomaly: prediction,
      handlers: this.severityThresholds[severity].handlers,
      escalationMinutes: this.severityThresholds[severity].escalationMinutes
    };
  }

  /**
   * Elevate severity to higher level if needed
   * 
   * @param {string} current - Current severity
   * @param {string} newSeverity - New severity candidate
   * @returns {string} Final severity
   */
  elevateSeverity(current, newSeverity) {
    const severityOrder = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const currentIndex = severityOrder.indexOf(current);
    const newIndex = severityOrder.indexOf(newSeverity);

    return newIndex > currentIndex ? newSeverity : current;
  }

  /**
   * Check if alert should be throttled
   * 
   * @param {string} severity - Alert severity
   * @param {Array} recentAlerts - Recent alerts array
   * @returns {boolean} True if alert should be sent
   */
  shouldThrottle(severity, recentAlerts = []) {
    const config = this.severityThresholds[severity] || this.severityThresholds.LOW;
    const maxAlerts = config.maxAlertsPerMinute;

    // Filter alerts from last minute
    const oneMinuteAgo = Date.now() - 60000;
    const recentCount = recentAlerts.filter(
      alert => new Date(alert.timestamp).getTime() > oneMinuteAgo
    ).length;

    if (recentCount >= maxAlerts) {
      logger.warn(
        `Alert throttled: ${severity} severity has ${recentCount}/${maxAlerts} alerts in last minute`
      );
      return true;
    }

    return false;
  }

  /**
   * Get alert statistics
   * 
   * @returns {Object} Statistics
   */
  getStats() {
    return {
      rules: Object.keys(this.rules).reduce((acc, key) => {
        acc[key] = {
          enabled: this.rules[key].enabled,
          severity: this.rules[key].severity || 'VARIES'
        };
        return acc;
      }, {}),
      severityLevels: Object.keys(this.severityThresholds).map(severity => ({
        level: severity,
        handlers: this.severityThresholds[severity].handlers,
        escalationMinutes: this.severityThresholds[severity].escalationMinutes,
        maxAlertsPerMinute: this.severityThresholds[severity].maxAlertsPerMinute
      }))
    };
  }
}

module.exports = AlertRulesEngine;
