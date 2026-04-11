import axios from 'axios';

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5000';
const ALERT_SERVICE_URL = process.env.ALERT_SERVICE_URL || 'http://localhost:3000';

const apiClient = axios.create({
  timeout: 5000,
});

// ML Service endpoints
export const mlAPI = {
  async getHealth() {
    try {
      const response = await apiClient.get(`${ML_SERVICE_URL}/health`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async predict(data) {
    try {
      const response = await apiClient.post(`${ML_SERVICE_URL}/predict`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async trainModel(data) {
    try {
      const response = await apiClient.post(`${ML_SERVICE_URL}/train`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async getMetrics() {
    try {
      const response = await apiClient.get(`${ML_SERVICE_URL}/metrics`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async getModelInfo() {
    try {
      const response = await apiClient.get(`${ML_SERVICE_URL}/model/info`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// Alert Service endpoints
export const alertAPI = {
  async getHealth() {
    try {
      const response = await apiClient.get(`${ALERT_SERVICE_URL}/api/health`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async getAlerts() {
    try {
      const response = await apiClient.get(`${ALERT_SERVICE_URL}/api/alerts`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async createAlert(alertData) {
    try {
      const response = await apiClient.post(`${ALERT_SERVICE_URL}/api/alerts`, alertData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async getWebhooks() {
    try {
      const response = await apiClient.get(`${ALERT_SERVICE_URL}/api/webhooks`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  async createWebhook(webhookData) {
    try {
      const response = await apiClient.post(`${ALERT_SERVICE_URL}/api/webhooks`, webhookData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// Utility function to check all services
export async function checkAllServices() {
  const results = {
    ml: null,
    alert: null,
    postgres: null,
    redis: null,
  };

  try {
    results.ml = await mlAPI.getHealth();
  } catch {
    results.ml = { status: 'error', message: 'ML Service unavailable' };
  }

  try {
    results.alert = await alertAPI.getHealth();
  } catch {
    results.alert = { status: 'error', message: 'Alert Service unavailable' };
  }

  return results;
}

export default apiClient;
