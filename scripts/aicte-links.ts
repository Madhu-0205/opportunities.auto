import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://internship.aicte-india.org/',
  async (page) => {
    await page.waitForTimeout(5000);

    const links = await page.locator('a').evaluateAll(
      els => els.map(e => ({
        text: e.textContent?.trim(),
        href: e.getAttribute('href')
      }))
    );

    console.log(JSON.stringify(links,null,2));
  }
);
