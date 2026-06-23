import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://internship.aicte-india.org/dashboard/ngo/internship-list.php',
  async (page) => {
    await page.waitForTimeout(5000);

    const html = await page.locator('body').innerHTML();

    const idx = html.indexOf('MANAGEMENT INTERN TESTING');

    console.log(
      html.substring(
        Math.max(0, idx - 2500),
        Math.min(html.length, idx + 5000)
      )
    );
  }
);
