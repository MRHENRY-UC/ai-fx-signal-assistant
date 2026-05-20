// ============================================================
// Auth Controller
// ============================================================
import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../common/prisma';
import { AppError } from '../common/error-handler';
import { AuthRequest } from '../common/auth.middleware';
import { createAuditLog } from '../common/audit';
import { logger } from '../common/logger';

const SALT_ROUNDS = 12;

function signToken(userId: string, email: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET not configured');
  return jwt.sign(
    { sub: userId, email },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions,
  );
}

// POST /auth/register
export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password, name } = req.body as {
      email: string;
      password: string;
      name?: string;
    };

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: name || null,
        settings: {
          create: {
            riskLevel: 'MEDIUM',
            favoritePairs: ['EUR_USD', 'GBP_USD'],
            favoriteTimeframes: ['H1', 'H4'],
            scanIntervalMinutes: 15,
            emailNotifications: false,
            pushNotifications: false,
          },
        },
      },
      include: { settings: true },
    });

    const token = signToken(user.id, user.email);

    await createAuditLog('USER_REGISTERED', { email: user.email }, user.id);
    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      data: {
        accessToken: token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          createdAt: user.createdAt,
          settings: user.settings,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /auth/login
export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password } = req.body as {
      email: string;
      password: string;
    };

    const user = await prisma.user.findUnique({
      where: { email },
      include: { settings: true },
    });

    if (!user) {
      throw new AppError(401, 'Invalid email or password');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      await createAuditLog('LOGIN_FAILED', { email }, undefined);
      throw new AppError(401, 'Invalid email or password');
    }

    const token = signToken(user.id, user.email);

    await createAuditLog('USER_LOGIN', { email: user.email }, user.id);

    res.json({
      success: true,
      data: {
        accessToken: token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          createdAt: user.createdAt,
          settings: user.settings,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /me
export async function getMe(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { settings: true },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        settings: user.settings,
      },
    });
  } catch (err) {
    next(err);
  }
}