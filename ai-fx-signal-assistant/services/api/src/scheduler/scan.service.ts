// ============================================================
// Scan Service — calls Python signal engine, persists signals
// ============================================================
import axios from 'axios';
import { prisma } from '../common/prisma';
import { logger } from '../common/logger';
import { createAuditLog } from '../common/audit';
import { generateExplanation } from '../llm/llm.service';
import { sendSignalNotification } from '../notifications/notifications.service';
import {
  DISCLAIMER, MODEL_VERSION, DEFAULT_STRATEGIES, SIGNAL_EXPIRY_HOURS,
} from '../common/constants';

const SIGNAL_ENGINE_URL = process.env.SIGNAL_ENGINE_URL || 'http://localhost:8000';

interface CandidateSignal {
  pair: string;
  timeframe: string;
  strategy: string;
  direction: 'BUY' | 'SELL';
  entry: number;
  stop_loss: number;
  take_profit: number;
  rr_ratio: number;
  indicators: Record<string, number>;
  reasons: string[];
  confidence_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
}

interface ScanResponse {
  signals: CandidateSignal[];
  scanned_at: string;
  scan_duration_ms: number;
  errors: string[];
}

export async function runScan(
  userId: string,
  pairs: string[],
  timeframes: string[],
  strategies: string[] = DEFAULT_STRATEGIES,
): Promise<number> {
  const startTime = Date.now();
  logger.info(`[ScanService] Starting scan for user ${userId}: ${pairs.join(',')} / ${timeframes.join(',')}`);

  let scanResponse: ScanResponse;

  try {
    const response = await axios.post<ScanResponse>(
      `${SIGNAL_ENGINE_URL}/scan`,
      {
        pairs,
        timeframes,
        strategies,
        user_id: userId,
      },
      { timeout: 60000 },
    );
    scanResponse = response.data;
  } catch (err) {
    logger.error('[ScanService] Signal engine call failed:', err);
    await createAuditLog('SCAN_ENGINE_ERROR', { error: String(err), pairs, timeframes }, userId);
    throw err;
  }

  logger.info(
    `[ScanService] Engine returned ${scanResponse.signals.length} candidates ` +
    `in ${scanResponse.scan_duration_ms.toFixed(0)}ms`,
  );

  // Persist scan run
  await prisma.scanRun.create({
    data: {
      pairs,
      timeframes,
      strategies,
      signalsFound: scanResponse.signals.length,
      durationMs: scanResponse.scan_duration_ms,
      errors: scanResponse.errors,
    },
  });

  // Get user preferences for LLM context
  const userSettings = await prisma.userSettings.findUnique({
    where: { userId },
  });

  let newSignalCount = 0;

  for (const candidate of scanResponse.signals) {
    try {
      // Deduplicate: skip if same pair/timeframe/strategy/direction signal exists in last 4 hours
      const recentSignal = await prisma.signal.findFirst({
        where: {
          userId,
          pair: candidate.pair,
          timeframe: candidate.timeframe,
          strategy: candidate.strategy,
          direction: candidate.direction,
          createdAt: { gte: new Date(Date.now() - 4 * 60 * 60 * 1000) },
        },
      });

      if (recentSignal) {
        logger.debug(
          `[ScanService] Skipping duplicate signal: ${candidate.pair}/${candidate.timeframe} ${candidate.strategy}`,
        );
        continue;
      }

      // Generate LLM explanation
      const { explanation, llmPrompt, llmResponse } = await generateExplanation(
        {
          pair: candidate.pair,
          timeframe: candidate.timeframe,
          strategy: candidate.strategy,
          direction: candidate.direction,
          entry: candidate.entry,
          stopLoss: candidate.stop_loss,
          takeProfit: candidate.take_profit,
          rrRatio: candidate.rr_ratio,
          confidenceScore: candidate.confidence_score,
          riskLevel: candidate.risk_level,
          indicators: candidate.indicators,
          reasons: candidate.reasons,
        },
        {
          riskLevel: userSettings?.riskLevel || 'MEDIUM',
          favoritePairs: userSettings?.favoritePairs || [],
        },
        userId,
      );

      // Persist signal
      const signal = await prisma.signal.create({
        data: {
          userId,
          pair: candidate.pair,
          timeframe: candidate.timeframe,
          strategy: candidate.strategy,
          direction: candidate.direction,
          entry: candidate.entry,
          stopLoss: candidate.stop_loss,
          takeProfit: candidate.take_profit,
          rrRatio: candidate.rr_ratio,
          indicators: candidate.indicators as object,
          reasons: candidate.reasons,
          confidenceScore: candidate.confidence_score,
          riskLevel: candidate.risk_level,
          status: 'NEW',
          aiExplanation: explanation,
          disclaimer: DISCLAIMER,
          modelVersion: MODEL_VERSION,
          llmPrompt,
          llmResponse,
          expiresAt: new Date(Date.now() + SIGNAL_EXPIRY_HOURS * 60 * 60 * 1000),
        },
      });

      newSignalCount++;

      // Audit log
      await createAuditLog(
        'SIGNAL_CREATED',
        {
          signalId: signal.id,
          pair: signal.pair,
          timeframe: signal.timeframe,
          strategy: signal.strategy,
          direction: signal.direction,
          confidenceScore: signal.confidenceScore,
          riskLevel: signal.riskLevel,
        },
        userId,
        MODEL_VERSION,
      );

      // Send notification
      try {
        await sendSignalNotification(userId, signal);
      } catch (notifErr) {
        logger.warn('[ScanService] Notification failed (non-fatal):', notifErr);
      }

      logger.info(
        `[ScanService] ✓ Signal persisted: ${signal.pair}/${signal.timeframe} ` +
        `${signal.direction} conf=${signal.confidenceScore}`,
      );
    } catch (signalErr) {
      logger.error('[ScanService] Error persisting signal:', signalErr);
    }
  }

  const duration = Date.now() - startTime;
  logger.info(`[ScanService] Scan complete: ${newSignalCount} new signals in ${duration}ms`);

  return newSignalCount;
}

// Expire old signals
export async function expireOldSignals(): Promise<void> {
  const result = await prisma.signal.updateMany({
    where: {
      status: 'NEW',
      expiresAt: { lt: new Date() },
    },
    data: { status: 'EXPIRED' },
  });

  if (result.count > 0) {
    logger.info(`[ScanService] Expired ${result.count} old signals`);
  }
}