// Core trading types for ForexFlow

export type OrderType = 'BUY' | 'SELL';
export type OrderStatus = 'pending' | 'scheduled' | 'executed' | 'cancelled' | 'failed';
export type StrategyStatus = 'active' | 'paused' | 'stopped';
export type SignalAction = 'BUY' | 'SELL' | 'HOLD';

export interface CurrencyPair {
  id: string;
  symbol: string;
  name: string;
  baseRate: number;
  change24h: number;
  spread: number;
}

export interface Trade {
  id: string;
  pair: string;
  type: OrderType;
  amount: number;
  entryPrice: number;
  currentPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  status: OrderStatus;
  openedAt: Date;
  closedAt?: Date;
  profit?: number;
}

export interface ScheduledTrade {
  id: string;
  pair: string;
  type: OrderType;
  amount: number;
  executionTime?: Date;
  conditions?: TradeCondition[];
  stopLoss?: number;
  takeProfit?: number;
  enabled: boolean;
  createdAt: Date;
}

export interface TradeCondition {
  indicator: 'RSI' | 'MACD' | 'EMA';
  operator: 'above' | 'below' | 'crosses_above' | 'crosses_below';
  value: number;
  period?: number;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  status: StrategyStatus;
  pairs: string[];
  indicators: IndicatorConfig[];
  riskPerTrade: number;
  maxDailyLoss: number;
  tradesExecuted: number;
  profitLoss: number;
  winRate: number;
  createdAt: Date;
}

export interface IndicatorConfig {
  type: 'RSI' | 'MACD' | 'EMA';
  params: Record<string, number>;
  buyCondition?: string;
  sellCondition?: string;
}

export interface AISignal {
  id: string;
  pair: string;
  action: SignalAction;
  confidence: number;
  reasoning: string;
  suggestedStopLoss?: number;
  suggestedTakeProfit?: number;
  timeframe: string;
  createdAt: Date;
}

export interface AccountBalance {
  total: number;
  available: number;
  margin: number;
  unrealizedPnL: number;
  currency: string;
}

export interface RiskSettings {
  maxRiskPerTrade: number;
  maxDailyLoss: number;
  maxOpenTrades: number;
  emergencyStopEnabled: boolean;
}

export interface MarketData {
  pair: string;
  price: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  timestamp: Date;
}
