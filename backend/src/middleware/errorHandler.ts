import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ZodError } from 'zod';

interface ErrorResponse {
  success: false;
  message: string;
  error?: string;
  stack?: string;
  code?: string;
  details?: any;
}

export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true,
    public code?: string,
    public details?: any
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// Specific error types
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, true, 'VALIDATION_ERROR', details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, true, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403, true, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, true, 'NOT_FOUND_ERROR');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, true, 'CONFLICT_ERROR');
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, true, 'RATE_LIMIT_ERROR');
  }
}

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Create child logger with request context
  const requestLogger = logger.child({
    requestId: (req as any).requestId || 'unknown',
    userId: (req as any).user?.id || 'anonymous',
    ip: req.ip,
    method: req.method,
    url: req.url
  });

  // Log error with context
  requestLogger.error({
    message: err.message,
    stack: err.stack,
    errorType: err.constructor.name,
    ...(err instanceof AppError ? { 
      statusCode: err.statusCode, 
      code: err.code,
      details: err.details 
    } : {})
  });

  // Default error response
  let response: ErrorResponse = {
    success: false,
    message: 'Internal Server Error'
  };

  let statusCode = 500;

  // Handle different error types
  if (err instanceof AppError) {
    response.message = err.message;
    statusCode = err.statusCode;
    response.code = err.code;
    
    if (err.details) {
      response.details = err.details;
    }
    
    // Don't expose operational errors to client in production
    if (process.env.NODE_ENV !== 'development' && err.isOperational) {
      delete response.details;
    }
  }
  // Handle Zod validation errors
  else if (err instanceof ZodError) {
    statusCode = 400;
    response.message = 'Validation failed';
    response.code = 'VALIDATION_ERROR';
    response.details = err.errors.map(e => ({
      path: e.path.join('.'),
      message: e.message
    }));
  }
  // Handle Prisma errors
  else if ((err as any).code?.startsWith('P')) {
    const prismaError = err as any;
    switch (prismaError.code) {
      case 'P2002': // Unique constraint violation
        statusCode = 409;
        response.message = 'Resource already exists';
        response.code = 'UNIQUE_CONSTRAINT_VIOLATION';
        break;
      case 'P2025': // Record not found
        statusCode = 404;
        response.message = 'Resource not found';
        response.code = 'RECORD_NOT_FOUND';
        break;
      default:
        statusCode = 500;
        response.message = 'Database error';
        response.code = 'DATABASE_ERROR';
    }
    
    if (process.env.NODE_ENV === 'development') {
      response.details = {
        prismaCode: prismaError.code,
        meta: prismaError.meta
      };
    }
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    response.message = 'Invalid token';
    response.code = 'INVALID_TOKEN';
  }
  else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    response.message = 'Token expired';
    response.code = 'TOKEN_EXPIRED';
  }
  // Handle syntax errors
  else if (err.name === 'SyntaxError') {
    statusCode = 400;
    response.message = 'Invalid JSON';
    response.code = 'INVALID_JSON';
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  // Send response
  res.status(statusCode).json(response);
};

// 404 handler
export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error = new NotFoundError(`Route ${req.originalUrl} not found`);
  next(error);
};

// Async error wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};