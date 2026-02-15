import { PrismaClient, ScheduledTrade } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();
const log = logger.child({ service: 'TradeSchedulerJob' });

type TradeCondition = {
  type: 'TIME_BASED' | 'PRICE_REACHED' | 'INDICATOR_TRIGGERED';
  params?: any;
};

export class TradeSchedulerJob {
  private static instance: TradeSchedulerJob;
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;

  private constructor() {}

  public static getInstance(): TradeSchedulerJob {
    if (!TradeSchedulerJob.instance) {
      TradeSchedulerJob.instance = new TradeSchedulerJob();
    }
    return TradeSchedulerJob.instance;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    log.info('Trade scheduler job started');

    this.intervalId = setInterval(() => {
      this.processScheduledTrades().catch(err =>
        log.error('Scheduler error:', err)
      );
    }, 30000);
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) return;

    this.isRunning = false;
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = null;

    log.info('Trade scheduler job stopped');
  }

  private async processScheduledTrades(): Promise<void> {
    const now = new Date();

    const scheduledTrades = await prisma.scheduledTrade.findMany({
      where: {
        enabled: true,
        status: 'active',
        executionTime: {
          lte: now
        }
      },
      include: {
        user: true,
        account: true
      }
    });

    if (!scheduledTrades.length) return;

    log.info(`Processing ${scheduledTrades.length} scheduled trades`);

    for (const trade of scheduledTrades) {
      try {
        await this.processSingleTrade(trade);
      } catch (error) {
        log.error(`Trade ${trade.id} failed`, error);

        await prisma.scheduledTrade.update({
          where: { id: trade.id },
          data: { status: 'failed' }
        });
      }
    }
  }

  private async processSingleTrade(
    scheduledTrade: ScheduledTrade
  ): Promise<void> {
    if (!scheduledTrade.conditions) {
      log.warn(`Trade ${scheduledTrade.id} has no conditions`);
      return;
    }

    let condition: TradeCondition;

    try {
      condition = JSON.parse(scheduledTrade.conditions);
    } catch {
      log.error(`Invalid JSON in conditions for trade ${scheduledTrade.id}`);
      return;
    }

    let shouldExecute = false;

    switch (condition.type) {
      case 'TIME_BASED':
        shouldExecute = true;
        break;

      case 'PRICE_REACHED':
        shouldExecute = await this.checkPriceCondition(
          scheduledTrade.pair,
          condition.params
        );
        break;

      case 'INDICATOR_TRIGGERED':
        shouldExecute = await this.checkIndicatorCondition(
          scheduledTrade.pair,
          condition.params
        );
        break;
    }

    if (shouldExecute) {
      await this.executeTrade(scheduledTrade);
    }
  }

  private async checkPriceCondition(
    pair: string,
    params: any
  ): Promise<boolean> {
    const { price, condition } = params;

    const mockPrice = price + (Math.random() - 0.5) * 0.001;

    if (condition === 'ABOVE') return mockPrice >= price;
    if (condition === 'BELOW') return mockPrice <= price;

    return false;
  }

  private async checkIndicatorCondition(
    pair: string,
    params: any
  ): Promise<boolean> {
    const { indicator, value } = params;

    const mockValue = value + (Math.random() - 0.5) * 5;

    return mockValue > value;
  }

  private async executeTrade(
    scheduledTrade: ScheduledTrade
  ): Promise<void> {
    log.info('Executing scheduled trade', {
      tradeId: scheduledTrade.id,
      pair: scheduledTrade.pair,
      accountId: scheduledTrade.accountId
    });

    await prisma.scheduledTrade.update({
      where: { id: scheduledTrade.id },
      data: {
        status: 'completed'
      }
    });
  }
}

export default TradeSchedulerJob.getInstance();
