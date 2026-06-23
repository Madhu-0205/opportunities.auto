import { Worker } from 'bullmq';
import { env } from '../../config/env.js';
import { collectorRegistry } from '../../collectors/registry.js';
import { processCollector } from '../pipeline/processor.js';
import { activeOpportunityIds, expireOpportunities, getOpportunity, updateOpportunity } from '../database/opportunity.repository.js';
import { publishToCampusConnect } from '../publishing/campusconnect.js';
import { redisConnection } from './connection.js';
import { logger } from '../../utils/logger.js';

export function startWorkers(): Worker[] {
  const collection = new Worker('opportunity-collection', async (job) => {
    const collector = collectorRegistry.get(job.data.source as string);
    if (!collector?.enabled) throw new Error(`Unknown or disabled collector: ${job.data.source}`);
    return processCollector(collector);
  }, { connection: redisConnection, concurrency: env.COLLECT_CONCURRENCY });

  const maintenance = new Worker('opportunity-maintenance', async (job) => {
    if (job.name === 'expire') return { expired: await expireOpportunities() };
    if (job.name === 'revalidate-all') return { queued: (await activeOpportunityIds()).length };
    if (job.name === 'revalidate-one') {
      const value = await getOpportunity(job.data.id as string, false);
      if (!value) return { missing: true };
      try {
        const response = await fetch(value.applyLink, { method: 'HEAD', signal: AbortSignal.timeout(15_000), redirect: 'follow' });
        const valid = response.ok || response.status === 405;
        await updateOpportunity(value.id, { verified: valid, metadata: { ...value.metadata, lastValidatedAt: new Date().toISOString(), lastValidationStatus: response.status } });
        return { valid };
      } catch (error) {
        await updateOpportunity(value.id, { verified: false, metadata: { ...value.metadata, lastValidatedAt: new Date().toISOString(), validationError: String(error) } });
        return { valid: false };
      }
    }
    throw new Error(`Unknown maintenance job: ${job.name}`);
  }, { connection: redisConnection, concurrency: 10 });

  const publishing = new Worker('opportunity-publishing', async (job) => {
    const value = await getOpportunity(job.data.id as string, false);
    if (!value) throw new Error('Opportunity not found');
    if (!['approved', 'auto-approved'].includes(value.status)) throw new Error('Opportunity is not approved');
    await publishToCampusConnect(value);
  }, { connection: redisConnection, concurrency: env.PUBLISH_CONCURRENCY });

  for (const worker of [collection, maintenance, publishing]) worker.on('failed', (job, error) => logger.error('Queue job failed', { queue: worker.name, jobId: job?.id, error }));
  return [collection, maintenance, publishing];
}
