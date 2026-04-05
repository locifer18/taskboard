import { Request, Response, NextFunction } from 'express';
import { verifyJWT, ApiErrorClass } from '@taskboard/core';

export interface AuthContext {
  userId: string;
  email: string;
  tenantId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthContext;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiErrorClass('UNAUTHORIZED', 'Missing or invalid Bearer token');
    }

    const token = authHeader.slice(7);
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    const payload = verifyJWT(token, secret) as AuthContext;

    req.user = payload;
    next();
  } catch (error) {
    if (error instanceof ApiErrorClass) {
      return res.status(401).json({ error: error.toJSON() });
    }
    res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired token',
      },
    });
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      },
    });
  }
  next();
}
