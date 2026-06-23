import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import type { Collector, CollectorModule } from '../types/collector.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { aicteCollector } from './aicte/index.js';
import { unstopCollector } from './unstop/index.js';
import { scholarshipCollector } from './scholarships/index.js';
import { hackathonCollector } from './hackathons/index.js';
import { careerPageCollectors } from './career-pages/index.js';
import { startupCareerPageCollectors } from './startup-career-pages/index.js';

class CollectorRegistry {
  private values = new Map<string, Collector>();
  register(collector: Collector): void {
    if (this.values.has(collector.name)) throw new Error(`Collector already registered: ${collector.name}`);
    this.values.set(collector.name, collector);
  }
  get(name: string): Collector | undefined { return this.values.get(name); }
  all(): Collector[] { return [...this.values.values()]; }
  enabled(): Collector[] { return this.all().filter((value) => value.enabled); }
}

export const collectorRegistry = new CollectorRegistry();

export async function loadCollectors(): Promise<void> {
  const builtins = [aicteCollector, unstopCollector, scholarshipCollector, hackathonCollector, ...careerPageCollectors(), ...startupCareerPageCollectors()];
  for (const collector of builtins) collectorRegistry.register(collector);
  for (const modulePath of env.COLLECTOR_MODULES.split(',').map((v) => v.trim()).filter(Boolean)) {
    const module = await import(pathToFileURL(resolve(modulePath)).href) as CollectorModule;
    const exported = module.collectors ?? (Array.isArray(module.default) ? module.default : module.default ? [module.default] : []);
    for (const collector of exported) collectorRegistry.register(collector);
    logger.info('Loaded external collector module', { modulePath, count: exported.length });
  }
}
