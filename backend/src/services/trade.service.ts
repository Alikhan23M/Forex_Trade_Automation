import { prisma } from '../server';
import { OANDAService, createOANDAService } from './oanda.service';
import { marketDataService } from './market.service';
import { AppError } from '../middleware/errorHandler';
import { io } from '../server';

interface TradeExecutionResult {
  success: boolean;
  tradeId?: string;
  orderId?: string;
  message: string;
  executedAt: Date;
  status?: string;
}

interface RiskCheckResult {
  approved: boolean;
  message: string;
  riskAmount?: number;
}

export class TradeExecutionService {
  private oandaService: OANDAService | null = null;

  constructor() {
    // Initialize with environment variables if available, but only if they're not placeholders
    const apiKey = process.env.OANDA_API_KEY;
    const accountId = process.env.OANDA_ACCOUNT_ID;
    const environment = process.env.OANDA_ENVIRONMENT as 'practice' | 'live' || 'practice';

    if (apiKey && accountId && !accountId.includes('here')) {  // Check if not placeholder
      this.oandaService = createOANDAService(apiKey, accountId, environment);
    }
  }

  // Initialize connection with user account
  async initializeConnection(userId: string, accountId: string): Promise<boolean> {
    try {
      // the account id is the id in the user record find the account and use its .accoundId to connect
      
      console.log('For user ID:', userId);
      const account = await prisma.account.findFirst({
        where: {
          userId,
          id: accountId,
          status: 'active'
        }
      });
       
      console.log('Found account:', account);
      
      if (account) {
        console.log('Account ID (OANDA):', account.accountId);
        console.log('API Key present:', !!account.apiKey);
        console.log('Environment:', account.environment);
      }

      if (!account) {
        throw new AppError('Account not found or inactive', 404);
      }

      // Create a fresh OANDA service instance for this user's account
      this.oandaService = createOANDAService(
        account.apiKey,
        account.accountId,
        account.environment as 'practice' | 'live'
      );

      console.log('Created OANDA service with account ID:', account.accountId);
      const isValid = await this.oandaService.validateConnection();
      console.log('Connection validation result:', isValid);
      return isValid;
    } catch (error) {
      console.log("Here is the error",error);
      throw error;
    }
  }

  // Execute a market trade
  async executeMarketTrade(
    userId: string,
    accountId: string,
    pair: string,
    type: 'BUY' | 'SELL',
    amount: number,
    stopLoss?: number,
    takeProfit?: number
  ): Promise<TradeExecutionResult> {
    try {
      console.log('Received account id in executeMarketTrade:', accountId);
      
      // Always re-initialize connection for each trade to ensure correct account
      const initialized = await this.initializeConnection(userId, accountId);
      if (!initialized) {
        throw new AppError('Failed to connect to trading account', 500);
      }

      // Perform risk checks
      const riskCheck = await this.performRiskCheck(userId, accountId, pair, amount);
      if (!riskCheck.approved) {
        throw new AppError(`Risk check failed: ${riskCheck.message}`, 400);
      }

      // Get current market price for proper order execution
      const prices = await marketDataService.getCurrentPrices([pair]);
      const currentPrice = prices[0];
      
      if (!currentPrice) {
        throw new AppError('Unable to get current market price', 500);
      }

      // Calculate units (OANDA uses units, not monetary amount)
      const units = this.calculateUnits(pair, amount, type, currentPrice);

      // Place the order
      const orderResponse = await this.oandaService!.placeMarketOrder(
        pair.replace('_', '/'), // OANDA uses EUR/USD format
        units,
        stopLoss,
        takeProfit
      );

      // Determine the actual trade status based on OANDA response
      let tradeStatus = 'executed'; // Default assumption
      let tradeEntryPrice = type === 'BUY' ? currentPrice.ask : currentPrice.bid;
      let executionOrderId = orderResponse.orderCreateTransaction.id;
      
      // Check if the order was filled immediately
      if (orderResponse.orderFillTransaction) {
        tradeEntryPrice = parseFloat(orderResponse.orderFillTransaction.price);
      } else {
        // If not filled immediately, it might be a pending order
        tradeStatus = 'pending';
      }

      // Save trade to database
      const trade = await prisma.trade.create({
        data: {
          userId,
          accountId,
          pair,
          type,
          amount,
          entryPrice: tradeEntryPrice,
          stopLoss,
          takeProfit,
          status: tradeStatus,
          oandaOrderId: executionOrderId, // Store OANDA's order ID for tracking
          openedAt: new Date()
        }
      });

      // Log execution
      await prisma.tradeExecutionLog.create({
        data: {
          tradeId: trade.id,
          userId,
          accountId,
          pair,
          type,
          amount,
          price: tradeEntryPrice,
          status: 'success',
          message: `Order executed successfully. Order ID: ${executionOrderId}`
        }
      });

      // Emit real-time update
      io.to(`user-${userId}`).emit('tradeExecuted', {
        tradeId: trade.id,
        pair,
        type,
        amount,
        price: tradeEntryPrice,
        status: tradeStatus,
        timestamp: new Date()
      });

      return {
        success: true,
        tradeId: trade.id,
        orderId: executionOrderId,
        message: 'Trade executed successfully',
        executedAt: new Date(),
        status: tradeStatus
      };

    } catch (error) {
      // Log failed execution
      await prisma.tradeExecutionLog.create({
        data: {
          userId,
          accountId,
          pair,
          type,
          amount,
          price: 0,
          status: 'failed',
          message: error instanceof Error ? error.message : 'Unknown error'
        }
      });

      throw error;
    }
  }

