import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://internship.aicte-india.org/internship-details.php?uid=SU5URVJOU0hJUF8xNzIwNjA0MDI1NjY4ZTU1Nzk3NGZlZQ==',
  async (page) => {
    await page.waitForTimeout(5000);

    console.log('TITLE:');
    console.log(await page.title());

    console.log('\nBODY SAMPLE:\n');

    const text = await page.locator('body').innerText();
    console.log(text.slice(0,6000));
  }
);
