import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto('http://localhost:8080/');
  
  const trigger = page.locator('button:has-text("Aviation")');
  console.log('Trigger count:', await trigger.count());
  
  await trigger.hover();
  await page.waitForTimeout(1000);
  
  const viewport = page.locator('[data-radix-navigation-menu-viewport]');
  console.log('Viewport count:', await viewport.count());
  if (await viewport.count() > 0) {
    const box = await viewport.boundingBox();
    console.log('Viewport box:', box);
    const html = await viewport.evaluate(el => el.outerHTML);
    console.log('Viewport HTML:', html.slice(0, 500));
    const parentHtml = await viewport.evaluate(el => el.parentElement.outerHTML);
    console.log('Parent HTML:', parentHtml.slice(0, 500));
  }

  // Check all elements with role="dialog" or navigation content
  const contents = page.locator('[data-state="open"]');
  console.log('Open elements count:', await contents.count());
  for (let i = 0; i < await contents.count(); i++) {
    const text = await contents.nth(i).innerText();
    console.log(`Open element ${i} tag:`, await contents.nth(i).evaluate(el => el.tagName), 'classes:', await contents.nth(i).getAttribute('class'), 'box:', await contents.nth(i).boundingBox());
  }

  await browser.screenshot({ path: 'scratch/nav_hover.png' });
  await browser.close();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
