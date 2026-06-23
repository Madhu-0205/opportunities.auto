import { z } from 'zod';
import { opportunityTypes } from '../../types/opportunity.js';

const nullableText = z.string().trim().max(500).nullable().optional();
export const opportunityInputSchema = z.object({
  title: z.string().trim().min(2).max(300),
  company: z.string().trim().min(1).max(200),
  description: z.string().trim().min(20).max(100_000),
  summary: z.string().trim().max(1_000).nullable().optional(),
  type: z.enum(opportunityTypes),
  category: z.enum(opportunityTypes),
  location: nullableText,
  remote: z.boolean().default(false),
  stipend: nullableText,
  salary: nullableText,
  skills: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  tags: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  deadline: z.coerce.date().nullable().optional(),
  applyLink: z.string().url().max(2_000),
  sourceName: z.string().trim().min(1).max(100),
  sourceUrl: z.string().url().max(2_000),
  logoUrl: z.string().url().max(2_000).nullable().optional(),
  verified: z.boolean().default(false),
  status: z.enum(['pending', 'approved', 'rejected', 'auto-approved']).default('pending'),
  externalId: z.string().max(500).nullable().optional(),
  metadata: z.record(z.unknown()).optional().default({})
}).strict();

export const opportunityPatchSchema = opportunityInputSchema.partial();

export const opportunityQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  skill: z.string().trim().max(80).optional(),
  location: z.string().trim().max(200).optional(),
  category: z.enum(opportunityTypes).optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'auto-approved']).optional(),
  source: z.string().trim().max(100).optional(),
  remote: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  active: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['created_at', 'deadline', 'view_count']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc')
});
