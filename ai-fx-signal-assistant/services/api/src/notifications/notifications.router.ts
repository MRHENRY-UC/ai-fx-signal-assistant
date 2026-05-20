// ============================================================
// Notifications Router — web push subscription management
// ============================================================
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';
import { subscribeWebPush, getVapidPublicKey } from './notifications.controller';

export const notificationsRouter = Router();

notificationsRouter.get('/vapid-public-key', getVapidPublicKey);

notificationsRouter.post(
  '/subscribe',
  authenticate,
  [
    body('subscription').isObject(),
    body('subscription.endpoint').isURL(),
    body('subscription.keys').isObject(),
    body('subscription.keys.p256dh').isString(),
    body('subscription.keys.auth').isString(),
  ],
  validateRequest,
  subscribeWebPush,
);