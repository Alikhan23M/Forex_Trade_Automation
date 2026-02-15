import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import tradeRoutes from './routes/trades';
import accountRoutes from './routes/accounts';
import marketRoutes from './routes/market';
import jobsRoutes from './routes/jobs';
import scheduledRoutes from './routes/scheduled';

// Import job manager
import jobManager from './jobs/jobManager';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import { securityHeaders } from './middleware/security';
import { apiRateLimiter } from './middleware/rateLimiter';

// Initialize Prisma Client
export const prisma = new PrismaClient();

// Create Express app
const app = express();
const server = createServer(app);

// Initialize Socket.IO
export const io = new Server(server, {
  cors: {
    origin: 'http://localhost:8080',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(securityHeaders);
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply rate limiting to all API routes
app.use('/api/', apiRateLimiter);

// Logging middleware
app.use(requestLogger);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/scheduled', scheduledRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Error handling middleware
app.use(errorHandler);

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
  
  // Join room for specific user
  socket.on('join-user-room', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined their room`);
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  // Stop background jobs
  try {
    await jobManager.stop();
    console.log('Background jobs stopped');
  } catch (error) {
    console.error('Error stopping background jobs:', error);
  }
  
  await prisma.$disconnect();
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  
  // Stop background jobs
  try {
    await jobManager.stop();
    console.log('Background jobs stopped');
  } catch (error) {
    console.error('Error stopping background jobs:', error);
  }
  
  await prisma.$disconnect();
  server.close(() => {
    console.log('Process terminated');
  });
});

// Start server
const PORT = process.env.PORT || 3002;

server.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO listening on ws://localhost:${PORT}`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV}`);
  
  // Start background jobs
  try {
    await jobManager.start();
    console.log('✅ Background jobs started successfully');
  } catch (error) {
    console.error('❌ Failed to start background jobs:', error);
  }
});

// Export for testing
export default app;