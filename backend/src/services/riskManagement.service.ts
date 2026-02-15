import { prisma } from '../server';
import { logger } from '../utils/logger';

const log = logger.child({ service: 'RiskManagementService' });

interface RiskCheckResult {
  passed: boolean;
  violations: string[];
  suggestedActions: string[];
}

interface TradeRiskParams {
  userId: string;
  accountId: string;
  symbol: string;
  lotSize: number;
  entryPrice: number;
  stopLoss?: number;
  takeProfit?: number;
}

export class RiskManagementService {
  private static instance: RiskManagementService;
  
  // Risk thresholds (these should be configurable per user/account)
  private readonly MAX_DAILY_LOSS_PERCENTAGE = 2.0; // 2% of account balance
  private readonly MAX_RISK_PER_TRADE = 1.0; // 1% of account balance per trade
  private readonly MAX_OPEN_POSITIONS = 10;
  private readonly MAX_LEVERAGE = 50;

  private constructor() {}

  public static getInstance(): RiskManagementService {
    if (!RiskManagementService.instance) {
      RiskManagementService.instance = new RiskManagementService();
    }
    return RiskManagementService.instance;
  }

  /**
   * Check if a proposed trade complies with risk management rules
   */
  public async checkTradeRisk(params: TradeRiskParams): Promise<RiskCheckResult> {
    const result: RiskCheckResult = {
      passed: true,
      violations: [],
      suggestedActions: []
    };

    try {
      // Get account information
      const account = await prisma.account.findUnique({
        where: { id: params.accountId },
        include: { user: true }
      });

      if (!account) {
        result.passed = false;
        result.violations.push('Account not found');
        return result;
      }

      const accountBalance = account.balance;
      
      // Check 1: Maximum open positions
      const openPositions = await prisma.trade.count({
        where: {
          accountId: params.accountId,
          status: 'OPEN'
        }
      });

      if (openPositions >= this.MAX_OPEN_POSITIONS) {
        result.passed = false;
        result.violations.push(`Maximum open positions (${this.MAX_OPEN_POSITIONS}) reached`);
        result.suggestedActions.push('Close existing positions before opening new ones');
      }

      // Check 2: Risk per trade (stop loss based)
      let riskAmount = 0;
      if (params.stopLoss) {
        const priceDiff = Math.abs(params.entryPrice - params.stopLoss);
        riskAmount = params.lotSize * priceDiff;
      } else {
        // If no stop loss, use a default risk calculation
        riskAmount = accountBalance * (this.MAX_RISK_PER_TRADE / 100);
      }

      const riskPercentage = (riskAmount / accountBalance) * 100;
      
      if (riskPercentage > this.MAX_RISK_PER_TRADE) {
        result.passed = false;
        result.violations.push(`Risk percentage (${riskPercentage.toFixed(2)}%) exceeds maximum allowed (${this.MAX_RISK_PER_TRADE}%)`);
        result.suggestedActions.push(`Reduce lot size to ${this.calculateSafeLotSize(accountBalance, params.entryPrice, params.stopLoss).toFixed(2)} or set appropriate stop loss`);
      }

      // Check 3: Leverage check
      const positionValue = params.lotSize * params.entryPrice;
      const requiredMargin = positionValue / this.MAX_LEVERAGE;
      
      if (requiredMargin > accountBalance) {
        result.passed = false;
        result.violations.push(`Insufficient margin for leverage. Required: ${requiredMargin.toFixed(2)}, Available: ${accountBalance.toFixed(2)}`);
        result.suggestedActions.push(`Reduce lot size or deposit more funds`);
      }

      // Check 4: Daily loss limit
      const dailyLoss = await this.calculateDailyLoss(params.userId, params.accountId);
      const dailyLossPercentage = (dailyLoss / accountBalance) * 100;
      
      if (dailyLossPercentage >= this.MAX_DAILY_LOSS_PERCENTAGE) {
        result.passed = false;
        result.violations.push(`Daily loss limit (${this.MAX_DAILY_LOSS_PERCENTAGE}%) reached`);
        result.suggestedActions.push('Stop trading for today to prevent further losses');
      }

      // Check 5: Correlation risk (simplified)
      const correlatedPositions = await this.checkCorrelationRisk(params.accountId, params.symbol);
      if (correlatedPositions > 3) {
        result.violations.push(`High correlation risk: ${correlatedPositions} similar positions`);
        result.suggestedActions.push('Consider diversifying your portfolio');
      }

      if (!result.passed) {
        log.warn('Trade risk check failed', {
          userId: params.userId,
          accountId: params.accountId,
          violations: result.violations
        });
      }

      return result;
    } catch (error) {
      log.error('Error in trade risk check:', error);
      result.passed = false;
      result.violations.push('Internal error occurred during risk assessment');
      return result;
    }
  }

