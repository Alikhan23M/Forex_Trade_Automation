import winston from 'winston';
import path from 'path';
import { format } from 'winston';

// Create logs directory
const logsDir = path.join(__dirname, '../../logs');

// Custom format for structured logging
const logFormat = format.combine(
  format.timestamp(),
  format.errors({ stack: true }),
  format.metadata({
    fillExcept: ['message', 'level', 'timestamp', 'label']
  }),
  format.printf(({ timestamp, level, message, metadata }) => {
    let logObject: any = {
      timestamp,
      level,
      message
    };
    
    if (metadata && typeof metadata === 'object' && Object.keys(metadata).length > 0) {
      logObject = { ...logObject, ...metadata };
    }
    
    return JSON.stringify(logObject);
  })
);

// Console format with colors
const consoleFormat = format.combine(
  format.colorize(),
  format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  format.printf(({ timestamp, level, message, ...metadata }) => {
    let msg = `${timestamp} ${level}: ${message}`;
    const metadataObj = metadata as Record<string, unknown>;
    if (Object.keys(metadataObj).length > 0) {
      msg += ` ${JSON.stringify(metadataObj)}`;
    }
    return msg;
  })
);

// Winston logger configuration
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  format: logFormat,
  defaultMeta: { 
    service: 'forex-navigator',
    version: process.env.npm_package_version || '1.0.0'
  },
  transports: [
    // Error logs
    new winston.transports.File({ 
      filename: path.join(logsDir, 'error.log'), 
      level: 'error',
      format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json()
      )
    }),
    
    // Combined logs
    new winston.transports.File({ 
      filename: path.join(logsDir, 'combined.log'),
      format: format.combine(
        format.timestamp(),
        format.json()
      )
    }),
    
    // Application logs
    new winston.transports.File({ 
      filename: path.join(logsDir, 'application.log'),
      level: 'info',
      format: format.combine(
        format.timestamp(),
        format.json()
      )
    })
  ],
  exceptionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'exceptions.log') 
    })
  ],
  rejectionHandlers: [
    new winston.transports.File({ 
      filename: path.join(logsDir, 'rejections.log') 
    })
  ]
});

// Console transport for development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// Production console transport (errors only)
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.Console({
    level: 'error',
    format: format.combine(
      format.colorize(),
      format.simple()
    )
  }));
}

// Utility functions
export const createLogger = (service: string) => {
  return logger.child({ service });
};

export const logPerformance = (operation: string, duration: number, metadata?: any) => {
  logger.info('Performance metric', {
    operation,
    duration,
    unit: 'ms',
    ...metadata
  });
};

export const logSecurityEvent = (event: string, severity: 'low' | 'medium' | 'high', metadata?: any) => {
  logger.warn('Security event', {
    event,
    severity,
    ...metadata
  });
};

// Middleware for request logging
export const requestLogger = (req: any, res: any, next: any) => {
  // Generate request ID
  const requestId = require('crypto').randomBytes(16).toString('hex');
  req.requestId = requestId;
  
  const startTime = Date.now();
  
  // Log request
  logger.info('Incoming request', {
    requestId,
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id || 'anonymous'
  });
  
  // Log response
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    logger.info('Outgoing response', {
      requestId,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      userId: req.user?.id || 'anonymous'
    });
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      logger.warn('Slow request detected', {
        requestId,
        method: req.method,
        url: req.url,
        duration,
        statusCode: res.statusCode
      });
    }
  });
  
  next();
};