import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Register route
router.post('/register', async (req: Request, res: Response, next: any) => {
  try {
    const { email, password, name } = req.body;
    
    // Simple validation
    if (!email || !password || !name) {
      throw new AppError('Email, password, and name are required', 400);
    }
    
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }
    
    const result = await AuthService.registerUser(email, password, name);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// Login route
router.post('/login', async (req: Request, res: Response, next: any) => {
  try {
    const { email, password } = req.body;
    
    // Simple validation
    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }
    
    const result = await AuthService.loginUser(email, password);
    
    res.json({
      success: true,
      message: 'Login successful',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// Get current user
router.get('/me', authenticate, async (req: Request, res: Response, next: any) => {
  try {
    if (!req.user) {
      throw new AppError('User not found', 404);
    }
    
    const user = await AuthService.getUserById(req.user.id);
    
    if (!user) {
      throw new AppError('User not found', 404);
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
});

// Logout route (client-side token removal)
router.post('/logout', authenticate, (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Logout successful'
  });
});

export default router;