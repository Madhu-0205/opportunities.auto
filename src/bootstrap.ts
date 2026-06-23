import { loadCollectors, collectorRegistry } from './collectors/registry.js';
import { syncSource } from './core/database/source.repository.js';

let initialized = false;
export async function bootstrap(): Promise<void> {
  if (initialized) return;
  await loadCollectors();
  await Promise.all(collectorRegistry.all().map(syncSource));
  initialized = true;
}
