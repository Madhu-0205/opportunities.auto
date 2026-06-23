import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

const url = 'https://unstop.com/internships';

await withBrowserPage(url, async (page) => {
  await page.waitForTimeout(5000);

  console.log('TITLE:');
  console.log(await page.title());

  console.log('\nURL:');
  console.log(page.url());

  console.log('\nBODY SAMPLE:');
  const text = await page.locator('body').innerText();
  console.log(text.slice(0, 5000));
});
