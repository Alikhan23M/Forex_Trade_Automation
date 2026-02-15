import { prisma } from '../server';
import { TechnicalIndicatorsService } from './indicator.service';
import { marketDataService } from './market.service';
import { tradeExecutionService } from './trade.service';
import { AppError } from '../middleware/errorHandler';
import { io } from '../server';
import * as cron from 'node-cron';

interface TradeCondition {
  indicator: 'RSI' | 'MACD' | 'EMA' | 'PRICE';
  operator: 'ABOVE' | 'BELOW' | 'CROSSES_ABOVE' | 'CROSSES_BELOW' | 'EQUALS';
  value: number;
  period?: number;
}

interface ScheduledTradeExecution {
  scheduledTradeId: string;
  userId: string;
  accountId: string;
  pair: string;
  type: 'BUY' | 'SELL';
  amount: number;
  stopLoss?: number;
  takeProfit?: number;
  conditions: TradeCondition[];
}

export class TradeSchedulingService {
  private cronJobs: Map<string, cron.ScheduledTask> = new Map();
  private isMonitoring = false;

  // Schedule a time-based trade
  async scheduleTimeBasedTrade(
    userId: string,
    accountId: string,
    pair: string,
    type: 'BUY' | 'SELL',
    amount: number,
    executionTime: Date,
    stopLoss?: number,
    takeProfit?: number
  ) {
    try {
      // Validate account
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        }
      });

      if (!account) {
        throw new AppError('Account not found', 404);
      }

      // Create scheduled trade record
      const scheduledTrade = await prisma.scheduledTrade.create({
        data: {
          userId,
          accountId,
          pair,
          type,
          amount,
          executionTime,
          stopLoss,
          takeProfit,
          enabled: true,
          status: 'pending'
        }
      });

      // Schedule the cron job
      this.scheduleCronJob(scheduledTrade);

      return scheduledTrade;
    } catch (error) {
      throw error;
    }
  }

  // Schedule a condition-based trade
  async scheduleConditionBasedTrade(
    userId: string,
    accountId: string,
    pair: string,
    type: 'BUY' | 'SELL',
    amount: number,
    conditions: TradeCondition[],
    stopLoss?: number,
    takeProfit?: number
  ) {
    try {
      // Validate account
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        }
      });

      if (!account) {
        throw new AppError('Account not found', 404);
      }

      // Validate conditions
      this.validateConditions(conditions);

      // Create scheduled trade record
      const scheduledTrade = await prisma.scheduledTrade.create({
        data: {
          userId,
          accountId,
          pair,
          type,
          amount,
          conditions: JSON.stringify(conditions),
          stopLoss,
          takeProfit,
          enabled: true,
          status: 'pending'
        }
      });

      return scheduledTrade;
    } catch (error) {
      throw error;
    }
  }

  // Start monitoring for condition-based trades
  async startConditionMonitoring() {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    
    // Check conditions every minute
    setInterval(async () => {
      try {
        await this.checkConditionTrades();
      } catch (error) {
        console.error('Error in condition monitoring:', error);
      }
    }, 60000); // 1 minute interval

    console.log('Condition monitoring started');
  }

  // Stop monitoring
  stopConditionMonitoring() {
    this.isMonitoring = false;
    console.log('Condition monitoring stopped');
  }

  // Get user's scheduled trades
  async getUserScheduledTrades(userId: string) {
    return prisma.scheduledTrade.findMany({
      where: {
        userId
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  // Enable/disable scheduled trade
  async toggleScheduledTrade(userId: string, tradeId: string, enabled: boolean) {
    const trade = await prisma.scheduledTrade.findFirst({
      where: {
        id: tradeId,
        userId
      }
    });

    if (!trade) {
      throw new AppError('Scheduled trade not found', 404);
    }

    const updatedTrade = await prisma.scheduledTrade.update({
      where: { id: tradeId },
      data: { enabled }
    });

    // If disabling, stop the cron job
    if (!enabled) {
      this.stopCronJob(tradeId);
    } else if (updatedTrade.executionTime && updatedTrade.status === 'pending') {
      // If enabling a time-based trade, restart the cron job
      this.scheduleCronJob(updatedTrade);
    }

    return updatedTrade;
  }

  // Delete scheduled trade
  async deleteScheduledTrade(userId: string, tradeId: string) {
    const trade = await prisma.scheduledTrade.findFirst({
      where: {
        id: tradeId,
        userId
      }
    });

    if (!trade) {
      throw new AppError('Scheduled trade not found', 404);
    }

    // Stop cron job if exists
    this.stopCronJob(tradeId);

    // Delete the trade
    await prisma.scheduledTrade.delete({
      where: { id: tradeId }
    });

    return { success: true, message: 'Scheduled trade deleted' };
  }

  // Check all condition-based trades
  private async checkConditionTrades() {
    try {
      // Get all enabled condition-based trades
      const conditionTrades = await prisma.scheduledTrade.findMany({
        where: {
          enabled: true,
          conditions: {
            not: null
          },
          status: 'pending'
        }
      });

      for (const trade of conditionTrades) {
        try {
          await this.checkSingleTradeConditions(trade);
        } catch (error) {
          console.error(`Error checking conditions for trade ${trade.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error in condition checking:', error);
    }
  }

  // Check conditions for a single trade
  private async checkSingleTradeConditions(trade: any) {
    try {
      const conditions: TradeCondition[] = JSON.parse(trade.conditions);
      
      // Get latest market data
      const candles = await marketDataService.getCandleData(trade.pair, 'M1', 50);
      
      if (candles.length === 0) {
        return;
      }

      // Check all conditions
      let allConditionsMet = true;
      
      for (const condition of conditions) {
        const conditionMet = await this.evaluateCondition(condition, candles);
        if (!conditionMet) {
          allConditionsMet = false;
          break;
        }
      }

      // If all conditions are met, execute the trade
      if (allConditionsMet) {
        await this.executeScheduledTrade(trade);
      }
    } catch (error) {
      console.error(`Error evaluating conditions for trade ${trade.id}:`, error);
    }
  }

  // Evaluate a single condition
  private async evaluateCondition(condition: TradeCondition, candles: any[]): Promise<boolean> {
    try {
      switch (condition.indicator) {
        case 'RSI':
          const rsi = TechnicalIndicatorsService.calculateRSI(candles, condition.period || 14);
          const latestRSI = TechnicalIndicatorsService.getLatestValues(rsi);
          if (latestRSI.value === null) return false;
          
          switch (condition.operator) {
            case 'ABOVE':
              return latestRSI.value > condition.value;
            case 'BELOW':
              return latestRSI.value < condition.value;
            default:
              return false;
          }

        case 'MACD':
          const macd = TechnicalIndicatorsService.calculateMACD(candles);
          const latestMACD = TechnicalIndicatorsService.getLatestValues({
            values: macd.macdLine,
            timestamps: macd.timestamps
          });
          const latestSignal = TechnicalIndicatorsService.getLatestValues({
            values: macd.signalLine,
            timestamps: macd.timestamps
          });
          
          if (latestMACD.value === null || latestSignal.value === null) return false;
          
          switch (condition.operator) {
            case 'CROSSES_ABOVE':
              // Check for crossover (simplified)
              return latestMACD.value > latestSignal.value;
            case 'CROSSES_BELOW':
              return latestMACD.value < latestSignal.value;
            default:
              return false;
          }

        case 'PRICE':
          const latestPrice = candles[candles.length - 1].close;
          
          switch (condition.operator) {
            case 'ABOVE':
              return latestPrice > condition.value;
            case 'BELOW':
              return latestPrice < condition.value;
            case 'EQUALS':
              return Math.abs(latestPrice - condition.value) < 0.0001; // Small tolerance
            default:
              return false;
          }

        default:
          return false;
      }
    } catch (error) {
      console.error('Error evaluating condition:', error);
      return false;
    }
  }

  // Execute a scheduled trade
  private async executeScheduledTrade(trade: any) {
    try {
      // Update trade status to executing
      await prisma.scheduledTrade.update({
        where: { id: trade.id },
        data: { status: 'executing' }
      });

      // Execute the trade
      const result = await tradeExecutionService.executeMarketTrade(
        trade.userId,
        trade.accountId,
        trade.pair,
        trade.type as 'BUY' | 'SELL',
        trade.amount,
        trade.stopLoss,
        trade.takeProfit
      );

      if (result.success) {
        // Update status to completed
        await prisma.scheduledTrade.update({
          where: { id: trade.id },
          data: { 
            status: 'completed',
            enabled: false // Disable after execution
          }
        });

        // Emit real-time update
        io.to(`user-${trade.userId}`).emit('scheduledTradeExecuted', {
          scheduledTradeId: trade.id,
          tradeId: result.tradeId,
          pair: trade.pair,
          type: trade.type,
          amount: trade.amount,
          timestamp: new Date()
        });

        console.log(`Scheduled trade ${trade.id} executed successfully`);
      } else {
        // Update status to failed
        await prisma.scheduledTrade.update({
          where: { id: trade.id },
          data: { status: 'failed' }
        });

        console.error(`Scheduled trade ${trade.id} failed to execute`);
      }
    } catch (error) {
      // Update status to failed
      await prisma.scheduledTrade.update({
        where: { id: trade.id },
        data: { status: 'failed' }
      });

      console.error(`Error executing scheduled trade ${trade.id}:`, error);
    }
  }

  // Schedule cron job for time-based trade
  private scheduleCronJob(trade: any) {
    if (!trade.executionTime || !trade.enabled) {
      return;
    }

    // Convert execution time to cron format
    const execTime = new Date(trade.executionTime);
    const cronExpression = `${execTime.getMinutes()} ${execTime.getHours()} ${execTime.getDate()} ${execTime.getMonth() + 1} *`;

    const job = cron.schedule(cronExpression, async () => {
      try {
        await this.executeScheduledTrade(trade);
        // Remove job after execution
        this.stopCronJob(trade.id);
      } catch (error) {
        console.error(`Error in cron job for trade ${trade.id}:`, error);
      }
    });

    this.cronJobs.set(trade.id, job);
    console.log(`Cron job scheduled for trade ${trade.id} at ${execTime}`);
  }

  // Stop cron job
  private stopCronJob(tradeId: string) {
    const job = this.cronJobs.get(tradeId);
    if (job) {
      job.stop();
      this.cronJobs.delete(tradeId);
      console.log(`Cron job stopped for trade ${tradeId}`);
    }
  }

  // Validate trade conditions
  private validateConditions(conditions: TradeCondition[]) {
    if (conditions.length === 0) {
      throw new AppError('At least one condition is required', 400);
    }

    for (const condition of conditions) {
      if (!condition.indicator || !condition.operator || condition.value === undefined) {
        throw new AppError('Invalid condition format', 400);
      }

      // Validate indicator values
      switch (condition.indicator) {
        case 'RSI':
          if (condition.value < 0 || condition.value > 100) {
            throw new AppError('RSI value must be between 0 and 100', 400);
          }
          break;
        case 'PRICE':
          if (condition.value <= 0) {
            throw new AppError('Price value must be positive', 400);
          }
          break;
      }
    }
  }

  // Clean up expired/failed scheduled trades
  async cleanupScheduledTrades() {
    try {
      const now = new Date();
      
      // Disable expired time-based trades
      await prisma.scheduledTrade.updateMany({
        where: {
          executionTime: {
            lt: now
          },
          status: 'pending'
        },
        data: {
          enabled: false,
          status: 'expired'
        }
      });

      // Remove completed cron jobs
      const completedTrades = await prisma.scheduledTrade.findMany({
        where: {
          status: {
            in: ['completed', 'failed', 'expired']
          }
        }
      });

      for (const trade of completedTrades) {
        this.stopCronJob(trade.id);
      }

      console.log('Scheduled trades cleanup completed');
    } catch (error) {
      console.error('Error in scheduled trades cleanup:', error);
    }
  }
}

// Export singleton instance
export const tradeSchedulingService = new TradeSchedulingService();