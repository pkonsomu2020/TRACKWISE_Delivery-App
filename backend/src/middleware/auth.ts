import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticationError, AuthorizationError } from './errorHandler';
import { logger } from '../utils/logger';
import { verifyJWT } from '../utils/jwt';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: 'admin' | 'manager' | 'driver';
    fullName: string;
  };
}

export interface JWTPayload {
  id: number;
  email: string;
  role: 'admin' | 'manager' | 'driver';
  fullName: string;
  iat: number;
  exp: number;
}

export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    throw new AuthenticationError('Access token required');
  }

  try {
    const decoded = verifyJWT(token);
    
    // Validate role type
    if (decoded.role !== 'admin' && decoded.role !== 'manager' && decoded.role !== 'driver') {
      throw new AuthenticationError('Invalid user role');
    }
    
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role as 'admin' | 'manager' | 'driver',
      fullName: decoded.fullName
    };
    
    logger.info('User authenticated', { 
      userId: decoded.id, 
      email: decoded.email,
      role: decoded.role 
    });
    
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AuthenticationError('Token expired');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new AuthenticationError('Invalid token');
    } else {
      throw new AuthenticationError('Token verification failed');
    }
  }
};

export const requireRole = (...roles: ('admin' | 'manager' | 'driver')[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AuthenticationError('User not authenticated');
    }

    if (!roles.includes(req.user.role)) {
      logger.warn('Access denied - insufficient permissions', {
        userId: req.user.id,
        userRole: req.user.role,
        requiredRoles: roles,
        path: req.path
      });
      throw new AuthorizationError('Insufficient permissions');
    }

    next();
  };
};

export const requireAdmin = requireRole('admin');
export const requireManagerOrAdmin = requireRole('admin', 'manager');
export const requireAnyRole = requireRole('admin', 'manager', 'driver');