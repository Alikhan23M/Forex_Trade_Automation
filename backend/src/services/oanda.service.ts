import axios from 'axios';
import { prisma } from '../server';
import { AppError } from '../middleware/errorHandler';

interface OANDAAccountInfo {
  accountId: string;
  currency: string;
  balance: number;
  marginAvailable: number;
  marginUsed: number;
  unrealizedPL: number;
}

interface OANDAPrice {
  instrument: string;
  time: string;
  bids: Array<{ price: string; liquidity: number }>;
  asks: Array<{ price: string; liquidity: number }>;
  closeoutBid: string;
  closeoutAsk: string;
}

interface OANDACandle {
  time: string;
  bid: {
    o: string;
    h: string;
    l: string;
    c: string;
  };
  ask: {
    o: string;
    h: string;
    l: string;
    c: string;
  };
  mid: {
    o: string;
    h: string;
    l: string;
    c: string;
  };
  volume: number;
  complete: boolean;
}

interface OANDATradeOrder {
  order: {
    units: string;
    instrument: string;
    timeInForce: 'FOK' | 'GTC' | 'IOC';
    type: 'MARKET' | 'LIMIT' | 'STOP' | 'MARKET_IF_TOUCHED';
    positionFill: 'DEFAULT';
    stopLossOnFill?: {
      price: string;
    };
    takeProfitOnFill?: {
      price: string;
    };
  };
}

interface OANDAOrderResponse {
  orderCreateTransaction: {
    id: string;
    type: string;
    instrument: string;
    units: string;
    timeInForce: string;
    priceBound: string;
    positionFill: string;
    reason: string;
    accountID: string;
    userID: number;
    batchID: string;
    requestID: string;
  };
  orderFillTransaction: {
    id: string;
    type: string;
    instrument: string;
    units: string;
    price: string;
    accountBalance: string;
    accountID: string;
    userID: number;
    batchID: string;
    requestID: string;
  };
  lastTransactionID: string;
}

export class OANDAService {
  private api: ReturnType<typeof axios.create>;
  private accountId: string;
  private environment: 'practice' | 'live';

  constructor(apiKey: string, accountId: string, environment: 'practice' | 'live' = 'practice') {
    this.accountId = accountId;
    this.environment = environment;
    
    const baseURL = environment === 'practice' 
      ? 'https://api-fxpractice.oanda.com/v3' 
      : 'https://api-fxtrade.oanda.com/v3';

    this.api = axios.create({
      baseURL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response: any) => response,
      (error: any) => {
        if (error.response) {
          const status = error.response.status;
          const data = error.response.data;
          
          if (status === 400) {
            throw new AppError(`Bad Request: ${data.errorMessage || 'Invalid request'}`, 400);
          } else if (status === 401) {
            throw new AppError('Unauthorized: Invalid API key', 401);
          } else if (status === 404) {
            throw new AppError('Not Found: Resource not found', 404);
          } else if (status === 429) {
            throw new AppError('Rate Limit Exceeded', 429);
          } else {
            throw new AppError(`OANDA API Error: ${data.errorMessage || 'Unknown error'}`, status);
          }
        }
        throw new AppError('Network error connecting to OANDA API', 500);
      }
    );
  }

  // Get account information
  async getAccountInfo(): Promise<OANDAAccountInfo> {
    try {
      console.log('Getting account info for account ID:', this.accountId);
      const response = await this.api.get(`/accounts/${this.accountId}`);
      console.log('Account info response:', response.data);
      const account = (response.data as any).account;
      
      return {
        accountId: account.id,
        currency: account.currency,
        balance: parseFloat(account.balance),
        marginAvailable: parseFloat(account.marginAvailable),
        marginUsed: parseFloat(account.marginUsed),
        unrealizedPL: parseFloat(account.unrealizedPL)
      };
    } catch (error) {
      console.log('Error in getAccountInfo:', error);
      throw error;
    }
  }