  // Close an existing trade
  async closeTrade(userId: string, tradeId: string): Promise<TradeExecutionResult> {
    try {
      const trade = await prisma.trade.findFirst({
        where: {
          id: tradeId,
          userId
        }
      });

      if (!trade) {
        throw new AppError('Trade not found', 404);
      }

      if (trade.status !== 'executed') {
        throw new AppError('Trade is not open', 400);
      }

      // Get current price
      const prices = await marketDataService.getCurrentPrices([trade.pair]);
      const currentPrice = prices[0];
      
      if (!currentPrice) {
        throw new AppError('Unable to get current market price', 500);
      }

      // Close the trade in OANDA
      if (this.oandaService) {
        try {
          await this.oandaService.closeTrade(tradeId);
        } catch (error) {
          console.warn('Failed to close trade in OANDA, updating database only:', error);
        }
      }

      // Update trade in database
      const exitPrice = trade.type === 'BUY' ? currentPrice.bid : currentPrice.ask;
      const profit = this.calculateProfit(trade, exitPrice);
      
      const updatedTrade = await prisma.trade.update({
        where: { id: tradeId },
        data: {
          status: 'closed',
          closedAt: new Date(),
          currentPrice: exitPrice,
          profit
        }
      });

      // Log execution
      await prisma.tradeExecutionLog.create({
        data: {
          tradeId: updatedTrade.id,
          userId,
          accountId: updatedTrade.accountId,
          pair: updatedTrade.pair,
          type: 'CLOSE',
          amount: updatedTrade.amount,
          price: exitPrice,
          status: 'success',
          message: 'Trade closed successfully'
        }
      });

      // Emit real-time update
      io.to(`user-${userId}`).emit('tradeClosed', {
        tradeId: updatedTrade.id,
        pair: updatedTrade.pair,
        exitPrice,
        profit,
        timestamp: new Date()
      });

      return {
        success: true,
        tradeId: updatedTrade.id,
        message: 'Trade closed successfully',
        executedAt: new Date()
      };

    } catch (error) {
      throw error;
    }
  }

  // Get user's open trades
  async getOpenTrades(userId: string) {
    return prisma.trade.findMany({
      where: {
        userId,
        status: 'executed'
      },
      orderBy: {
        openedAt: 'desc'
      }
    });
  }

  // Get user's trade history
  async getTradeHistory(userId: string, limit: number = 50) {
    return prisma.trade.findMany({
      where: {
        userId
      },
      orderBy: {
        openedAt: 'desc'
      },
      take: limit
    });
  }

