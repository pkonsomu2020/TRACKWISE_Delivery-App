import express from 'express';
import { AuthController } from '../controllers/authController';
import { validate, signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../middleware/validation';

const router = express.Router();
const authController = new AuthController();

// POST /api/auth/signup
router.post('/signup', validate(signupSchema), authController.signup);

// POST /api/auth/login
router.post('/login', validate(loginSchema), authController.login);

// POST /api/auth/forgot-password
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);

// POST /api/auth/reset-password
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

// POST /api/auth/refresh-token
router.post('/refresh-token', authController.refreshToken);

// POST /api/auth/logout
router.post('/logout', authController.logout);

export default router;