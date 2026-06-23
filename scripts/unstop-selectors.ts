import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://unstop.com/internship?oppstatus=open',
  async (page) => {
    await page.waitForTimeout(5000);

    console.log('ARTICLES:', await page.locator('article').count());
    console.log('DIVS:', await page.locator('div').count());

    const links = await page.locator('a').evaluateAll(
      els => els.slice(0,50).map(e => ({
        text: e.textContent?.trim(),
        href: e.getAttribute('href')
      }))
    );

    console.log(JSON.stringify(links,null,2));
  }
);
