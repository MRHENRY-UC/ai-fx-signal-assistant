// ============================================================
// API Service Entry Point
// ============================================================
import 'dotenv/config';
import app from './app';
import { logger } from './common/logger';
import { connectRedis } from './common/redis';
import { startScheduler } from './scheduler/scan.scheduler';

const PORT = parseInt(process.env.PORT || '3001', 10);

async function bootstrap() {
  try {
    // Connect Redis
    await connectRedis();
    logger.info('Redis connected');

    // Start BullMQ scheduler
    await startScheduler();
    logger.info('Scheduler started');

    app.listen(PORT, () => {
      logger.info(`🚀 AI FX Signal Assistant — API running on port ${PORT}`);
      logger.info(`   Environment: ${process.env.NODE_ENV}`);
      logger.info(`   LLM Provider: ${process.env.LLM_PROVIDER || 'mock'}`);
      logger.info(`   Signal Engine: ${process.env.SIGNAL_ENGINE_URL}`);
    });
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

bootstrap();