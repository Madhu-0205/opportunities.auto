import type { Collector, CollectionContext } from '../../types/collector.js';
import type { OpportunityInput, RawOpportunity } from '../../types/opportunity.js';
import { baseNormalize } from '../../core/normalizers/opportunity.js';
import { opportunityInputSchema } from '../../core/validation/opportunity.js';
import { withBrowserPage } from '../shared/playwright.js';

class UnstopCollector implements Collector {
  readonly name = 'unstop';
  readonly displayName = 'Unstop';
  readonly sourceUrl = 'https://unstop.com/internship?oppstatus=open';
  readonly enabled = true;

  async collect(_context: CollectionContext): Promise<RawOpportunity[]> {
    return withBrowserPage(this.sourceUrl, async (page) => {
      await page.waitForTimeout(5000);

      return page.$$eval(
        'a.item[href*="/internships/"]',
        (cards) =>
          cards.slice(0, 100).map((card) => {
            const title =
              card.querySelector('h3')?.textContent?.trim() ?? '';

            const company =
              card.querySelector('p.single-wrap')
                ?.textContent
                ?.trim() ?? '';

            const location =
              card.querySelector('.job_location')
                ?.textContent
                ?.trim() ?? '';

            const skills = Array.from(
              card.querySelectorAll('span.font-12')
            )
              .map((el) => el.textContent?.trim())
              .filter(Boolean)
              .filter((v) => !v?.startsWith('+')) as string[];

            const href =
              (card as HTMLAnchorElement).href;

            return {
              title,
              company,
              location,
              skills,
              description:
                `${title} opportunity at ${company}. Apply on Unstop for complete details.`,
              applyLink: href,
              sourceName: 'unstop',
              sourceUrl: href,
              type: 'Internship',
              category: 'Internship'
            };
          })
      );
    });
  }

  normalize(raw: RawOpportunity): Partial<OpportunityInput> {
    return baseNormalize(raw, this.name, this.sourceUrl);
  }

  validate(value: unknown): OpportunityInput {
    return opportunityInputSchema.parse(value);
  }
}

export const unstopCollector = new UnstopCollector();
