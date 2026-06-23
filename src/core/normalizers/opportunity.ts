import type { OpportunityInput, OpportunityType, RawOpportunity } from '../../types/opportunity.js';

const categoryRules: Array<[RegExp, OpportunityType]> = [
  [/intern(ship)?/i, 'Internship'], [/freelance|contract gig/i, 'Freelance'],
  [/hackathon/i, 'Hackathon'], [/scholarship|grant/i, 'Scholarship'],
  [/fellowship/i, 'Fellowship'], [/campus ambassador|student ambassador/i, 'Campus Ambassador'],
  [/competition|contest|challenge/i, 'Competition'], [/workshop|bootcamp|webinar/i, 'Workshop'],
  [/job|engineer|developer|manager|analyst|designer/i, 'Job']
];

export function inferCategory(raw: RawOpportunity): OpportunityType {
  const value = `${raw.type ?? ''} ${raw.category ?? ''} ${raw.title ?? ''}`;
  return categoryRules.find(([pattern]) => pattern.test(value))?.[1] ?? 'Job';
}

export function normalizeUrl(value: string): string {
  const url = new URL(value);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach((key) => url.searchParams.delete(key));
  url.hash = '';
  url.pathname = url.pathname.replace(/\/+$/, '') || '/';
  return url.toString().replace(/\/$/, '');
}

export function baseNormalize(raw: RawOpportunity, sourceName: string, sourceUrl: string): Partial<OpportunityInput> {
  const category = inferCategory(raw);
  const location = raw.location?.replace(/\s+/g, ' ').trim() || null;
  return {
    title: raw.title?.replace(/\s+/g, ' ').trim(),
    company: raw.company?.replace(/\s+/g, ' ').trim() || sourceName,
    description: raw.description?.replace(/\s+/g, ' ').trim(),
    type: category,
    category,
    location,
    remote: raw.remote ?? /remote|work from home/i.test(location ?? ''),
    stipend: raw.stipend?.trim() || null,
    salary: raw.salary?.trim() || null,
    skills: [...new Set((raw.skills ?? []).map((v) => v.trim()).filter(Boolean))],
    tags: [...new Set((raw.tags ?? []).map((v) => v.trim()).filter(Boolean))],
    deadline: raw.deadline ? new Date(raw.deadline) : null,
    applyLink: raw.applyLink ? normalizeUrl(raw.applyLink) : undefined,
    sourceName,
    sourceUrl: raw.sourceUrl ? normalizeUrl(raw.sourceUrl) : sourceUrl,
    logoUrl: raw.logoUrl || null,
    verified: ['unstop', 'aicte'].includes(sourceName),
    status: ['unstop', 'aicte'].includes(sourceName) ? 'auto-approved' : 'pending',
    externalId: raw.externalId || null,
    metadata: raw.metadata ?? {}
  };
}
