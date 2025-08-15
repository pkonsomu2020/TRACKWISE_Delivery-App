import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { getDatabase } from '../config/database';
import { ValidationError, AuthenticationError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { sendEmail } from '../utils/email';
import { signJWT, verifyJWT, JWTPayload } from '../utils/jwt';

interface SignupRequest {
  fullName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  role: 'admin' | 'manager' | 'driver';
}

interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export class AuthController {
  private get db() {
    return getDatabase();
  }

  signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { fullName, email, phoneNumber, password, role }: SignupRequest = req.body;

      const [existingUsers] = await this.db.execute(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if ((existingUsers as any[]).length > 0) {
        throw new ValidationError('User with this email already exists');
      }

      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
      const passwordHash = await bcrypt.hash(password, saltRounds);

      const [result] = await this.db.execute(
        `INSERT INTO users (full_name, email, phone_number, password_hash, role) 
         VALUES (?, ?, ?, ?, ?)`,
        [fullName, email, phoneNumber || null, passwordHash, role]
      );

      const userId = (result as any).insertId;

      logger.info('User registered successfully', { userId, email, role, fullName });

      try {
        await sendEmail({
          to: email,
          subject: 'Welcome to TrackWise',
          html: `
            <h1>Welcome to TrackWise, ${fullName}!</h1>
            <p>Your account has been created successfully.</p>
            <p>You can now log in to the TrackWise dashboard.</p>
          `
        });
      } catch (emailError) {
        logger.warn('Failed to send welcome email', { userId, email, error: emailError });
      }

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        userId
      });
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password, rememberMe }: LoginRequest = req.body;

      const [users] = await this.db.execute(
        `SELECT id, full_name, email, password_hash, role, is_active, 
                failed_login_attempts, account_locked_until 
         FROM users WHERE email = ?`,
        [email]
      );

      const user = (users as any[])[0];
      if (!user) {
        throw new AuthenticationError('Invalid email or password');
      }

      if (!user.is_active) {
        throw new AuthenticationError('Account is deactivated');
      }

      if (user.account_locked_until && new Date() < new Date(user.account_locked_until)) {
        const lockoutTime = Math.ceil((new Date(user.account_locked_until).getTime() - Date.now()) / 60000);
        throw new AuthenticationError(`Account is locked. Try again in ${lockoutTime} minutes`);
      }

      const isPasswordValid = await bcrypt.compare(password, user.password_hash);
      if (!isPasswordValid) {
        const newFailedAttempts = user.failed_login_attempts + 1;
        const maxAttempts = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10);
        
        let lockoutUntil: Date | null = null;
        if (newFailedAttempts >= maxAttempts) {
          const lockoutTime = parseInt(process.env.ACCOUNT_LOCKOUT_TIME || '900000', 10); // 15 min
          lockoutUntil = new Date(Date.now() + lockoutTime);
        }

        await this.db.execute(
          'UPDATE users SET failed_login_attempts = ?, account_locked_until = ? WHERE id = ?',
          [newFailedAttempts, lockoutUntil, user.id]
        );

        logger.warn('Failed login attempt', {
          email,
          attempts: newFailedAttempts,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });

        throw new AuthenticationError('Invalid email or password');
      }

      await this.db.execute(
        'UPDATE users SET failed_login_attempts = 0, account_locked_until = NULL, last_login = NOW() WHERE id = ?',
        [user.id]
      );

      const tokenExpiry = (rememberMe ? '30d' : (process.env.JWT_EXPIRES_IN || '4h')) as import('jsonwebtoken').SignOptions['expiresIn'];

      const token = signJWT(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.full_name
        },
        tokenExpiry
      );

      logger.info('User logged in successfully', {
        userId: user.id,
        email: user.email,
        role: user.role,
        rememberMe,
        ip: req.ip
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role
        },
        expiresIn: rememberMe ? 30 * 24 * 60 * 60 : 4 * 60 * 60 // seconds
      });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email } = req.body;

      const [users] = await this.db.execute(
        'SELECT id, full_name FROM users WHERE email = ? AND is_active = TRUE',
        [email]
      );

      const user = (users as any[])[0];
      if (!user) {
        res.json({
          success: true,
          message: 'If an account with that email exists, a password reset link has been sent'
        });
        return;
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await this.db.execute(
        'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
        [user.id, resetToken, expiresAt]
      );

      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      await sendEmail({
        to: email,
        subject: 'Password Reset Request',
        html: `
          <h1>Password Reset Request</h1>
          <p>Hello ${user.full_name},</p>
          <p>You requested a password reset for your TrackWise account.</p>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this reset, please ignore this email.</p>
        `
      });

      logger.info('Password reset requested', { userId: user.id, email });

      res.json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent'
      });
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { token, password } = req.body;

      const [tokens] = await this.db.execute(
        `SELECT rt.user_id, u.email, u.full_name 
         FROM password_reset_tokens rt
         JOIN users u ON rt.user_id = u.id
         WHERE rt.token = ? AND rt.expires_at > NOW() AND rt.used = FALSE`,
        [token]
      );

      const resetToken = (tokens as any[])[0];
      if (!resetToken) {
        throw new ValidationError('Invalid or expired reset token');
      }

      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);
      const passwordHash = await bcrypt.hash(password, saltRounds);

      await this.db.execute('START TRANSACTION');

      try {
        await this.db.execute(
          'UPDATE users SET password_hash = ? WHERE id = ?',
          [passwordHash, resetToken.user_id]
        );

        await this.db.execute(
          'UPDATE password_reset_tokens SET used = TRUE WHERE token = ?',
          [token]
        );

        await this.db.execute('COMMIT');
      } catch (error) {
        await this.db.execute('ROLLBACK');
        throw error;
      }

      logger.info('Password reset successfully', {
        userId: resetToken.user_id,
        email: resetToken.email
      });

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];

      if (!token) {
        throw new AuthenticationError('Refresh token required');
      }

      // Verify existing token (allow expired -> decode)
      let decoded: JWTPayload | null = null;
      try {
        decoded = verifyJWT(token);
      } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
          decoded = jwt.decode(token) as JWTPayload | null;
        } else {
          throw new AuthenticationError('Invalid token');
        }
      }

      if (!decoded || !decoded.id) {
        throw new AuthenticationError('Invalid token payload');
      }

      const [users] = await this.db.execute(
        'SELECT id, full_name, email, role, is_active FROM users WHERE id = ?',
        [decoded.id]
      );

      const user = (users as any[])[0];
      if (!user || !user.is_active) {
        throw new AuthenticationError('User not found or inactive');
      }

      const newToken = signJWT(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.full_name
        },
        (process.env.JWT_EXPIRES_IN || '4h') as import('jsonwebtoken').SignOptions['expiresIn']
      );

      res.json({
        success: true,
        token: newToken,
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      next(error);
    }
  };

  logout = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      logger.info('User logged out');
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  };
}