import type { Collector, CollectionContext } from '../../types/collector.js';
import type { OpportunityInput, RawOpportunity } from '../../types/opportunity.js';
import { baseNormalize } from '../../core/normalizers/opportunity.js';
import { opportunityInputSchema } from '../../core/validation/opportunity.js';
import { absoluteUrl, fetchHtml } from './http.js';

export interface HtmlSourceConfig {
  name: string;
  displayName: string;
  url: string;
  enabled?: boolean;
  selectors: {
    item: string; title: string; company?: string; description?: string; location?: string;
    deadline?: string; applyLink: string; logo?: string; type?: string;
  };
  defaultCompany?: string;
  defaultType?: string;
}

export class ConfigurableHtmlCollector implements Collector {
  readonly name: string;
  readonly displayName: string;
  readonly sourceUrl: string;
  readonly enabled: boolean;
  constructor(private readonly config: HtmlSourceConfig) {
    this.name = config.name; this.displayName = config.displayName; this.sourceUrl = config.url;
    this.enabled = config.enabled ?? Boolean(config.url);
  }

  async collect({ signal }: CollectionContext): Promise<RawOpportunity[]> {
    const $ = await fetchHtml(this.sourceUrl, signal);
    const s = this.config.selectors;
    return $(s.item).map((_i, element) => {
      const item = $(element);
      const text = (selector?: string) => selector ? item.find(selector).first().text().trim() : undefined;
      const href = item.find(s.applyLink).first().attr('href');
      const title = text(s.title);
      const description = text(s.description) || `${title ?? 'Opportunity'} at ${text(s.company) || this.config.defaultCompany || this.displayName}. See the application page for full details.`;
      return {
        title, company: text(s.company) || this.config.defaultCompany, description, location: text(s.location),
        deadline: text(s.deadline), applyLink: absoluteUrl(href, this.sourceUrl), logoUrl: absoluteUrl(item.find(s.logo ?? '').attr('src'), this.sourceUrl),
        type: text(s.type) || this.config.defaultType, sourceName: this.name, sourceUrl: absoluteUrl(href, this.sourceUrl) ?? this.sourceUrl
      } satisfies RawOpportunity;
    }).get();
  }

  normalize(raw: RawOpportunity): Partial<OpportunityInput> { return baseNormalize(raw, this.name, this.sourceUrl); }
  validate(value: unknown): OpportunityInput { return opportunityInputSchema.parse(value); }
}
