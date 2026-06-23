import { Queue } from 'bullmq';
import { redisConnection } from './connection.js';

export const collectionQueue = new Queue('opportunity-collection', { connection: redisConnection, defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5_000 }, removeOnComplete: 1000, removeOnFail: 5000 } });
export const maintenanceQueue = new Queue('opportunity-maintenance', { connection: redisConnection, defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5_000 }, removeOnComplete: 1000 } });
export const publishQueue = new Queue('opportunity-publishing', { connection: redisConnection, defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 10_000 }, removeOnComplete: 1000 } });

export async function enqueueCollection(sourceNames: string[]): Promise<string[]> {
  const jobs = await Promise.all(sourceNames.map((source) => collectionQueue.add('collect-source', { source }, { jobId: `manual-${source}-${Date.now()}` })));
  return jobs.map((job) => job.id!);
}
