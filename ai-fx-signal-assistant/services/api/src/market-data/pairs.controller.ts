// ============================================================
// Pairs Controller
// ============================================================
import { Response, NextFunction } from 'express';
import { prisma } from '../common/prisma';
import { AuthRequest } from '../common/auth.middleware';

export async function getPairs(
  _req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pairs = await prisma.fxPair.findMany({
      where: { isActive: true },
      orderBy: { symbol: 'asc' },
    });

    res.json({ success: true, data: pairs });
  } catch (err) {
    next(err);
  }
}