import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './src/app.js';
import connectDB from './src/config/database.js';
import { initSocket } from './src/services/socketService.js';
import { initEmailService } from './src/services/emailService.js';
import logger from './src/utils/logger.js';

const PORT = process.env.PORT || 5000;

// Connect to Database
await connectDB();

// Initialize external services
initEmailService();

// Create HTTP Server
const httpServer = http.createServer(app);

// Initialize Socket.IO
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

initSocket(io);

// Start Server
const server = httpServer.listen(PORT, () => {
  logger.info(`🚀 ShareBite Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  logger.info(`📡 Real-time Socket.IO initialized`);
  logger.info(`🏥 Health check: http://localhost:${PORT}/health`);
  logger.info(`📖 API Base URL: http://localhost:${PORT}/api`);
});

// Graceful Shutdown
const shutdown = async (signal) => {
  logger.info(`Received ${signal}. Gracefully shutting down ShareBite server...`);
  server.close(async () => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { httpServer, server };
