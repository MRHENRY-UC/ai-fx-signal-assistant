// ============================================================
// Auth Router — POST /auth/register, /auth/login, GET /me
// ============================================================
import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe } from './auth.controller';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';

export const authRouter = Router();

authRouter.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/).withMessage('Password must contain a number'),
    body('name').optional().trim().isLength({ max: 100 }),
  ],
  validateRequest,
  register,
);

authRouter.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  validateRequest,
  login,
);

authRouter.get('/me', authenticate, getMe);