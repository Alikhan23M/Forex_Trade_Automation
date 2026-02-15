import { OANDAService, createOANDAService } from './oanda.service';
import { prisma } from '../server';
import { AppError } from '../middleware/errorHandler';
import { io } from '../server';

interface MarketPrice {
  pair: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: Date;
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface PriceUpdate {
  pair: string;
  bid: number;
  ask: number;
  timestamp: Date;
}

export class MarketDataService {
  private oandaService: OANDAService | null = null;
  private priceCache: Map<string, MarketPrice> = new Map();
  private updateInterval: NodeJS.Timeout | null = null;
  private isStreaming = false;

  constructor() {
    // Initialize with environment variables if available, but only if they're not placeholders
    const apiKey = process.env.OANDA_API_KEY;
    const accountId = process.env.OANDA_ACCOUNT_ID;
    const environment = process.env.OANDA_ENVIRONMENT as 'practice' | 'live' || 'practice';

    if (apiKey && accountId && !accountId.includes('here')) {  // Check if not placeholder
      this.oandaService = createOANDAService(apiKey, accountId, environment);
    }
  }

  // Initialize OANDA connection with user credentials
  async initializeConnection(userId: string, accountId: string): Promise<boolean> {
    try {
      const account = await prisma.account.findFirst({
        where: {
          userId,
          id: accountId,
          status: 'active'
        }
      });

      if (!account) {
        throw new AppError('Account not found or inactive', 404);
      }

      this.oandaService = createOANDAService(
        account.apiKey,
        account.accountId,
        account.environment as 'practice' | 'live'
      );

      const isValid = await this.oandaService.validateConnection();
      
      if (isValid) {
        // Update account status
        await prisma.account.update({
          where: { id: accountId },
          data: { status: 'active' }
        });
        
        return true;
      } else {
        await prisma.account.update({
          where: { id: accountId },
          data: { status: 'disconnected' }
        });
        return false;
      }
    } catch (error) {
      await prisma.account.update({
        where: { id: accountId },
        data: { status: 'disconnected' }
      });
      throw error;
    }
  }

  // Get current prices for currency pairs
  async getCurrentPrices(pairs: string[]): Promise<MarketPrice[]> {
    if (!this.oandaService || !this.isValidOandaService()) {
      // Return mock data if no OANDA connection
      return this.generateMockPrices(pairs);
    }

    try {
      const prices = await this.oandaService.getPrices(pairs);
      const marketPrices: MarketPrice[] = [];

      for (const price of prices) {
        const bid = parseFloat(price.bids[0].price);
        const ask = parseFloat(price.asks[0].price);
        
        const marketPrice: MarketPrice = {
          pair: price.instrument,
          bid,
          ask,
          spread: ask - bid,
          timestamp: new Date(price.time)
        };

        // Cache the price
        this.priceCache.set(price.instrument, marketPrice);
        marketPrices.push(marketPrice);

        // Emit real-time update via Socket.IO
        io.emit('priceUpdate', marketPrice);
      }

      return marketPrices;
    } catch (error) {
      // Fallback to mock data on error
      console.error('OANDA API error, using mock data:', error);
      return this.generateMockPrices(pairs);
    }
  }

  // Get historical candle data
  async getCandleData(
    pair: string,
    granularity: string = 'M1',
    count: number = 100
  ): Promise<CandleData[]> {
    if (!this.oandaService) {
      return this.generateMockCandles(pair, count);
    }

    try {
      const candles = await this.oandaService.getCandles(pair, granularity, count);
      
      return candles.map(candle => ({
        time: new Date(candle.time).getTime(),
        open: parseFloat(candle.mid.o),
        high: parseFloat(candle.mid.h),
        low: parseFloat(candle.mid.l),
        close: parseFloat(candle.mid.c),
        volume: candle.volume
      }));
    } catch (error) {
      console.error('OANDA API error, using mock candles:', error);
      return this.generateMockCandles(pair, count);
    }
  }

  // Start real-time price streaming
  async startPriceStreaming(pairs: string[], interval: number = 5000): Promise<void> {
    if (this.isStreaming) {
      return;
    }

    this.isStreaming = true;
    
    const updatePrices = async () => {
      try {
        await this.getCurrentPrices(pairs);
      } catch (error) {
        console.error('Error in price streaming:', error);
      }
    };

    // Initial update
    await updatePrices();
    
    // Set up interval
    this.updateInterval = setInterval(updatePrices, interval);
  }

