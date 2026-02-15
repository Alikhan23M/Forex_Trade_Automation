import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { AccountService } from '../services/account.service';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Get user's accounts
router.get('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    console.log('Getting accounts for user:', userId);
    const accounts = await AccountService.getUserAccounts(userId);
    console.log('Accounts found:', accounts);
    
    res.json({
      success: true,
      data: accounts
    });
  } catch (error) {
    next(error);
  }
});

// Add new account
router.post('/', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const { broker, accountId, apiKey, environment } = req.body;
    console.log('Adding account for user:', userId);
    console.log('Account details:', broker, accountId, apiKey, environment);
    
    if (!broker || !accountId || !apiKey || !environment) {
      throw new AppError('Broker, account ID, API key, and environment are required', 400);
    }
    
    const account = await AccountService.addAccount(userId, broker, accountId, apiKey, environment);
    
    res.status(201).json({
      success: true,
      data: account,
      message: 'Account added successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get specific account
router.get('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const accountId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    const account = await AccountService.getAccountById(accountId, userId);
    
    if (!account) {
      throw new AppError('Account not found', 404);
    }
    
    res.json({
      success: true,
      data: account
    });
  } catch (error) {
    next(error);
  }
});

// Update account
router.put('/:id', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const accountId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { apiKey, environment } = req.body;
    
    const account = await AccountService.updateAccount(accountId, userId, { apiKey, environment });
    
    res.json({
      success: true,
      data: account,
      message: 'Account updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get account balance
router.get('/:id/balance', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const userId = req.user!.id;
    const accountId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    
    const balance = await AccountService.getAccountBalance(accountId, userId);
    
    res.json({
      success: true,
      data: balance
    });
  } catch (error) {
    next(error);
  }
});

export default router;