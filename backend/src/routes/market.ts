import { Router, Request, Response } from 'express';
import { marketDataService } from '../services/market.service';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Get available currency pairs
router.get('/pairs', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const pairs = await marketDataService.getAvailablePairs();
    
    res.json({
      success: true,
      data: pairs
    });
  } catch (error) {
    next(error);
  }
});

// Get current prices for specific pairs
router.post('/prices', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const { pairs } = req.body;
    
    if (!pairs || !Array.isArray(pairs) || pairs.length === 0) {
      throw new AppError('Pairs array is required', 400);
    }
    
    const prices = await marketDataService.getCurrentPrices(pairs);
    
    res.json({
      success: true,
      data: prices
    });
  } catch (error) {
    next(error);
  }
});

// Get cached prices
router.get('/prices/cached', authenticate, (req: Request, res: Response) => {
  const prices = marketDataService.getAllCachedPrices();
  
  res.json({
    success: true,
    data: prices
  });
});

// Get candle data for a pair
router.get('/candles/:pair', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const pair = req.params.pair as string;
    const granularity = 'M1';
    const count = 100;
    
    const candles = await marketDataService.getCandleData(pair, granularity, count);
    
    res.json({
      success: true,
      data: candles
    });
  } catch (error) {
    next(error);
  }
});

// Start real-time price streaming
router.post('/streaming/start', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const { pairs, interval = 5000 } = req.body;
    
    if (!pairs || !Array.isArray(pairs) || pairs.length === 0) {
      throw new AppError('Pairs array is required', 400);
    }
    
    await marketDataService.startPriceStreaming(pairs, interval);
    
    res.json({
      success: true,
      message: 'Price streaming started'
    });
  } catch (error) {
    next(error);
  }
});

// Stop real-time price streaming
router.post('/streaming/stop', authenticate, (req: Request, res: Response) => {
  marketDataService.stopPriceStreaming();
  
  res.json({
    success: true,
    message: 'Price streaming stopped'
  });
});

export default router;