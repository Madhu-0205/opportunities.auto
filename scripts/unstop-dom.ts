import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://unstop.com/internship?oppstatus=open',
  async (page) => {
    await page.waitForTimeout(5000);

    const html = await page.locator('body').innerHTML();

    const idx = html.indexOf('AI Engineer Internship');

    console.log('INDEX:', idx);

    if (idx > 0) {
      console.log(
        html.substring(
          Math.max(0, idx - 1500),
          Math.min(html.length, idx + 3000)
        )
      );
    }
  }
);
