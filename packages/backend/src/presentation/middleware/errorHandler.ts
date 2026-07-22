import { Request, Response, NextFunction } from 'express';
import { logger } from '../../infrastructure/logging/logger';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  const code = err.code || 'INTERNAL_SERVER_ERROR';

  // Log error using structured logger
  logger.error(`[API Error] ${req.method} ${req.url} - Status: ${status} - Error: ${message}`, {
    stack: err.stack,
    code
  });

  return res.status(status).json({
    success: false,
    error: {
      message,
      code
    }
  });
};

export default errorHandler;
