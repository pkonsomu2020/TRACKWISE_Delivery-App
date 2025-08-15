import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';
import { connectDatabase } from './config/database';
// Routes will be imported after database connection
import { authenticateSocket, AuthenticatedSocket } from './middleware/socketAuth';
import { socketService } from './services/socketService';
import { realtimeService } from './services/realtimeService';
import { traccarService } from './services/traccarService';
import { performanceMonitoringService } from './services/performanceMonitoringService';


// Validate required environment variables
if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET environment variable is required');
  process.exit(1);
}

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes will be loaded after database connection

// Initialize socket service
socketService.setIO(io);
realtimeService.setIO(io);

// Socket.io authentication middleware
io.use(authenticateSocket);

// Socket.io connection handling
io.on('connection', (socket: AuthenticatedSocket) => {
  logger.info(`User connected: ${socket.userId}`, { socketId: socket.id });

  // Join user to appropriate rooms based on role
  if (socket.userRole === 'admin' || socket.userRole === 'manager') {
    socket.join('fleet_managers');
  } else if (socket.userRole === 'driver') {
    socket.join(`driver_${socket.userId}`);
  }

  socket.on('disconnect', () => {
    logger.info(`User disconnected: ${socket.userId}`, { socketId: socket.id });
  });
});

// Start server
const startServer = async () => {
  try {
    // Connect to database first
    await connectDatabase();
    logger.info('Database connected successfully');

    // Initialize real-time services
    if (process.env.REALTIME_ENABLED === 'true') {
      try {
        await realtimeService.startRealtimeProcessing();
        logger.info('Real-time processing initialized');
      } catch (error) {
        logger.warn('Real-time processing failed to start:', error);
      }
    }

    // Initialize performance monitoring
    if (process.env.PERFORMANCE_MONITORING_ENABLED !== 'false') {
      try {
        const monitoringInterval = parseInt(process.env.PERFORMANCE_MONITORING_INTERVAL || '5');
        performanceMonitoringService.startMonitoring(monitoringInterval);
        logger.info('Performance monitoring initialized', { intervalMinutes: monitoringInterval });
      } catch (error) {
        logger.warn('Performance monitoring failed to start:', error);
      }
    }

    // Initialize report scheduler
    try {
      const { reportSchedulerService } = await import('./services/reportSchedulerService');
      await reportSchedulerService.initialize();
      logger.info('Report scheduler initialized');
    } catch (error) {
      logger.warn('Report scheduler failed to start:', error);
    }

    // Now import and setup routes after database is connected
    const authRoutes = (await import('./routes/auth')).default;
    const vehicleRoutes = (await import('./routes/vehicles')).default;
    const userRoutes = (await import('./routes/users')).default;
    const deliveryRoutes = (await import('./routes/deliveries')).default;
    const issueRoutes = (await import('./routes/issues')).default;
    const metricsRoutes = (await import('./routes/metrics')).default;
    const reportRoutes = (await import('./routes/reports')).default;
    const analyticsRoutes = (await import('./routes/analytics')).default;
    const settingsRoutes = (await import('./routes/settings')).default;


    // Setup API routes
    app.use('/api/auth', authRoutes);
    app.use('/api/vehicles', vehicleRoutes);
    app.use('/api/users', userRoutes);
    app.use('/api/deliveries', deliveryRoutes);
    app.use('/api/issues', issueRoutes);
    app.use('/api/metrics', metricsRoutes);
    app.use('/api/reports', reportRoutes);
    app.use('/api/analytics', analyticsRoutes);
    app.use('/api/settings', settingsRoutes);


    logger.info('Routes registered successfully');

    // Error handling middleware (must be after routes)
    app.use(errorHandler);

    // 404 handler (must be last)
    app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    });

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`, {
        environment: process.env.NODE_ENV,
        port: PORT
      });
      logger.info('Available routes: /api/auth/*, /api/vehicles/*');
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

startServer();