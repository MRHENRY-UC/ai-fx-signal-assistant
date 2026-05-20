// ============================================================
// Candles Controller — proxies to Python signal engine
// ============================================================
import axios from 'axios';
import { Response, NextFunction } from 'express';
import { AuthRequest } from '../common/auth.middleware';
import { logger } from '../common/logger';

const SIGNAL_ENGINE_URL = process.env.SIGNAL_ENGINE_URL || 'http://localhost:8000';

export async function getCandles(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { pair, timeframe, count = 200 } = req.query as {
      pair: string;
      timeframe: string;
      count?: number;
    };

    const response = await axios.post(
      `${SIGNAL_ENGINE_URL}/candles`,
      { pair, timeframe, count: Number(count) },
      { timeout: 15000 },
    );

    res.json({ success: true, data: response.data });
  } catch (err) {
    logger.error('[CandlesController] Error fetching candles:', err);
    next(err);
  }
}