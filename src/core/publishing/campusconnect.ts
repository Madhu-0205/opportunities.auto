import type { Opportunity } from '../../types/opportunity.js';
import { env } from '../../config/env.js';
import { markPublished } from '../database/opportunity.repository.js';
import { query } from '../database/client.js';

export async function publishToCampusConnect(value: Opportunity): Promise<void> {
  if (!env.CAMPUSCONNECT_API_URL || !env.CAMPUSCONNECT_API_KEY) {
    throw new Error('CampusConnect API is not configured');
  }

  let statusCode: number | undefined;

  try {
    const response = await fetch(env.CAMPUSCONNECT_API_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
      headers: {
        'content-type': 'application/json',
        'x-internal-key': env.CAMPUSCONNECT_API_KEY
      },
      body: JSON.stringify({
        title: value.title,
        description: value.description,
        company: value.company,
        location: value.location,
        applicationLink: value.applyLink,
        deadline: value.deadline,
        skills: value.skills?.join(', ') ?? null,
        stipend: value.stipend ? Number(value.stipend) : null,
        tags: value.tags?.join(', ') ?? null,
        duration: value.metadata?.duration ?? null
      })
    });

    statusCode = response.status;

    if (!response.ok) {
      throw new Error(
        `CampusConnect returned HTTP ${response.status}: ${await response.text()}`
      );
    }

    await markPublished(value.id);

    await query(
      `INSERT INTO publication_events(opportunity_id,status,response_code)
       VALUES($1,'published',$2)`,
      [value.id, response.status]
    );
  } catch (error) {
    await query(
      `INSERT INTO publication_events(
        opportunity_id,
        status,
        response_code,
        error_message
      ) VALUES($1,'failed',$2,$3)`,
      [
        value.id,
        statusCode ?? null,
        error instanceof Error
          ? error.message.slice(0, 5000)
          : String(error)
      ]
    );

    throw error;
  }
}
