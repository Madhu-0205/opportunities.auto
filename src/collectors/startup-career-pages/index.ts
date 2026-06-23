import { env, parseJsonEnv } from '../../config/env.js';
import type { Collector } from '../../types/collector.js';
import { ConfigurableHtmlCollector, type HtmlSourceConfig } from '../shared/configurable-collector.js';

export function startupCareerPageCollectors(): Collector[] {
  return parseJsonEnv<HtmlSourceConfig[]>(env.STARTUP_CAREER_PAGE_SOURCES, []).map((config) => new ConfigurableHtmlCollector(config));
}
