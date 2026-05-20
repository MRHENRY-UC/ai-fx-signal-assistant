// ============================================================
// Journal Controller
// ============================================================
import { Response, NextFunction } from 'express';
import { prisma } from '../common/prisma';
import { AuthRequest } from '../common/auth.middleware';

// GET /journal
export async function getJournal(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const {
      action, pair,
      limit = 20, offset = 0,
    } = req.query as Record<string, string>;

    const where: Record<string, unknown> = { userId: req.userId };
    if (action) where.action = action;

    // Filter by pair via signal relation
    const signalWhere: Record<string, unknown> = {};
    if (pair) signalWhere.pair = pair;

    const [entries, total] = await Promise.all([
      prisma.journalEntry.findMany({
        where: {
          ...where,
          signal: Object.keys(signalWhere).length > 0 ? signalWhere : undefined,
        },
        include: {
          signal: true,
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: Number(offset),
      }),
      prisma.journalEntry.count({
        where: {
          ...where,
          signal: Object.keys(signalWhere).length > 0 ? signalWhere : undefined,
        },
      }),
    ]);

    res.json({
      success: true,
      data: entries,
      meta: {
        total,
        limit: Number(limit),
        offset: Number(offset),
        hasMore: Number(offset) + entries.length < total,
      },
    });
  } catch (err) {
    next(err);
  }
}