// ============================================================
// Notifications Controller
// ============================================================
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../common/prisma';
import { AuthRequest } from '../common/auth.middleware';

// GET /notifications/vapid-public-key
export async function getVapidPublicKey(
  _req: Request,
  res: Response,
): Promise<void> {
  res.json({
    success: true,
    data: { publicKey: process.env.VAPID_PUBLIC_KEY || null },
  });
}

// POST /notifications/subscribe
export async function subscribeWebPush(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { subscription } = req.body;

    await prisma.userSettings.update({
      where: { userId: req.userId },
      data: {
        webPushSubscription: subscription,
        pushNotifications: true,
      },
    });

    res.json({ success: true, data: { message: 'Push subscription saved' } });
  } catch (err) {
    next(err);
  }
}