  // Perform risk management checks
  private async performRiskCheck(
    userId: string,
    accountId: string,
    pair: string,
    amount: number
  ): Promise<RiskCheckResult> {
    try {
      // Get user's risk settings
      const riskSettings = await prisma.riskSettings.findUnique({
        where: { userId }
      });

      if (!riskSettings) {
        return { approved: false, message: 'Risk settings not configured' };
      }

      // Get account info
      let accountBalance = 10000; // Default for mock mode
      if (this.oandaService) {
        try {
          const accountInfo = await this.oandaService.getAccountInfo();
          accountBalance = accountInfo.balance;
        } catch (error) {
          console.warn('Failed to get account info, using default balance');
        }
      }

      // Check maximum open trades
      const openTrades = await prisma.trade.count({
        where: {
          userId,
          status: 'executed'
        }
      });

      if (openTrades >= riskSettings.maxOpenTrades) {
        return {
          approved: false,
          message: `Maximum open trades limit (${riskSettings.maxOpenTrades}) reached`
        };
      }

      // Check risk per trade
      const riskAmount = (amount / accountBalance) * 100;
      if (riskAmount > riskSettings.maxRiskPerTrade) {
        return {
          approved: false,
          message: `Risk per trade (${riskAmount.toFixed(2)}%) exceeds limit (${riskSettings.maxRiskPerTrade}%)`,
          riskAmount
        };
      }

      // Check daily loss limit (simplified)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayLoss = await prisma.trade.aggregate({
        where: {
          userId,
          openedAt: {
            gte: today
          },
          profit: {
            lt: 0
          }
        },
        _sum: {
          profit: true
        }
      });

      const totalLoss = Math.abs(todayLoss._sum.profit || 0);
      const lossPercentage = (totalLoss / accountBalance) * 100;
      
      if (lossPercentage >= riskSettings.maxDailyLoss) {
        return {
          approved: false,
          message: `Daily loss limit (${riskSettings.maxDailyLoss}%) exceeded`
        };
      }

      return {
        approved: true,
        message: 'Risk check passed',
        riskAmount
      };

    } catch (error) {
      return {
        approved: false,
        message: 'Risk check failed due to system error'
      };
    }
  }

  // Calculate units for OANDA order
  private calculateUnits(
    pair: string,
    amount: number,
    type: 'BUY' | 'SELL',
    currentPrice: any
  ): number {
    // This is a simplified calculation
    // In reality, you'd need to consider account currency, pair currency, etc.
    const price = type === 'BUY' ? currentPrice.ask : currentPrice.bid;
    
    // Add debugging
    console.log('Calculating units:', { pair, amount, type, price });
    
    if (!price || price <= 0) {
      console.error('Invalid price for unit calculation:', price);
      throw new AppError('Invalid market price for trade execution', 500);
    }
    
    if (amount <= 0) {
      console.error('Invalid amount for unit calculation:', amount);
      throw new AppError('Trade amount must be greater than zero', 400);
    }
    
    let units = Math.round(amount / price);
    
    // Ensure minimum units (OANDA typically requires at least 1 unit)
    if (Math.abs(units) < 1) {
      units = type === 'BUY' ? 1 : -1;
    }
    
    console.log('Calculated units:', units);
    
    // OANDA requires positive units for BUY and negative for SELL
    return type === 'BUY' ? units : -units;
  }

  // Calculate profit/loss
  private calculateProfit(trade: any, exitPrice: number): number {
    const priceDiff = exitPrice - trade.entryPrice;
    const pipValue = trade.pair.includes('JPY') ? 0.01 : 0.0001;
    
    // Calculate profit in account currency
    const pips = priceDiff / pipValue;
    const profit = pips * (trade.amount / trade.entryPrice) * pipValue;
    
    return trade.type === 'BUY' ? profit : -profit;
  }

  // Validate if service is ready
  isReady(): boolean {
    return this.oandaService !== null;
  }
}

// Export singleton instance
export const tradeExecutionService = new TradeExecutionService();