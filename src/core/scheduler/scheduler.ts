import cron from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { collectorRegistry } from '../../collectors/registry.js';
import { activeOpportunityIds } from '../database/opportunity.repository.js';
import { collectionQueue, maintenanceQueue } from '../queue/queues.js';
import { logger } from '../../utils/logger.js';

export function startScheduler(): ScheduledTask[] {
  const tasks = [
    cron.schedule('0 * * * *', async () => {
      for (const source of collectorRegistry.enabled()) await collectionQueue.add('collect-source', { source: source.name }, { jobId: `hourly-${source.name}-${new Date().toISOString().slice(0, 13)}` });
    }),
    cron.schedule('15 2 * * *', async () => {
      const ids = await activeOpportunityIds();
      await maintenanceQueue.addBulk(ids.map((id) => ({ name: 'revalidate-one', data: { id }, opts: { jobId: `revalidate-${id}-${new Date().toISOString().slice(0, 10)}` } })));
    }),
    cron.schedule('30 3 * * 0', async () => { await maintenanceQueue.add('expire', {}, { jobId: `expire-${new Date().toISOString().slice(0, 10)}` }); })
  ];
  logger.info('Scheduler started', { jobs: ['hourly collection', 'daily revalidation', 'weekly expiration'] });
  return tasks;
}
