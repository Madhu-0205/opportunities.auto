import type { OpportunityInput, RawOpportunity } from './opportunity.js';

export interface CollectionContext {
  signal: AbortSignal;
  since?: Date;
}

export interface Collector {
  readonly name: string;
  readonly displayName: string;
  readonly sourceUrl: string;
  readonly enabled: boolean;
  collect(context: CollectionContext): Promise<RawOpportunity[]>;
  normalize(raw: RawOpportunity): Promise<Partial<OpportunityInput>> | Partial<OpportunityInput>;
  validate(value: unknown): Promise<OpportunityInput> | OpportunityInput;
}

export interface CollectorModule {
  default?: Collector | Collector[];
  collectors?: Collector[];
}
