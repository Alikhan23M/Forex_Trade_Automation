import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import jobManager from '../jobs/jobManager';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Get job status (authenticated users only)
router.get('/status', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const status = jobManager.getJobStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
});

// Restart a specific job (admin only)
router.post('/restart/:jobName', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    const jobName = Array.isArray(req.params.jobName) ? req.params.jobName[0] : req.params.jobName;
    
    // In a real implementation, you'd check if user is admin
    // For now, we'll allow authenticated users to restart jobs
    await jobManager.restartJob(jobName);
    
    res.json({
      success: true,
      message: `Job ${jobName} restarted successfully`
    });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      throw new AppError('Job not found', 404);
    }
    next(error);
  }
});

// Start all jobs
router.post('/start', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    await jobManager.start();
    
    res.json({
      success: true,
      message: 'All jobs started successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Stop all jobs
router.post('/stop', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    await jobManager.stop();
    
    res.json({
      success: true,
      message: 'All jobs stopped successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;