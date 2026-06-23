import { env } from '../../config/env.js';
import { ConfigurableHtmlCollector } from '../shared/configurable-collector.js';

export const scholarshipCollector = new ConfigurableHtmlCollector({
  name: 'scholarships', displayName: 'Scholarship Portal', url: env.SCHOLARSHIP_SOURCE_URL || 'https://scholarships.gov.in/', enabled: Boolean(env.SCHOLARSHIP_SOURCE_URL),
  defaultType: 'Scholarship', selectors: { item: '.scholarship, .card, article', title: 'h2, h3, .title', company: '.provider, .organization',
    description: '.description, .card-text', deadline: '.deadline, time', applyLink: 'a[href]', logo: 'img' }
});
