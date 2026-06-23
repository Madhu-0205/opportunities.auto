import { bootstrap } from './bootstrap.js';
import { startWorkers } from './core/queue/workers.js';
import { pool } from './core/database/client.js';
import { logger } from './utils/logger.js';

await bootstrap();
const workers = startWorkers();
logger.info('Queue workers started', { count: workers.length });

async function shutdown(signal: string): Promise<void> {
  logger.info('Worker shutdown started', { signal });
  await Promise.all(workers.map((worker) => worker.close()));
  await pool.end();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
