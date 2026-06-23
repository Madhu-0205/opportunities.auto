import { withBrowserPage } from '../src/collectors/shared/playwright.ts';

await withBrowserPage(
  'https://internship.aicte-india.org/dashboard/ngo/internship-list.php',
  async (page) => {
    await page.waitForTimeout(5000);

    console.log('TITLE:');
    console.log(await page.title());

    console.log('\nBODY SAMPLE:\n');

    const text = await page.locator('body').innerText();
    console.log(text.slice(0,4000));

    const links = await page.locator('a').evaluateAll(
      els => els
        .map(e => ({
          text: e.textContent?.trim(),
          href: e.getAttribute('href')
        }))
        .filter(v => v.href)
    );

    console.log('\nLINKS:\n');
    console.log(JSON.stringify(links.slice(0,100), null, 2));
  }
);
