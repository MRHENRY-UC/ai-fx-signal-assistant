// ============================================================
// Signals Router
// ============================================================
import { Router } from 'express';
import { query, param, body } from 'express-validator';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';
import {
  getSignals,
  getSignalById,
  confirmSignal,
  ignoreSignal,
  triggerScan,
} from './signals.controller';

export const signalsRouter = Router();

// All signal routes require authentication
signalsRouter.use(authenticate);

// GET /signals
signalsRouter.get(
  '/',
  [
    query('pair').optional().isString(),
    query('timeframe').optional().isIn(['M1','M5','M15','M30','H1','H4','D1','W1']),
    query('strategy').optional().isIn(['BREAKOUT','TREND_PULLBACK']),
    query('status').optional().isIn(['NEW','CONFIRMED','IGNORED','EXPIRED']),
    query('riskLevel').optional().isIn(['LOW','MEDIUM','HIGH']),
    query('direction').optional().isIn(['BUY','SELL']),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  validateRequest,
  getSignals,
);

// GET /signals/:id
signalsRouter.get(
  '/:id',
  [param('id').isUUID()],
  validateRequest,
  getSignalById,
);

// POST /signals/:id/confirm
signalsRouter.post(
  '/:id/confirm',
  [
    param('id').isUUID(),
    body('note').optional().isString().isLength({ max: 500 }),
  ],
  validateRequest,
  confirmSignal,
);

// POST /signals/:id/ignore
signalsRouter.post(
  '/:id/ignore',
  [
    param('id').isUUID(),
    body('note').optional().isString().isLength({ max: 500 }),
  ],
  validateRequest,
  ignoreSignal,
);

// POST /signals/scan (on-demand scan trigger)
signalsRouter.post('/scan', triggerScan);