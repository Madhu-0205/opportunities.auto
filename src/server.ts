import { createServer } from 'node:http';
import { app } from './app.js';
import { bootstrap } from './bootstrap.js';
import { env } from './config/env.js';
import { pool } from './core/database/client.js';
import { collectionQueue, maintenanceQueue, publishQueue } from './core/queue/queues.js';
import { startScheduler } from './core/scheduler/scheduler.js';
import { logger } from './utils/logger.js';

await bootstrap();
const tasks = startScheduler();
const server = createServer(app);
server.listen(env.PORT, () => logger.info('API server listening', { port: env.PORT, environment: env.NODE_ENV }));

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Graceful shutdown started', { signal });
  await Promise.all(tasks.map((task) => task.stop()));
  server.close();
  await Promise.all([pool.end(), collectionQueue.close(), maintenanceQueue.close(), publishQueue.close()]);
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
