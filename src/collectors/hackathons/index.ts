import { env } from '../../config/env.js';
import { ConfigurableHtmlCollector } from '../shared/configurable-collector.js';

export const hackathonCollector = new ConfigurableHtmlCollector({
  name: 'hackathons', displayName: 'Hackathon Portal', url: env.HACKATHON_SOURCE_URL || 'https://devpost.com/hackathons', enabled: Boolean(env.HACKATHON_SOURCE_URL),
  defaultType: 'Hackathon', selectors: { item: '.hackathon-tile, .challenge-listing, article', title: 'h2, h3, .title', company: '.host, .organization',
    description: '.description, .tagline', location: '.location', deadline: '.deadline, time', applyLink: 'a[href]', logo: 'img' }
});