  // Get current prices for instruments
  async getPrices(instruments: string[]): Promise<OANDAPrice[]> {
    try {
      const response = await this.api.get(`/accounts/${this.accountId}/pricing`, {
        params: {
          instruments: instruments.join(',')
        }
      });
      
      return (response.data as any).prices;
    } catch (error) {
      throw error;
    }
  }

  // Get historical candle data
  async getCandles(
    instrument: string,
    granularity: string = 'M1',
    count: number = 500
  ): Promise<OANDACandle[]> {
    try {
      const response = await this.api.get(`/instruments/${instrument}/candles`, {
        params: {
          granularity,
          count,
          price: 'M' // Midpoint prices
        }
      });
      
      return (response.data as any).candles;
    } catch (error) {
      throw error;
    }
  }

  // Place a market order
  async placeMarketOrder(
    instrument: string,
    units: number,
    stopLoss?: number,
    takeProfit?: number
  ): Promise<OANDAOrderResponse> {
    try {
      console.log('Placing order with parameters:', { instrument, units, stopLoss, takeProfit });
      
      // Validate units before placing order
      if (Math.abs(units) < 1) {
        console.error('Invalid units - must be at least 1:', units);
        throw new AppError('Minimum trade size is 1 unit', 400);
      }
      
      if (Math.abs(units) > 10000000) {  // OANDA has maximum order size limits
        console.error('Units exceed maximum allowed:', units);
        throw new AppError('Order size exceeds maximum allowed limit', 400);
      }
      
      const order: OANDATradeOrder = {
        order: {
          units: units.toString(),
          instrument,
          timeInForce: 'FOK',
          type: 'MARKET',
          positionFill: 'DEFAULT'
        }
      };

      // Add stop loss if provided
      if (stopLoss != null) {  // Check for both null and undefined
        console.log('Adding stop loss:', stopLoss);
        order.order.stopLossOnFill = {
          price: stopLoss.toString()
        };
      }

      // Add take profit if provided
      if (takeProfit != null) {  // Check for both null and undefined
        console.log('Adding take profit:', takeProfit);
        order.order.takeProfitOnFill = {
          price: takeProfit.toString()
        };
      }
      
      console.log('Final order payload:', JSON.stringify(order, null, 2));
      console.log('Placing order for account ID:', this.accountId);
      
      const response = await this.api.post(`/accounts/${this.accountId}/orders`, order);
      console.log('Order response received:', response.data);
      return response.data as OANDAOrderResponse;
    } catch (error) {
      console.log('Error placing order:', error);
      throw error;
    }
  }

  // Get open trades
  async getOpenTrades() {
    try {
      const response = await this.api.get(`/accounts/${this.accountId}/openTrades`);
      return (response.data as any).trades;
    } catch (error) {
      throw error;
    }
  }

  // Close a trade
  async closeTrade(tradeId: string) {
    try {
      const response = await this.api.put(`/accounts/${this.accountId}/trades/${tradeId}/close`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // Get account summary
  async getAccountSummary() {
    try {
      const response = await this.api.get(`/accounts/${this.accountId}/summary`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // Get list of available instruments
  async getInstruments() {
    try {
      const response = await this.api.get(`/accounts/${this.accountId}/instruments`);
      return (response.data as any).instruments;
    } catch (error) {
      throw error;
    }
  }

  // Validate connection
  async validateConnection(): Promise<boolean> {
    try {
      console.log('Validating connection for account:', this.accountId);
      await this.getAccountInfo();
      console.log('Connection validation successful');
      return true;
    } catch (error) {
      console.log('Connection validation failed:', error);
      return false;
    }
  }
}

// Factory function to create OANDA service instances
export function createOANDAService(apiKey: string, accountId: string, environment: 'practice' | 'live' = 'practice') {
  return new OANDAService(apiKey, accountId, environment);
}