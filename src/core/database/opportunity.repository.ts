import type { Opportunity, OpportunityInput, OpportunityQuery } from '../../types/opportunity.js';
import { query } from './client.js';

type DbRow = Record<string, unknown>;
const fields: Record<string, string> = {
  externalId: 'external_id', title: 'title', company: 'company', description: 'description', summary: 'summary',
  type: 'type', category: 'category', location: 'location', remote: 'remote', stipend: 'stipend', salary: 'salary',
  skills: 'skills', tags: 'tags', deadline: 'deadline', applyLink: 'apply_link', sourceName: 'source_name',
  sourceUrl: 'source_url', logoUrl: 'logo_url', verified: 'verified', status: 'status', metadata: 'metadata'
};

function mapRow(row: DbRow): Opportunity {
  return {
    id: row.id as string, externalId: row.external_id as string | null, title: row.title as string,
    company: row.company as string, description: row.description as string, summary: row.summary as string | null,
    type: row.type as Opportunity['type'], category: row.category as Opportunity['category'],
    location: row.location as string | null, remote: row.remote as boolean, stipend: row.stipend as string | null,
    salary: row.salary as string | null, skills: row.skills as string[], tags: row.tags as string[],
    deadline: row.deadline ? new Date(row.deadline as string) : null, applyLink: row.apply_link as string,
    sourceName: row.source_name as string, sourceUrl: row.source_url as string, logoUrl: row.logo_url as string | null,
    verified: row.verified as boolean, status: row.status as Opportunity['status'], metadata: row.metadata as Record<string, unknown>,
    viewCount: Number(row.view_count), publishedAt: row.published_at ? new Date(row.published_at as string) : null,
    createdAt: new Date(row.created_at as string), updatedAt: new Date(row.updated_at as string)
  };
}

export async function createOpportunity(input: OpportunityInput): Promise<Opportunity> {
  const keys = Object.keys(fields) as Array<keyof OpportunityInput>;
  const columns = keys.map((key) => fields[key]);
  const values = keys.map((key) => input[key] ?? null);
  const rows = await query<DbRow>(
    `INSERT INTO opportunities (${columns.join(',')}) VALUES (${values.map((_, i) => `$${i + 1}`).join(',')}) RETURNING *`, values
  );
  return mapRow(rows[0]!);
}

export async function updateOpportunity(id: string, patch: Partial<OpportunityInput>): Promise<Opportunity | null> {
  const entries = Object.entries(patch).filter(([key]) => fields[key]);
  if (!entries.length) return getOpportunity(id, false);
  const values = entries.map(([, value]) => value);
  const sets = entries.map(([key], i) => `${fields[key]}=$${i + 1}`);
  const rows = await query<DbRow>(`UPDATE opportunities SET ${sets.join(',')} WHERE id=$${values.length + 1} RETURNING *`, [...values, id]);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function getOpportunity(id: string, trackView = true): Promise<Opportunity | null> {
  const rows = await query<DbRow>(trackView
    ? `UPDATE opportunities SET view_count=view_count+1 WHERE id=$1 RETURNING *`
    : `SELECT * FROM opportunities WHERE id=$1`, [id]);
  if (trackView && rows[0]) {
    void query(`INSERT INTO analytics_events(opportunity_id,event_type,category,source_name) VALUES($1,'view',$2,$3)`, [id, rows[0].category, rows[0].source_name]).catch(() => undefined);
  }
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function listOpportunities(input: OpportunityQuery): Promise<{ data: Opportunity[]; total: number }> {
  const clauses: string[] = [];
  const values: unknown[] = [];
  const add = (sql: string, value: unknown) => { values.push(value); clauses.push(sql.replace('?', `$${values.length}`)); };
  if (input.q) add(`search_vector @@ websearch_to_tsquery('english', ?)`, input.q);
  if (input.skill) add(`EXISTS (SELECT 1 FROM unnest(skills) s WHERE lower(s)=lower(?))`, input.skill);
  if (input.location) add(`location ILIKE '%' || ? || '%'`, input.location);
  if (input.category) add(`category=?`, input.category);
  if (input.status) add(`status=?`, input.status);
  if (input.source) add(`source_name=?`, input.source);
  if (input.remote !== undefined) add(`remote=?`, input.remote);
  if (input.active) clauses.push(`(deadline IS NULL OR deadline >= now())`);
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = Number((await query<{ count: string }>(`SELECT count(*) FROM opportunities ${where}`, values))[0]?.count ?? 0);
  values.push(input.limit, (input.page - 1) * input.limit);
  const rows = await query<DbRow>(
    `SELECT * FROM opportunities ${where} ORDER BY ${input.sort} ${input.order} NULLS LAST LIMIT $${values.length - 1} OFFSET $${values.length}`, values
  );
  return { data: rows.map(mapRow), total };
}

export async function deleteOpportunity(id: string): Promise<boolean> {
  const rows = await query<{ id: string }>('DELETE FROM opportunities WHERE id=$1 RETURNING id', [id]);
  return rows.length > 0;
}

export async function markPublished(id: string): Promise<void> {
  await query(`UPDATE opportunities SET published_at=now() WHERE id=$1`, [id]);
}

export async function expireOpportunities(): Promise<number> {
  const rows = await query<{ id: string }>(`UPDATE opportunities SET status='rejected', metadata=metadata || '{"expirationReason":"deadline"}'::jsonb
    WHERE deadline < now() AND status IN ('pending','approved','auto-approved') RETURNING id`);
  if (rows.length) await query(`INSERT INTO analytics_events(opportunity_id,event_type) SELECT unnest($1::uuid[]),'expired'`, [rows.map((r) => r.id)]);
  return rows.length;
}

export async function activeOpportunityIds(): Promise<string[]> {
  return (await query<{ id: string }>(`SELECT id FROM opportunities WHERE status IN ('approved','auto-approved') AND (deadline IS NULL OR deadline >= now())`)).map((r) => r.id);
}
