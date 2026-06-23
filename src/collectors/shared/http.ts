import * as cheerio from 'cheerio';
import { env } from '../../config/env.js';

export async function fetchHtml(url: string, signal: AbortSignal): Promise<cheerio.CheerioAPI> {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(env.COLLECTION_TIMEOUT_MS)]),
    headers: { 'user-agent': 'opportunities.auto/1.0 (+aggregator; contact administrator)', accept: 'text/html,application/xhtml+xml' },
    redirect: 'follow'
  });
  if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return cheerio.load(await response.text());
}

export function absoluteUrl(value: string | undefined, base: string): string | undefined {
  if (!value) return undefined;
  try { return new URL(value, base).toString(); } catch { return undefined; }
}
