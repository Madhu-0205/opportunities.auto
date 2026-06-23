import type { Request, Response } from 'express';
import { z } from 'zod';
import { query } from '../../core/database/client.js';
import { listSources } from '../../core/database/source.repository.js';
import { collectorRegistry } from '../../collectors/registry.js';
import { collectionQueue, maintenanceQueue } from '../../core/queue/queues.js';
import { activeOpportunityIds } from '../../core/database/opportunity.repository.js';
import { HttpError } from '../middleware/errors.js';

export async function stats(_request: Request, response: Response): Promise<void> {
  const [summary, categories, sources] = await Promise.all([
    query<Record<string, unknown>>('SELECT * FROM opportunity_stats'),
    query<Record<string, unknown>>(`SELECT category,count(*) AS count,sum(view_count) AS views FROM opportunities GROUP BY category ORDER BY views DESC`),
    query<Record<string, unknown>>('SELECT * FROM source_performance ORDER BY total_inserted DESC')
  ]);
  response.json({ data: { summary: summary[0], categories, sources } });
}

export async function sources(_request: Request, response: Response): Promise<void> { response.json({ data: await listSources() }); }

export async function collect(request: Request, response: Response): Promise<void> {
  const body = z.object({ sources: z.array(z.string()).optional() }).parse(request.body ?? {});
  const names = body.sources ?? collectorRegistry.enabled().map((value) => value.name);
  const invalid = names.filter((name) => !collectorRegistry.get(name)?.enabled);
  if (invalid.length) throw new HttpError(400, `Unknown or disabled sources: ${invalid.join(', ')}`, 'INVALID_SOURCE');
  const jobs = await Promise.all(names.map((source) => collectionQueue.add('collect-source', { source })));
  response.status(202).json({ data: { jobs: jobs.map((job) => job.id), sources: names } });
}

export async function revalidate(request: Request, response: Response): Promise<void> {
  const body = z.object({ ids: z.array(z.string().uuid()).max(10_000).optional() }).parse(request.body ?? {});
  const ids = body.ids ?? await activeOpportunityIds();
  const jobs = await maintenanceQueue.addBulk(ids.map((id) => ({ name: 'revalidate-one', data: { id } })));
  response.status(202).json({ data: { queued: jobs.length } });
}
