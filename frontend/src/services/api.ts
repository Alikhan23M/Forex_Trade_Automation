import { CurrencyPair, Trade, ScheduledTrade, Strategy, AISignal, AccountBalance, RiskSettings } from '@/types/trading';

const API_BASE_URL = 'http://localhost:3002/api';

interface ApiError {
  success: false;
  message: string;
  error?: string;
  stack?: string;
}

interface ApiResponse<T> {
  success: true;
  data: T;
  message?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('authToken', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('authToken');
  }

  getHeaders() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T> | ApiError> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'Request failed',
          error: data.error,
          stack: data.stack
        };
      }

      return data;
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Network error'
      };
    }
  }

  // Auth endpoints
  async register(email: string, password: string, name: string) {
    return this.request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name })
    });
  }

  async login(email: string, password: string) {
    const response = await this.request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    if (response.success) {
      this.setToken(response.data.token);
    }

    return response;
  }

  async logout() {
    const response = await this.request('/auth/logout', {
      method: 'POST'
    });
    
    this.clearToken();
    return response;
  }

  async getCurrentUser() {
    return this.request<any>('/auth/me');
  }

  // Market data endpoints
  async getCurrencyPairs() {
    return this.request<string[]>('/market/pairs');
  }

  async getCurrentPrices(pairs: string[]) {
    return this.request<any[]>('/market/prices', {
      method: 'POST',
      body: JSON.stringify({ pairs })
    });
  }

  async getCachedPrices() {
    return this.request<any[]>('/market/prices/cached');
  }

  async getCandleData(pair: string, granularity?: string, count?: number) {
    const params = new URLSearchParams();
    if (granularity) params.append('granularity', granularity);
    if (count) params.append('count', count.toString());
    
    return this.request<any[]>(`/market/candles/${pair}?${params}`);
  }

  async startPriceStreaming(pairs: string[], interval?: number) {
    return this.request('/market/streaming/start', {
      method: 'POST',
      body: JSON.stringify({ pairs, interval })
    });
  }

  async stopPriceStreaming() {
    return this.request('/market/streaming/stop', {
      method: 'POST'
    });
  }

  // Trade endpoints
  async getOpenTrades() {
    return this.request<Trade[]>('/trades');
  }

  async executeTrade(pair: string, type: 'BUY' | 'SELL', amount: number, stopLoss?: number, takeProfit?: number) {
    // First get user's accounts to get account ID
    const accountsResponse = await this.request<any[]>('/accounts');
    
    if (!accountsResponse.success || accountsResponse.data.length === 0) {
      throw new Error('No accounts found. Please connect an account first.');
    }
    
    const accountId = accountsResponse.data[0].id;
    
    return this.request<Trade>('/trades', {
      method: 'POST',
      body: JSON.stringify({ 
        pair, 
        type, 
        amount, 
        stopLoss, 
        takeProfit,
        accountId
      })
    });
  }

  async closeTrade(tradeId: string) {
    return this.request<Trade>(`/trades/${tradeId}`, {
      method: 'DELETE'
    });
  }

  async getTradeHistory(limit?: number) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    
    return this.request<Trade[]>(`/trades/history?${params}`);
  }

  // Scheduled trades endpoints
  async getScheduledTrades() {
    return this.request<ScheduledTrade[]>('/scheduled');
  }

  async createScheduledTrade(
    pair: string,
    type: 'BUY' | 'SELL',
    amount: number,
    executionTime?: Date,
    conditions?: any[],
    stopLoss?: number,
    takeProfit?: number
  ) {
    return this.request<ScheduledTrade>('/scheduled', {
      method: 'POST',
      body: JSON.stringify({ pair, type, amount, executionTime, conditions, stopLoss, takeProfit })
    });
  }

  async scheduleTrade(
    pair: string,
    type: 'BUY' | 'SELL',
    amount: number,
    executionTime?: Date,
    conditions?: any[],
    stopLoss?: number,
    takeProfit?: number
  ) {
    // First get user's accounts to get account ID
    const accountsResponse = await this.request<any[]>('/accounts');
    
    if (!accountsResponse.success || accountsResponse.data.length === 0) {
      throw new Error('No accounts found. Please connect an account first.');
    }
    
    const accountId = accountsResponse.data[0].id;
    
    return this.request<ScheduledTrade>('/scheduled', {
      method: 'POST',
      body: JSON.stringify({ 
        pair, 
        type, 
        amount, 
        executionTime, 
        conditions, 
        stopLoss, 
        takeProfit,
        accountId
      })
    });
  }

  async toggleScheduledTrade(tradeId: string, enabled: boolean) {
    return this.request<ScheduledTrade>(`/scheduled/${tradeId}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ enabled })
    });
  }

  async deleteScheduledTrade(tradeId: string) {
    return this.request(`/scheduled/${tradeId}`, {
      method: 'DELETE'
    });
  }

  // Account endpoints
  async getAccounts() {
    return this.request<any[]>('/accounts');
  }

  async connectAccount(broker: string, accountId: string, apiKey: string, environment: string) {
    return this.request<any>('/accounts', {
      method: 'POST',
      body: JSON.stringify({ broker, accountId, apiKey, environment })
    });
  }

  async getAccountBalance(accountId: string) {
    return this.request<AccountBalance>(`/accounts/${accountId}/balance`);
  }

  // Strategy endpoints
  async getStrategies() {
    return this.request<Strategy[]>('/strategies');
  }

  async createStrategy(
    name: string,
    description: string,
    pairs: string[],
    indicators: any[],
    riskPerTrade: number,
    maxDailyLoss: number
  ) {
    return this.request<Strategy>('/strategies', {
      method: 'POST',
      body: JSON.stringify({ name, description, pairs, indicators, riskPerTrade, maxDailyLoss })
    });
  }

  async toggleStrategy(strategyId: string, enabled: boolean) {
    return this.request<Strategy>(`/strategies/${strategyId}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ enabled })
    });
  }

  // Risk settings endpoints
  async getRiskSettings() {
    return this.request<RiskSettings>('/users/risk-settings');
  }

  async updateRiskSettings(settings: Partial<RiskSettings>) {
    return this.request<RiskSettings>('/users/risk-settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  }

  // AI Signals endpoints
  async getAISignals() {
    return this.request<AISignal[]>('/signals');
  }

  async getAISignal(pair: string) {
    return this.request<AISignal>(`/signals/${pair}`);
  }
}

// Create singleton instance
export const apiClient = new ApiClient();

// Initialize token from localStorage
const savedToken = localStorage.getItem('authToken');
if (savedToken) {
  apiClient.setToken(savedToken);
}