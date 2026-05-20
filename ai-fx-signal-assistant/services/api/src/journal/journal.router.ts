// ============================================================
// Journal Router — GET /journal
// ============================================================
import { Router } from 'express';
import { query } from 'express-validator';
import { authenticate } from '../common/auth.middleware';
import { validateRequest } from '../common/validate';
import { getJournal } from './journal.controller';

export const journalRouter = Router();

journalRouter.use(authenticate);

journalRouter.get(
  '/',
  [
    query('action').optional().isIn(['CONFIRMED', 'IGNORED']),
    query('pair').optional().isString(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  validateRequest,
  getJournal,
);