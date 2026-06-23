import { query } from '../database/client.js';
import type { OpportunityInput } from '../../types/opportunity.js';
import { env } from '../../config/env.js';

export type DuplicateReason = 'apply_url' | 'source_external_id' | 'company_title' | 'fuzzy_title';
export interface DuplicateMatch { duplicate: boolean; id?: string; reason?: DuplicateReason; similarity?: number }

export async function findDuplicate(value: OpportunityInput): Promise<DuplicateMatch> {
  const rows = await query<{ id: string; reason: DuplicateReason; similarity: number }>(`
    WITH candidates AS (
      SELECT id,
        CASE
          WHEN normalized_apply_link = lower(regexp_replace(split_part($1, '?', 1), '/+$', '')) THEN 'apply_url'
          WHEN $4::text IS NOT NULL AND source_name=$3 AND external_id=$4 THEN 'source_external_id'
          WHEN lower(company)=lower($2) AND lower(title)=lower($5) THEN 'company_title'
          ELSE 'fuzzy_title'
        END::text AS reason,
        similarity(lower(title), lower($5)) AS similarity
      FROM opportunities
      WHERE normalized_apply_link = lower(regexp_replace(split_part($1, '?', 1), '/+$', ''))
         OR ($4::text IS NOT NULL AND source_name=$3 AND external_id=$4)
         OR (lower(company)=lower($2) AND (lower(title)=lower($5) OR similarity(lower(title), lower($5)) >= $6))
      ORDER BY CASE WHEN normalized_apply_link = lower(regexp_replace(split_part($1, '?', 1), '/+$', '')) THEN 0 ELSE 1 END,
               similarity(lower(title), lower($5)) DESC LIMIT 1
    ) SELECT * FROM candidates`,
    [value.applyLink, value.company, value.sourceName, value.externalId ?? null, value.title, env.FUZZY_DUPLICATE_THRESHOLD]
  );
  const match = rows[0];
  return match ? { duplicate: true, id: match.id, reason: match.reason, similarity: Number(match.similarity) } : { duplicate: false };
}

export function diceSimilarity(a: string, b: string): number {
  const left = a.toLowerCase().replace(/\s+/g, ' ').trim();
  const right = b.toLowerCase().replace(/\s+/g, ' ').trim();
  if (left === right) return 1;
  if (left.length < 2 || right.length < 2) return 0;
  const pairs = (v: string) => Array.from({ length: v.length - 1 }, (_, i) => v.slice(i, i + 2));
  const bag = pairs(left); let overlap = 0;
  for (const pair of pairs(right)) { const i = bag.indexOf(pair); if (i >= 0) { overlap += 1; bag.splice(i, 1); } }
  return (2 * overlap) / ((left.length - 1) + (right.length - 1));
}
