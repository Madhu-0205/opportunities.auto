import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://internship.aicte-india.org/',
  async (page) => {
    await page.waitForTimeout(5000);

    console.log('TITLE:');
    console.log(await page.title());

    console.log('\nBODY SAMPLE:\n');
    const text = await page.locator('body').innerText();
    console.log(text.slice(0, 5000));
  }
);
