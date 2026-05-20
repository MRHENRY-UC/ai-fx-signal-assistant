// ============================================================
// Settings Controller
// ============================================================
import { Response, NextFunction } from 'express';
import { prisma } from '../common/prisma';
import { AuthRequest } from '../common/auth.middleware';
import { createAuditLog } from '../common/audit';

// GET /settings
export async function getSettings(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: req.userId },
    });

    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

// POST /settings
export async function updateSettings(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const {
      riskLevel,
      favoritePairs,
      favoriteTimeframes,
      scanIntervalMinutes,
      emailNotifications,
      pushNotifications,
      webPushSubscription,
    } = req.body;

    const settings = await prisma.userSettings.upsert({
      where: { userId: req.userId! },
      update: {
        ...(riskLevel            !== undefined && { riskLevel }),
        ...(favoritePairs        !== undefined && { favoritePairs }),
        ...(favoriteTimeframes   !== undefined && { favoriteTimeframes }),
        ...(scanIntervalMinutes  !== undefined && { scanIntervalMinutes }),
        ...(emailNotifications   !== undefined && { emailNotifications }),
        ...(pushNotifications    !== undefined && { pushNotifications }),
        ...(webPushSubscription  !== undefined && { webPushSubscription }),
      },
      create: {
        userId: req.userId!,
        riskLevel:           riskLevel           || 'MEDIUM',
        favoritePairs:       favoritePairs        || ['EUR_USD', 'GBP_USD'],
        favoriteTimeframes:  favoriteTimeframes   || ['H1', 'H4'],
        scanIntervalMinutes: scanIntervalMinutes  || 15,
        emailNotifications:  emailNotifications   || false,
        pushNotifications:   pushNotifications    || false,
        webPushSubscription: webPushSubscription  || undefined,
      },
    });

    await createAuditLog(
      'SETTINGS_UPDATED',
      { riskLevel, favoritePairs, favoriteTimeframes, scanIntervalMinutes },
      req.userId,
    );

    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}