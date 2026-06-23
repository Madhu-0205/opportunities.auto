import { chromium, type Page } from 'playwright';

export async function withBrowserPage<T>(url: string, fn: (page: Page) => Promise<T>): Promise<T> {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ userAgent: 'opportunities.auto/1.0' });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    return await fn(page);
  } finally {
    await browser.close();
  }
}
