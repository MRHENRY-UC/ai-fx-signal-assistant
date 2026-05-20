// ============================================================
// Settings Router — POST /settings, GET /settings
// ============================================================
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';
import { getSettings, updateSettings } from './settings.controller';

export const settingsRouter = Router();

settingsRouter.use(authenticate);

settingsRouter.get('/', getSettings);

settingsRouter.post(
  '/',
  [
    body('riskLevel').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
    body('favoritePairs').optional().isArray(),
    body('favoritePairs.*').optional().isString(),
    body('favoriteTimeframes').optional().isArray(),
    body('favoriteTimeframes.*').optional().isIn(['M1','M5','M15','M30','H1','H4','D1','W1']),
    body('scanIntervalMinutes').optional().isInt({ min: 5, max: 1440 }),
    body('emailNotifications').optional().isBoolean(),
    body('pushNotifications').optional().isBoolean(),
    body('webPushSubscription').optional().isObject(),
  ],
  validateRequest,
  updateSettings,
);