  // Stop real-time price streaming
  stopPriceStreaming(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.isStreaming = false;
  }

  // Get cached price for a pair
  getCachedPrice(pair: string): MarketPrice | null {
    return this.priceCache.get(pair) || null;
  }

  // Get all cached prices
  getAllCachedPrices(): MarketPrice[] {
    return Array.from(this.priceCache.values());
  }

  // Generate mock prices for development/testing
  private generateMockPrices(pairs: string[]): MarketPrice[] {
    const mockPrices: MarketPrice[] = [];
    const baseTime = new Date();

    for (const pair of pairs) {
      // Generate realistic mock prices based on pair
      let baseRate: number;
      let spread: number;

      if (pair.includes('JPY')) {
        baseRate = 100 + Math.random() * 50; // JPY pairs around 100-150
        spread = 0.01 + Math.random() * 0.02; // 1-3 pips
      } else {
        baseRate = 0.8 + Math.random() * 0.8; // Other pairs around 0.8-1.6
        spread = 0.0001 + Math.random() * 0.0002; // 1-3 pips
      }

      // Add some random movement
      const change = (Math.random() - 0.5) * 0.001;
      baseRate += change;

      const bid = parseFloat(baseRate.toFixed(5));
      const ask = parseFloat((baseRate + spread).toFixed(5));

      const marketPrice: MarketPrice = {
        pair,
        bid,
        ask,
        spread: ask - bid,
        timestamp: baseTime
      };

      this.priceCache.set(pair, marketPrice);
      mockPrices.push(marketPrice);
    }

    return mockPrices;
  }

  // Generate mock candle data
  private generateMockCandles(pair: string, count: number): CandleData[] {
    const candles: CandleData[] = [];
    const now = Date.now();
    const interval = 60000; // 1 minute intervals

    let price = pair.includes('JPY') ? 120 + Math.random() * 20 : 1.2 + Math.random() * 0.4;

    for (let i = count - 1; i >= 0; i--) {
      const time = now - (i * interval);
      
      // Generate OHLC data with some volatility
      const volatility = 0.0005 + Math.random() * 0.001;
      const direction = Math.random() > 0.5 ? 1 : -1;
      
      const open = price;
      const close = price + (direction * volatility * (0.5 + Math.random()));
      const high = Math.max(open, close) + (volatility * Math.random() * 0.5);
      const low = Math.min(open, close) - (volatility * Math.random() * 0.5);
      const volume = Math.floor(1000 + Math.random() * 9000);
      
      candles.push({
        time,
        open: parseFloat(open.toFixed(5)),
        high: parseFloat(high.toFixed(5)),
        low: parseFloat(low.toFixed(5)),
        close: parseFloat(close.toFixed(5)),
        volume
      });
      
      price = close;
    }

    return candles;
  }

  // Get available currency pairs
  async getAvailablePairs(): Promise<string[]> {
    if (!this.oandaService || !this.isValidOandaService()) {
      // Return common forex pairs for mock mode
      return [
        'EUR_USD', 'GBP_USD', 'USD_JPY', 'USD_CHF', 
        'AUD_USD', 'USD_CAD', 'NZD_USD', 'EUR_GBP',
        'EUR_JPY', 'GBP_JPY', 'AUD_JPY', 'NZD_JPY'
      ];
    }

    try {
      const instruments = await this.oandaService.getInstruments();
      return instruments.map((instrument: any) => instrument.name);
    } catch (error) {
      console.error('Error fetching instruments:', error);
      // Return mock data directly to avoid recursion
      return [
        'EUR_USD', 'GBP_USD', 'USD_JPY', 'USD_CHF', 
        'AUD_USD', 'USD_CAD', 'NZD_USD', 'EUR_GBP',
        'EUR_JPY', 'GBP_JPY', 'AUD_JPY', 'NZD_JPY'
      ];
    }
  }

  // Validate if service is ready
  isReady(): boolean {
    return this.oandaService !== null;
  }

  // Helper method to check if OANDA service has valid credentials
  private isValidOandaService(): boolean {
    if (!this.oandaService) return false;
    
    // Check if the account ID is a placeholder
    const accountId = (this.oandaService as any).accountId;
    return accountId && !accountId.includes('here');
  }
}

// Export singleton instance
export const marketDataService = new MarketDataService();