import type { Collector, CollectionContext } from '../../types/collector.js';
import type { OpportunityInput, RawOpportunity } from '../../types/opportunity.js';
import { baseNormalize } from '../../core/normalizers/opportunity.js';
import { opportunityInputSchema } from '../../core/validation/opportunity.js';
import { withBrowserPage } from '../shared/playwright.js';

class AICTECollector implements Collector {
  readonly name = 'aicte';
  readonly displayName = 'AICTE';
  readonly sourceUrl =
    'https://internship.aicte-india.org/dashboard/ngo/internship-list.php';
  readonly enabled = true;

  async collect(_context: CollectionContext): Promise<RawOpportunity[]> {
    return withBrowserPage(this.sourceUrl, async (page) => {
      await page.waitForTimeout(5000);

      return page.$$eval(
        '.ropOneDivNew',
        (cards) =>
          cards.map((card) => {
            const title =
              card.querySelector('h2')?.textContent?.trim() ?? '';

            const company =
              card.querySelector('h4')?.textContent?.trim() ?? '';

            const values = Array.from(
              card.querySelectorAll('li span')
            ).map((el) => el.textContent?.trim() ?? '');

            const location = values[1] ?? '';
            const duration = values[3] ?? '';
            const stipend = values[4] ?? '';
            const deadline = values[6] ?? '';

            const href =
              card.querySelector('a.viewdetlBtn')
                ?.getAttribute('href') ?? '';

            const applyLink = new URL(
              href,
              'https://internship.aicte-india.org/'
            ).toString();

            return {
              title,
              company,
              location,
              stipend,
              deadline,
              applyLink,
              sourceName: 'aicte',
              sourceUrl: applyLink,
              type: 'Internship',
              category: 'Internship',
              description:
                `${title} internship at ${company}. Duration: ${duration}. Apply through AICTE portal.`,
              metadata: {
                duration
              }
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

export const aicteCollector = new AICTECollector();
