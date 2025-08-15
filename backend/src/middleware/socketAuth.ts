import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';
import { verifyJWT } from '../utils/jwt';

export interface AuthenticatedSocket extends Socket {
  userId?: number;
  userRole?: 'admin' | 'manager' | 'driver';
  userEmail?: string;
}

export const authenticateSocket = (socket: AuthenticatedSocket, next: (err?: Error) => void) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = verifyJWT(token);
    
    socket.userId = decoded.id;
    socket.userEmail = decoded.email;
    
    // Validate and assign role with proper type checking
    if (decoded.role === 'admin' || decoded.role === 'manager' || decoded.role === 'driver') {
      socket.userRole = decoded.role as 'admin' | 'manager' | 'driver';
    } else {
      throw new Error('Invalid user role');
    }
    
    logger.info('Socket authenticated', {
      userId: decoded.id,
      email: decoded.email,
      role: decoded.role,
      socketId: socket.id
    });
    
    next();
  } catch (error) {
    logger.error('Socket authentication failed:', error);
    next(new Error('Authentication failed'));
  }
};