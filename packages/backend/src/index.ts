import http from 'http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import app from './app';
import { config } from './config';
import { logger } from './infrastructure/logging/logger';

const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, {
  cors: {
    origin: '*', // In production, customize origin
    methods: ['GET', 'POST']
  }
});

// Basic Socket connection mapping
io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);

  socket.on('join-project', (projectId: string) => {
    socket.join(projectId);
    logger.info(`User socket ${socket.id} joined project room: ${projectId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Database and Server Bootstrapping
const startServer = async () => {
  try {
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(config.mongoUri);
    logger.info('Connected to MongoDB successfully.');

    server.listen(config.port, () => {
      logger.info(`Server running in ${config.nodeEnv} mode on port ${config.port}`);
    });
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

startServer();