  /**
   * Calculate safe lot size based on risk parameters
   */
  public calculateSafeLotSize(accountBalance: number, entryPrice: number, stopLoss?: number): number {
    if (!stopLoss) {
      // Conservative approach without stop loss
      return (accountBalance * (this.MAX_RISK_PER_TRADE / 100)) / entryPrice;
    }

    const riskPerUnit = Math.abs(entryPrice - stopLoss);
    const maxRiskAmount = accountBalance * (this.MAX_RISK_PER_TRADE / 100);
    return maxRiskAmount / riskPerUnit;
  }

  /**
   * Calculate today's realized losses
   */
  private async calculateDailyLoss(userId: string, accountId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const closedTrades = await prisma.trade.findMany({
      where: {
        accountId,
        closedAt: {
          gte: today
        },
        status: 'CLOSED'
      }
    });

    return closedTrades.reduce((total: number, trade: any) => {
      const pl = trade.profitLoss?.toNumber() || 0;
      return pl < 0 ? total + Math.abs(pl) : total;
    }, 0);
  }

  /**
   * Check for correlation risk with existing positions
   */
  private async checkCorrelationRisk(accountId: string, symbol: string): Promise<number> {
    // Simplified correlation check - count positions in same currency group
    const baseCurrency = symbol.split('_')[0];
    const quoteCurrency = symbol.split('_')[1];
    
    const openPositions = await prisma.trade.findMany({
      where: {
        accountId,
        status: 'OPEN'
      }
    });

    let correlatedCount = 0;
    
    for (const position of openPositions) {
      const posBase = position.pair.split('_')[0];
      const posQuote = position.pair.split('_')[1];
      
      // Count positions that share the same base or quote currency
      if (posBase === baseCurrency || posQuote === quoteCurrency) {
        correlatedCount++;
      }
    }

    return correlatedCount;
  }

  /**
   * Get user's risk profile and statistics
   */
  public async getUserRiskProfile(userId: string) {
    try {
      const accounts = await prisma.account.findMany({
        where: { userId },
        include: {
          trades: {
            where: { status: 'CLOSED' },
            orderBy: { closedAt: 'desc' },
            take: 50
          }
        }
      });

      const totalBalance = accounts.reduce((sum: number, acc: any) => sum + acc.balance.toNumber(), 0);
      
      // Calculate various risk metrics
      const riskMetrics = {
        totalAccounts: accounts.length,
        totalBalance,
        avgWinRate: this.calculateWinRate(accounts),
        avgRiskReward: this.calculateAvgRiskReward(accounts),
        maxDrawdown: await this.calculateMaxDrawdown(userId),
        volatility: this.calculateVolatility(accounts)
      };

      return {
        success: true,
        data: riskMetrics
      };
    } catch (error) {
      log.error('Error getting user risk profile:', error);
      throw error;
    }
  }

  private calculateWinRate(accounts: any[]): number {
    const allTrades = accounts.flatMap(acc => acc.trades);
    if (allTrades.length === 0) return 0;
    
    const winningTrades = allTrades.filter(trade => 
      trade.profitLoss && trade.profitLoss.toNumber() > 0
    ).length;
    
    return (winningTrades / allTrades.length) * 100;
  }

  private calculateAvgRiskReward(accounts: any[]): number {
    const allTrades = accounts.flatMap(acc => acc.trades);
    if (allTrades.length === 0) return 0;
    
    const rrRatios = allTrades
      .filter(trade => trade.riskRewardRatio)
      .map(trade => trade.riskRewardRatio);
    
    if (rrRatios.length === 0) return 0;
    
    return rrRatios.reduce((sum, rr) => sum + rr, 0) / rrRatios.length;
  }

  private async calculateMaxDrawdown(userId: string): Promise<number> {
    // Simplified drawdown calculation
    // In a real implementation, you'd track equity curve
    return 0;
  }

  private calculateVolatility(accounts: any[]): number {
    const allTrades = accounts.flatMap(acc => acc.trades);
    if (allTrades.length === 0) return 0;
    
    const profits = allTrades
      .map(trade => trade.profitLoss?.toNumber() || 0)
      .filter(pl => pl !== 0);
    
    if (profits.length === 0) return 0;
    
    const mean = profits.reduce((sum, pl) => sum + pl, 0) / profits.length;
    const variance = profits.reduce((sum, pl) => sum + Math.pow(pl - mean, 2), 0) / profits.length;
    
    return Math.sqrt(variance);
  }
}

// Export singleton instance
export default RiskManagementService.getInstance();