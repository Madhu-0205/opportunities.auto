import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';
import { env } from '../../config/env.js';
import type { OpportunityInput } from '../../types/opportunity.js';
import { opportunityTypes } from '../../types/opportunity.js';
import { logger } from '../../utils/logger.js';

const enrichmentSchema = z.object({
  cleanTitle: z.string().min(2).max(300), summary: z.string().min(10).max(1000),
  skills: z.array(z.string()).max(30), tags: z.array(z.string()).max(30),
  category: z.enum(opportunityTypes), location: z.string().nullable(),
  salary: z.string().nullable(), stipend: z.string().nullable()
});

export interface Enricher { enrich(value: OpportunityInput): Promise<OpportunityInput> }

export class OpenAIEnricher implements Enricher {
  private client?: OpenAI;
  constructor() {
    if (env.OPENAI_API_KEY) this.client = new OpenAI({ apiKey: env.OPENAI_API_KEY, baseURL: env.OPENAI_BASE_URL });
  }

  async enrich(value: OpportunityInput): Promise<OpportunityInput> {
    if (!env.AI_ENRICHMENT_ENABLED || !this.client) return value;
    try {
      const completion = await this.client.beta.chat.completions.parse({
        model: env.OPENAI_MODEL,
        temperature: 0,
        response_format: zodResponseFormat(enrichmentSchema, 'opportunity_enrichment'),
        messages: [
          { role: 'system', content: 'Extract and clean opportunity data. Do not invent compensation, skills, or locations. Preserve the original meaning.' },
          { role: 'user', content: JSON.stringify({ title: value.title, description: value.description.slice(0, 12_000), location: value.location, salary: value.salary, stipend: value.stipend }) }
        ]
      });
      const result = completion.choices[0]?.message.parsed;
      if (!result) return value;
      return { ...value, title: result.cleanTitle, summary: result.summary, skills: result.skills, tags: result.tags,
        category: result.category, type: result.category, location: result.location ?? value.location,
        salary: result.salary ?? value.salary, stipend: result.stipend ?? value.stipend };
    } catch (error) {
      logger.warn('AI enrichment failed; retaining normalized data', { error, source: value.sourceName });
      return value;
    }
  }
}

export const enricher = new OpenAIEnricher();
