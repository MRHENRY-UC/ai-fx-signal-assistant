// ============================================================
// Pairs Router — GET /pairs
// ============================================================
import { Router } from 'express';
import { authenticate } from '../common/auth.middleware';
import { getPairs } from './pairs.controller';

export const pairsRouter = Router();

pairsRouter.use(authenticate);
pairsRouter.get('/', getPairs);