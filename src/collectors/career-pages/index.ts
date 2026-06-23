import { env, parseJsonEnv } from '../../config/env.js';
import type { Collector } from '../../types/collector.js';
import { ConfigurableHtmlCollector, type HtmlSourceConfig } from '../shared/configurable-collector.js';

export function careerPageCollectors(): Collector[] {
  return parseJsonEnv<HtmlSourceConfig[]>(env.CAREER_PAGE_SOURCES, []).map((config) => new ConfigurableHtmlCollector(config));
}
