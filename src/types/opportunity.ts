export const opportunityTypes = [
  'Internship', 'Job', 'Freelance', 'Hackathon', 'Scholarship',
  'Fellowship', 'Campus Ambassador', 'Competition', 'Workshop'
] as const;
export type OpportunityType = typeof opportunityTypes[number];
export type ModerationStatus = 'pending' | 'approved' | 'rejected' | 'auto-approved';

export interface RawOpportunity {
  externalId?: string;
  title?: string;
  company?: string;
  description?: string;
  type?: string;
  category?: string;
  location?: string;
  remote?: boolean;
  stipend?: string;
  salary?: string;
  skills?: string[];
  tags?: string[];
  deadline?: string | Date | null;
  applyLink?: string;
  sourceName?: string;
  sourceUrl?: string;
  logoUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface OpportunityInput {
  title: string;
  company: string;
  description: string;
  summary?: string | null;
  type: OpportunityType;
  category: OpportunityType;
  location?: string | null;
  remote: boolean;
  stipend?: string | null;
  salary?: string | null;
  skills: string[];
  tags: string[];
  deadline?: Date | null;
  applyLink: string;
  sourceName: string;
  sourceUrl: string;
  logoUrl?: string | null;
  verified: boolean;
  status: ModerationStatus;
  externalId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface Opportunity extends OpportunityInput {
  id: string;
  viewCount: number;
  publishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OpportunityQuery {
  q?: string;
  skill?: string;
  location?: string;
  category?: OpportunityType;
  status?: ModerationStatus;
  source?: string;
  remote?: boolean;
  active?: boolean;
  page: number;
  limit: number;
  sort: 'created_at' | 'deadline' | 'view_count';
  order: 'asc' | 'desc';
}
