// ============================================================
// Candles Router — GET /candles (proxies to signal engine)
// ============================================================
import { Router } from 'express';
import { query } from 'express-validator';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';
import { getCandles } from './candles.controller';

export const candlesRouter = Router();

candlesRouter.use(authenticate);

candlesRouter.get(
  '/',
  [
    query('pair').notEmpty().isString(),
    query('timeframe').notEmpty().isIn(['M1','M5','M15','M30','H1','H4','D1','W1']),
    query('count').optional().isInt({ min: 10, max: 500 }).toInt(),
  ],
  validateRequest,
  getCandles,
);