import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { tradeSchedulingService } from '../services/scheduler.service';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../server';
import { Account } from '@prisma/client';

const router = Router();

// Get user's scheduled trades
router.get('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const trades = await tradeSchedulingService.getUserScheduledTrades(userId);
    
    res.json({
      success: true,
      data: trades
    });
  } catch (error) {
    next(error);
  }
});

// Create a scheduled trade (both time-based and condition-based)
router.post('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const { pair, type, amount, executionTime, conditions, stopLoss, takeProfit } = req.body;

    if (!pair || !type || !amount) {
      throw new AppError('Pair, type, and amount are required', 400);
    }

    // Get user's accounts to validate account exists
    const userAccounts = await prisma.account.findMany({
      where: { userId }
    });

    if (userAccounts.length === 0) {
      throw new AppError('No accounts found. Please connect an account first.', 400);
    }

    // Use provided accountId or default to first account
    const accountId = req.body.accountId || userAccounts[0].id;

    // Validate that the account belongs to the user
    const account = userAccounts.find((acc: Account) => acc.id === accountId);
    if (!account) {
      throw new AppError('Invalid account ID', 400);
    }

    let scheduledTrade;

    if (executionTime) {
      // Time-based trade
      scheduledTrade = await tradeSchedulingService.scheduleTimeBasedTrade(
        userId,
        accountId,
        pair,
        type,
        amount,
        new Date(executionTime),
        stopLoss,
        takeProfit
      );
    } else if (conditions && conditions.length > 0) {
      // Condition-based trade
      scheduledTrade = await tradeSchedulingService.scheduleConditionBasedTrade(
        userId,
        accountId,
        pair,
        type,
        amount,
        conditions,
        stopLoss,
        takeProfit
      );
    } else {
      throw new AppError('Either executionTime or conditions must be provided', 400);
    }

    res.status(201).json({
      success: true,
      data: scheduledTrade,
      message: 'Trade scheduled successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Toggle scheduled trade (enable/disable)
router.put('/:id/toggle', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const tradeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { enabled } = req.body;

    const trade = await tradeSchedulingService.toggleScheduledTrade(userId, tradeId, enabled);

    res.json({
      success: true,
      data: trade,
      message: `Trade ${enabled ? 'enabled' : 'disabled'} successfully`
    });
  } catch (error) {
    next(error);
  }
});

// Delete scheduled trade
router.delete('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const tradeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const result = await tradeSchedulingService.deleteScheduledTrade(userId, tradeId);

    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;