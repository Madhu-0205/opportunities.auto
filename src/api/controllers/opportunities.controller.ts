import type { Request, Response } from 'express';
import { opportunityInputSchema, opportunityPatchSchema, opportunityQuerySchema } from '../../core/validation/opportunity.js';
import { createOpportunity, deleteOpportunity, getOpportunity, listOpportunities, updateOpportunity } from '../../core/database/opportunity.repository.js';
import { findDuplicate } from '../../core/deduplication/detector.js';
import { HttpError } from '../middleware/errors.js';
import { env } from '../../config/env.js';
import { publishQueue } from '../../core/queue/queues.js';

export async function list(request: Request, response: Response): Promise<void> {
  const query = opportunityQuerySchema.parse(request.query);
  const result = await listOpportunities(query);
  response.json({ ...result, pagination: { page: query.page, limit: query.limit, total: result.total, pages: Math.ceil(result.total / query.limit) } });
}

export async function get(request: Request, response: Response): Promise<void> {
  const value = await getOpportunity(request.params.id!);
  if (!value) throw new HttpError(404, 'Opportunity not found', 'NOT_FOUND');
  response.json({ data: value });
}

export async function create(request: Request, response: Response): Promise<void> {
  const input = opportunityInputSchema.parse(request.body);
  const duplicate = await findDuplicate(input);
  if (duplicate.duplicate) throw new HttpError(409, `Duplicate opportunity (${duplicate.reason})`, 'DUPLICATE');
  const value = await createOpportunity(input);
  if (env.AUTO_PUBLISH && ['approved', 'auto-approved'].includes(value.status)) await publishQueue.add('publish', { id: value.id }, { jobId: `publish-${value.id}` });
  response.status(201).json({ data: value });
}

export async function update(request: Request, response: Response): Promise<void> {
  const patch = opportunityPatchSchema.parse(request.body);
  const value = await updateOpportunity(request.params.id!, patch);
  if (!value) throw new HttpError(404, 'Opportunity not found', 'NOT_FOUND');
  if (env.AUTO_PUBLISH && ['approved', 'auto-approved'].includes(value.status) && !value.publishedAt) await publishQueue.add('publish', { id: value.id }, { jobId: `publish-${value.id}` });
  response.json({ data: value });
}

export async function remove(request: Request, response: Response): Promise<void> {
  if (!await deleteOpportunity(request.params.id!)) throw new HttpError(404, 'Opportunity not found', 'NOT_FOUND');
  response.status(204).send();
}
