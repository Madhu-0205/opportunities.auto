import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env, corsOrigins } from './config/env.js';
import { apiRouter } from './api/routes/index.js';
import { asyncHandler, errorHandler, notFound } from './api/middleware/errors.js';
import { checkDatabase } from './core/database/client.js';
import { collectionQueue } from './core/queue/queues.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: false, methods: ['GET', 'POST', 'PUT', 'DELETE'] }));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: env.RATE_LIMIT_WINDOW_MS, limit: env.RATE_LIMIT_MAX, standardHeaders: 'draft-7', legacyHeaders: false }));
app.get('/health', asyncHandler(async (_req, res) => {
  const [database, redis] = await Promise.all([
    checkDatabase(),
    Promise.race([
      collectionQueue.getJobCounts().then(() => true).catch(() => false),
      new Promise<false>((resolve) => setTimeout(() => resolve(false), 2_000))
    ])
  ]);
  const healthy = database && redis;
  res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'degraded', database, redis, timestamp: new Date().toISOString() });
}));
app.use('/', apiRouter);
app.use(notFound);
app.use(errorHandler);
