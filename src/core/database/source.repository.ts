import { query } from './client.js';
import type { Collector } from '../../types/collector.js';

export async function syncSource(collector: Collector): Promise<void> {
  await query(`INSERT INTO sources(name,display_name,base_url,enabled) VALUES($1,$2,$3,$4)
    ON CONFLICT(name) DO UPDATE SET display_name=excluded.display_name,base_url=excluded.base_url,enabled=excluded.enabled`,
    [collector.name, collector.displayName, collector.sourceUrl, collector.enabled]);
}

export async function beginCollectionRun(sourceName: string): Promise<string> {
  return (await query<{ id: string }>(`INSERT INTO collection_runs(source_name,status) VALUES($1,'running') RETURNING id`, [sourceName]))[0]!.id;
}

export async function finishCollectionRunForSource(runId: string, sourceName: string, counts: { collected: number; inserted: number; duplicate: number; invalid: number }): Promise<void> {
  await query(`UPDATE collection_runs SET status='completed',collected_count=$2,inserted_count=$3,duplicate_count=$4,invalid_count=$5,completed_at=now() WHERE id=$1`,
    [runId, counts.collected, counts.inserted, counts.duplicate, counts.invalid]);
  await query(`UPDATE sources SET last_collected_at=now(),last_success_at=now(),consecutive_failures=0,
    total_collected=total_collected+$2,total_inserted=total_inserted+$3 WHERE name=$1`, [sourceName, counts.collected, counts.inserted]);
}

export async function failCollectionRun(runId: string, sourceName: string, error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  await query(`UPDATE collection_runs SET status='failed',error_message=$2,completed_at=now() WHERE id=$1`, [runId, message.slice(0, 5000)]);
  await query(`UPDATE sources SET last_collected_at=now(),consecutive_failures=consecutive_failures+1 WHERE name=$1`, [sourceName]);
}

export async function listSources(): Promise<Record<string, unknown>[]> {
  return query(`SELECT s.*, p.insertion_rate FROM sources s JOIN source_performance p ON p.name=s.name ORDER BY s.name`);
}
