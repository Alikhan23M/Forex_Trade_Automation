import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { tradeExecutionService } from '../services/trade.service';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../server';
import { Account } from '@prisma/client';

const router = Router();

// Get user's open trades
router.get('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const trades = await tradeExecutionService.getOpenTrades(userId);
    
    res.json({
      success: true,
      data: trades
    });
  } catch (error) {
    next(error);
  }
});

// Execute a new trade
router.post('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const { pair, type, amount, stopLoss, takeProfit, accountId } = req.body;

    if (!pair || !type || !amount) {
      throw new AppError('Pair, type, and amount are required', 400);
    }

    // Get user's account to execute trade
    const userAccounts = await prisma.account.findMany({
      where: { userId }
    });

    console.log('All accounts for user:', userId);
    console.log('Accounts found:', userAccounts.map(acc => ({
      id: acc.id,
      accountId: acc.accountId,
      status: acc.status,
      broker: acc.broker,
      environment: acc.environment
    })));
    if (userAccounts.length === 0) {
      throw new AppError('No accounts found. Please connect an account first.', 400);
    }

    // Use provided accountId or default to first account
    const accountToUse = accountId || userAccounts[0].id;


    // Validate that the account belongs to the user
    const account = userAccounts.find((acc: Account) => acc.id === accountToUse);
    console.log('Looking for account with ID:', accountToUse);
    console.log('User accounts:', userAccounts.map(acc => ({id: acc.id, accountId: acc.accountId, status: acc.status})));
    console.log('Found account:', account);
    if (!account) {
      throw new AppError('Invalid account ID', 400);
    }

    // Execute the trade
    const result = await tradeExecutionService.executeMarketTrade(
      userId,
      accountToUse,
      pair,
      type,
      amount,
      stopLoss,
      takeProfit
    );

    console.log(result);
    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
});

// Get specific trade
router.get('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const tradeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    // Get user's open trades and find the specific one
    const trades = await tradeExecutionService.getOpenTrades(userId);
    const trade = trades.find(t => t.id === tradeId);
    
    if (!trade) {
      throw new AppError('Trade not found', 404);
    }
    
    res.json({
      success: true,
      data: trade
    });
  } catch (error) {
    next(error);
  }
});

// Update trade (currently just used for closing)
router.put('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const tradeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    // Get user's open trades and find the specific one
    const trades = await tradeExecutionService.getOpenTrades(userId);
    const trade = trades.find(t => t.id === tradeId);
    
    if (!trade) {
      throw new AppError('Trade not found', 404);
    }
    
    // For now, PUT is used to close a trade
    const result = await tradeExecutionService.closeTrade(tradeId, userId);
    
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Close/delete trade
router.delete('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const tradeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    const result = await tradeExecutionService.closeTrade(tradeId, userId);
    
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;