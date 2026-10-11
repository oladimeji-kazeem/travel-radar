const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8080/');
  
  const trigger = page.locator('button:has-text("Aviation")');
  console.log('Trigger count:', await trigger.count());
  
  await trigger.hover();
  await page.waitForTimeout(600);
  
  const viewport = page.locator('[data-radix-navigation-menu-viewport]');
  console.log('Viewport count:', await viewport.count());
  if (await viewport.count() > 0) {
    const box = await viewport.boundingBox();
    console.log('Viewport box:', box);
    const html = await viewport.evaluate(el => el.outerHTML);
    console.log('Viewport HTML:', html.slice(0, 400));
    const parentHtml = await viewport.evaluate(el => el.parentElement.outerHTML);
    console.log('Parent HTML:', parentHtml.slice(0, 400));
  }

  const items = page.locator('[data-radix-collection-item]');
  console.log('Collection items count:', await items.count());

  await browser.close();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
