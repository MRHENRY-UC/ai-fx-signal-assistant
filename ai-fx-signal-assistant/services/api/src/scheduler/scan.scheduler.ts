// ============================================================
// BullMQ Scan Scheduler
// Runs periodic scans for all users based on their settings
// ============================================================
import { Queue, Worker, Job } from 'bullmq';
import { getRedis } from '../common/redis';
import { prisma } from '../common/prisma';
import { runScan, expireOldSignals } from './scan.service';
import { logger } from '../common/logger';

const QUEUE_NAME = 'ai-fx-signal-scan';

let scanQueue: Queue | null = null;
let scanWorker: Worker | null = null;

interface ScanJobData {
  userId: string;
  pairs: string[];
  timeframes: string[];
}

export async function startScheduler(): Promise<void> {
  const connection = getRedis();

  // ── Queue ──────────────────────────────────────────────
  scanQueue = new Queue(QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 2,
      backoff: { type: 'exponential', delay: 5000 },
    },
  });

  // ── Worker ─────────────────────────────────────────────
  scanWorker = new Worker<ScanJobData>(
    QUEUE_NAME,
    async (job: Job<ScanJobData>) => {
      const { userId, pairs, timeframes } = job.data;
      logger.info(`[Scheduler] Processing scan job ${job.id} for user ${userId}`);
      await runScan(userId, pairs, timeframes);
    },
    { connection, concurrency: 3 },
  );

  scanWorker.on('completed', (job) => {
    logger.info(`[Scheduler] Job ${job.id} completed`);
  });

  scanWorker.on('failed', (job, err) => {
    logger.error(`[Scheduler] Job ${job?.id} failed:`, err);
  });

  // ── Recurring master scheduler (every minute) ──────────
  // Checks which users are due for a scan and enqueues jobs
  setInterval(async () => {
    try {
      await scheduleDueScans();
      await expireOldSignals();
    } catch (err) {
      logger.error('[Scheduler] Master tick error:', err);
    }
  }, 60 * 1000); // every 60 seconds

  // Run immediately on startup
  setTimeout(async () => {
    try {
      await scheduleDueScans();
    } catch (err) {
      logger.error('[Scheduler] Initial scan error:', err);
    }
  }, 5000);

  logger.info('[Scheduler] BullMQ scheduler started');
}

async function scheduleDueScans(): Promise<void> {
  if (!scanQueue) return;

  // Get all users with their scan settings
  const users = await prisma.userSettings.findMany({
    where: {
      favoritePairs: { isEmpty: false },
    },
    include: { user: true },
  });

  for (const settings of users) {
    const intervalMs = settings.scanIntervalMinutes * 60 * 1000;
    const jobId = `scan-${settings.userId}`;

    // Check if a job for this user is already waiting/active
    const existingJobs = await scanQueue.getJobs(['waiting', 'active', 'delayed']);
    const alreadyQueued = existingJobs.some((j) => j.id === jobId);

    if (alreadyQueued) continue;

    // Check last scan time from Redis
    const redis = getRedis();
    const lastScanKey = `last_scan:${settings.userId}`;
    const lastScan = await redis.get(lastScanKey);

    if (lastScan) {
      const elapsed = Date.now() - parseInt(lastScan, 10);
      if (elapsed < intervalMs) continue; // Not due yet
    }

    // Enqueue scan job
    const pairs      = settings.favoritePairs.length > 0
      ? settings.favoritePairs
      : ['EUR_USD', 'GBP_USD', 'USD_JPY'];
    const timeframes = settings.favoriteTimeframes.length > 0
      ? settings.favoriteTimeframes
      : ['H1', 'H4'];

    await scanQueue.add(
      'scan',
      { userId: settings.userId, pairs, timeframes },
      { jobId },
    );

    // Update last scan timestamp
    await redis.set(lastScanKey, Date.now().toString());

    logger.info(
      `[Scheduler] Enqueued scan for user ${settings.userId} ` +
      `(${pairs.length} pairs, ${timeframes.length} timeframes)`,
    );
  }
}

export async function enqueueScanNow(
  userId: string,
  pairs: string[],
  timeframes: string[],
): Promise<void> {
  if (!scanQueue) {
    logger.warn('[Scheduler] Queue not initialized, running scan directly');
    await runScan(userId, pairs, timeframes);
    return;
  }

  await scanQueue.add(
    'scan',
    { userId, pairs, timeframes },
    { jobId: `scan-now-${userId}-${Date.now()}` },
  );
}