// ============================================================
// Express Application Setup
// ============================================================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { authRouter } from './auth/auth.router';
import { signalsRouter } from './signals/signals.router';
import { journalRouter } from './journal/journal.router';
import { settingsRouter } from './settings/settings.router';
import { pairsRouter } from './market-data/pairs.router';
import { candlesRouter } from './market-data/candles.router';
import { notificationsRouter } from './notifications/notifications.router';
import { errorHandler } from './common/error-handler';
import { logger } from './common/logger';

const app = express();

// ── Security middleware ────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// ── Rate limiting ──────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// ── Body parsing ───────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Request logging ────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Health check ───────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ── API Routes ─────────────────────────────────────────────
app.use('/auth', authRouter);
app.use('/signals', signalsRouter);
app.use('/journal', journalRouter);
app.use('/settings', settingsRouter);
app.use('/pairs', pairsRouter);
app.use('/candles', candlesRouter);
app.use('/notifications', notificationsRouter);

// ── 404 handler ────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

// ── Global error handler ───────────────────────────────────
app.use(errorHandler);

export default app;