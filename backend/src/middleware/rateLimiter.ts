import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

// Rate limiting configuration
interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  max: number;      // Max requests per window
  message?: string; // Custom error message
}

// Store for tracking requests
const rateLimitStore: Map<string, { count: number; resetTime: number }> = new Map();

export function rateLimiter(config: RateLimitConfig) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientId = getClientIdentifier(req);
    const now = Date.now();
    
    // Clean up expired entries
    cleanupExpiredEntries(now);

    const clientData = rateLimitStore.get(clientId);
    
    if (!clientData) {
      // First request from this client
      rateLimitStore.set(clientId, {
        count: 1,
        resetTime: now + config.windowMs
      });
      setRateLimitHeaders(res, 1, config.max, config.windowMs);
      return next();
    }

    // Check if window has expired
    if (now > clientData.resetTime) {
      // Reset the counter for new window
      clientData.count = 1;
      clientData.resetTime = now + config.windowMs;
      setRateLimitHeaders(res, 1, config.max, config.windowMs);
      return next();
    }

    // Increment request count
    clientData.count++;

    // Check if limit exceeded
    if (clientData.count > config.max) {
      setRateLimitHeaders(res, clientData.count, config.max, clientData.resetTime - now);
      const message = config.message || 'Too many requests, please try again later.';
      throw new AppError(message, 429);
    }

    // Set headers and continue
    setRateLimitHeaders(res, clientData.count, config.max, clientData.resetTime - now);
    next();
  };
}

function getClientIdentifier(req: Request): string {
  // Use IP address and user ID if available
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const userId = (req as any).user?.id || 'anonymous';
  return `${ip}-${userId}`;
}

function cleanupExpiredEntries(now: number): void {
  for (const [key, data] of rateLimitStore.entries()) {
    if (now > data.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}

function setRateLimitHeaders(
  res: Response, 
  current: number, 
  limit: number, 
  resetTimeMs: number
): void {
  res.setHeader('X-RateLimit-Limit', limit.toString());
  res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - current).toString());
  res.setHeader('X-RateLimit-Reset', Math.ceil(Date.now() / 1000 + resetTimeMs / 1000).toString());
}

// Predefined rate limiters
export const apiRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});

export const authRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 authentication attempts per windowMs
  message: 'Too many authentication attempts, please try again after 15 minutes'
});

export const tradeRateLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // limit each user to 10 trade requests per minute
  message: 'Too many trade requests, please wait before trying again'
});