import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { config } from './config';
import authRoutes from './presentation/routes/authRoutes';
import projectRoutes from './presentation/routes/projectRoutes';
import fileRoutes from './presentation/routes/fileRoutes';
import executionRoutes from './presentation/routes/executionRoutes';
import aiRoutes from './presentation/routes/aiRoutes';
import pluginRoutes from './presentation/routes/pluginRoutes';
import analyticsRoutes from './presentation/routes/analyticsRoutes';
import errorHandler from './presentation/middleware/errorHandler';

const app = express();

// Standard Middlewares
app.use(cors({
  origin: true, // Allow client dynamically in dev
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Custom Inline Cookie Parser Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const cookiesHeader = req.headers.cookie || '';
  (req as any).cookies = cookiesHeader.split(';').reduce((acc, cookie) => {
    const [key, val] = cookie.trim().split('=');
    if (key) acc[key] = decodeURIComponent(val || '');
    return acc;
  }, {} as Record<string, string>);
  next();
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/files', fileRoutes);
app.use('/api/v1/execute', executionRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/plugins', pluginRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Health Check API
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv
  });
});

// 404 Route handler
app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Cannot ${req.method} ${req.url}`,
      code: 'ROUTE_NOT_FOUND'
    }
  });
});


// Global Error Handler
app.use(errorHandler);

export default app;
