import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

// Security headers middleware
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // Prevent XSS attacks
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // Prevent MIME-type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  
  // Enable HSTS (HTTP Strict Transport Security)
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: https:; " +
    "font-src 'self'; " +
    "connect-src 'self' ws: wss:;"
  );
  
  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  next();
}

// Input validation middleware
export function validateInput(schema: any) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Basic validation - in a real app, you'd use a validation library like Joi or Zod
      const { body, query, params } = req;
      
      // Example validations
      if (body.email && !isValidEmail(body.email)) {
        throw new AppError('Invalid email format', 400);
      }
      
      if (body.password && body.password.length < 6) {
        throw new AppError('Password must be at least 6 characters', 400);
      }
      
      const id = Array.isArray(params.id) ? params.id[0] : params.id;
      if (id && !isValidId(id)) {
        throw new AppError('Invalid ID format', 400);
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
}

// Helper functions
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function isValidId(id: string): boolean {
  // Assuming UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

// API key validation middleware
export function validateApiKey(req: Request, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;
  
  if (!apiKey) {
    throw new AppError('API key is required', 401);
  }
  
  // In a real implementation, you'd validate against a database
  const validKeys = process.env.VALID_API_KEYS?.split(',') || [];
  
  if (!validKeys.includes(apiKey as string)) {
    throw new AppError('Invalid API key', 401);
  }
  
  next();
}

// Request size limiting
export function requestSizeLimiter(maxSize: number = 10 * 1024 * 1024) { // 10MB default
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.headers['content-length']) {
      const contentLength = parseInt(req.headers['content-length'], 10);
      if (contentLength > maxSize) {
        throw new AppError(`Request body too large. Maximum size is ${maxSize} bytes`, 413);
      }
    }
    next();
  };
}

// Prevent brute force attacks on authentication
const authAttempts: Map<string, { count: number; lastAttempt: number }> = new Map();
const MAX_AUTH_ATTEMPTS = 5;
const AUTH_LOCKOUT_TIME = 15 * 60 * 1000; // 15 minutes

export function preventBruteForce(req: Request, res: Response, next: NextFunction) {
  const identifier = req.ip || 'unknown';
  const now = Date.now();
  
  const attempt = authAttempts.get(identifier);
  
  if (attempt) {
    // Check if lockout period has expired
    if (now - attempt.lastAttempt > AUTH_LOCKOUT_TIME) {
      // Reset counter after lockout period
      authAttempts.delete(identifier);
    } else if (attempt.count >= MAX_AUTH_ATTEMPTS) {
      // Still in lockout period
      const remainingTime = Math.ceil((AUTH_LOCKOUT_TIME - (now - attempt.lastAttempt)) / 1000 / 60);
      throw new AppError(`Too many failed attempts. Try again in ${remainingTime} minutes`, 429);
    }
  }
  
  // Track this attempt (we'll increment on failure in the auth controller)
  if (!authAttempts.has(identifier)) {
    authAttempts.set(identifier, { count: 0, lastAttempt: now });
  }
  
  next();
}

// Update auth attempt counter on failed login
export function recordFailedAuth(req: Request): void {
  const identifier = req.ip || 'unknown';
  const attempt = authAttempts.get(identifier);
  
  if (attempt) {
    attempt.count++;
    attempt.lastAttempt = Date.now();
  } else {
    authAttempts.set(identifier, { count: 1, lastAttempt: Date.now() });
  }
}

// Clear auth attempts on successful login
export function clearAuthAttempts(req: Request): void {
  const identifier = req.ip || 'unknown';
  authAttempts.delete(identifier);
}