import { z } from 'zod';
import type { Collector } from '../../types/collector.js';
import { enricher } from '../ai/enricher.js';
import { createOpportunity } from '../database/opportunity.repository.js';
import { beginCollectionRun, failCollectionRun, finishCollectionRunForSource } from '../database/source.repository.js';
import { findDuplicate } from '../deduplication/detector.js';
import { query } from '../database/client.js';
import { logger } from '../../utils/logger.js';
import { publishToCampusConnect } from '../publishing/campusconnect.js';

export interface CollectionResult { source: string; collected: number; inserted: number; duplicate: number; invalid: number }

export async function processCollector(collector: Collector): Promise<CollectionResult> {
  const runId = await beginCollectionRun(collector.name);
  const counts: CollectionResult = { source: collector.name, collected: 0, inserted: 0, duplicate: 0, invalid: 0 };
  try {
    const rawValues = await collector.collect({ signal: AbortSignal.timeout(120_000) });
    counts.collected = rawValues.length;
    for (const raw of rawValues) {
      try {
        const normalized = await collector.normalize(raw);
        const validated = await collector.validate(normalized);
        const value = await collector.validate(await enricher.enrich(validated));
        const match = await findDuplicate(value);
        if (match.duplicate) { counts.duplicate += 1; continue; }
        console.log("DEBUG STATUS:", value.title, value.sourceName, value.status);
        const created = await createOpportunity(value);
        await publishToCampusConnect(created);
        counts.inserted += 1;
        await query(`INSERT INTO analytics_events(opportunity_id,event_type,category,source_name) VALUES($1,'created',$2,$3)`, [created.id, created.category, created.sourceName]);
      } catch (error) {
        counts.invalid += 1;
        logger.warn('Discarded invalid collected opportunity', { source: collector.name, error: error instanceof z.ZodError ? error.flatten() : error });
      }
    }
    await finishCollectionRunForSource(runId, collector.name, counts);
    return counts;
  } catch (error) {
    await failCollectionRun(runId, collector.name, error);
    throw error;
  }
}
