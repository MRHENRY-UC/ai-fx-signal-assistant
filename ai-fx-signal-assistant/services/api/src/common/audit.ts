// ============================================================
// Audit Log Helper
// ============================================================
import { prisma } from './prisma';
import { logger } from './logger';

export async function createAuditLog(
  event: string,
  payload: Record<string, unknown>,
  userId?: string,
  modelVersion?: string,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        event,
        payload,
        userId: userId || null,
        modelVersion: modelVersion || process.env.MODEL_VERSION || '1.0.0',
      },
    });
  } catch (err) {
    // Audit log failure should never crash the main flow
    logger.error('Failed to write audit log:', err);
  }
}