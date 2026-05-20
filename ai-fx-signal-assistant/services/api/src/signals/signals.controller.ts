// ============================================================
// Signals Controller
// ============================================================
import { Response, NextFunction } from 'express';
import { prisma } from '../common/prisma';
import { AppError } from '../common/error-handler';
import { AuthRequest } from '../common/auth.middleware';
import { createAuditLog } from '../common/audit';
import { generateExplanation } from '../llm/llm.service';
import { runScan } from '../scheduler/scan.service';
import { sendSignalNotification } from '../notifications/notifications.service';
import { logger } from '../common/logger';
import { DISCLAIMER } from '../common/constants';

// GET /signals
export async function getSignals(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const {
      pair, timeframe, strategy, status,
      riskLevel, direction,
      limit = 20, offset = 0,
    } = req.query as Record<string, string>;

    const where: Record<string, unknown> = { userId: req.userId };
    if (pair)      where.pair      = pair;
    if (timeframe) where.timeframe = timeframe;
    if (strategy)  where.strategy  = strategy;
    if (status)    where.status    = status;
    if (riskLevel) where.riskLevel = riskLevel;
    if (direction) where.direction = direction;

    const [signals, total] = await Promise.all([
      prisma.signal.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Number(limit),
        skip: Number(offset),
      }),
      prisma.signal.count({ where }),
    ]);

    res.json({
      success: true,
      data: signals,
      meta: {
        total,
        limit: Number(limit),
        offset: Number(offset),
        hasMore: Number(offset) + signals.length < total,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /signals/:id
export async function getSignalById(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signal = await prisma.signal.findFirst({
      where: { id: req.params.id, userId: req.userId },
      include: { journalEntry: true },
    });

    if (!signal) throw new AppError(404, 'Signal not found');

    res.json({ success: true, data: signal });
  } catch (err) {
    next(err);
  }
}

// POST /signals/:id/confirm
export async function confirmSignal(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signal = await prisma.signal.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!signal) throw new AppError(404, 'Signal not found');
    if (signal.status !== 'NEW') {
      throw new AppError(400, `Signal is already ${signal.status.toLowerCase()}`);
    }

    const { note } = req.body as { note?: string };

    const [updatedSignal] = await prisma.$transaction([
      prisma.signal.update({
        where: { id: signal.id },
        data: { status: 'CONFIRMED', confirmedAt: new Date() },
      }),
      prisma.journalEntry.create({
        data: {
          userId: req.userId!,
          signalId: signal.id,
          action: 'CONFIRMED',
          note: note || null,
        },
      }),
    ]);

    await createAuditLog(
      'SIGNAL_CONFIRMED',
      {
        signalId: signal.id,
        pair: signal.pair,
        direction: signal.direction,
        entry: signal.entry,
        note,
      },
      req.userId,
    );

    logger.info(`Signal confirmed: ${signal.id} by user ${req.userId}`);

    res.json({ success: true, data: updatedSignal });
  } catch (err) {
    next(err);
  }
}

// POST /signals/:id/ignore
export async function ignoreSignal(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const signal = await prisma.signal.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!signal) throw new AppError(404, 'Signal not found');
    if (signal.status !== 'NEW') {
      throw new AppError(400, `Signal is already ${signal.status.toLowerCase()}`);
    }

    const { note } = req.body as { note?: string };

    const [updatedSignal] = await prisma.$transaction([
      prisma.signal.update({
        where: { id: signal.id },
        data: { status: 'IGNORED', ignoredAt: new Date() },
      }),
      prisma.journalEntry.create({
        data: {
          userId: req.userId!,
          signalId: signal.id,
          action: 'IGNORED',
          note: note || null,
        },
      }),
    ]);

    await createAuditLog(
      'SIGNAL_IGNORED',
      { signalId: signal.id, pair: signal.pair, note },
      req.userId,
    );

    res.json({ success: true, data: updatedSignal });
  } catch (err) {
    next(err);
  }
}

// POST /signals/scan — on-demand scan
export async function triggerScan(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: req.userId },
    });

    const pairs      = settings?.favoritePairs?.length
      ? settings.favoritePairs
      : ['EUR_USD', 'GBP_USD', 'USD_JPY'];
    const timeframes = settings?.favoriteTimeframes?.length
      ? settings.favoriteTimeframes
      : ['H1', 'H4'];

    logger.info(`On-demand scan triggered by user ${req.userId}`);

    const count = await runScan(req.userId!, pairs, timeframes);

    res.json({
      success: true,
      data: { message: `Scan complete. ${count} new signal(s) found.`, count },
    });
  } catch (err) {
    next(err);
  }
}