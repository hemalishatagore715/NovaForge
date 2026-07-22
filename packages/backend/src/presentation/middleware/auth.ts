import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../../infrastructure/auth/token';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authorization token required', code: 'UNAUTHORIZED' }
      });
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyToken(token);
    
    req.userId = payload.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid or expired authorization token', code: 'UNAUTHORIZED' }
    });
  }
};
