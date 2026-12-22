const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL, fileURLToPath} = require('node:url');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname, '..');

(async () => {
  fs.mkdirSync(path.join(root,'out'),{recursive:true});
  const browser = await chromium.launch({channel:'msedge', headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1280, height:860}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => { if (!req.url().startsWith('file:')) errors.push(req.url()); });
    await page.goto(pathToFileURL(path.join(root,'art/compare.html')).href);
    const tabs = page.locator('nav button');
    const select = page.locator('select');
    for (const [idx,count] of [5,10,10].entries()) {
      await tabs.nth(idx).click();
      assert.equal(await page.locator('option').count(),count);
      for (let i=0; i<count; i++) {
        await select.selectOption({index:i});
        await page.evaluate(() => Promise.all([...document.images].map(img=>img.decode())));
        const urls = await page.locator('a').evaluateAll(links=>links.map(a=>a.href));
        assert(urls.length >= 2);
        for (const url of urls) {
          const file = fileURLToPath(url);
          assert(file.startsWith(root+path.sep) && fs.statSync(file).isFile(),file);
        }
      }
      await page.click('#next');
      assert.equal(await select.evaluate(el=>el.selectedIndex),0);
      await page.click('#prev');
      assert.equal(await select.evaluate(el=>el.selectedIndex),count-1);
    }
    await tabs.first().click();
    const slider = page.locator('input');
    await slider.press('Home');
    assert.equal(await page.locator('figure').evaluate(el=>el.style.getPropertyValue('--cut')),'0%');
    await slider.press('End');
    assert.equal(await page.locator('figure').evaluate(el=>el.style.getPropertyValue('--cut')),'100%');
    await tabs.first().click();
    for (const width of [1280,390]) {
      await page.setViewportSize({width,height:860});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.screenshot({path:path.join(root,'out','compare-'+width+'.jpg')});
    }
    assert.deepEqual(errors,[]);
    console.log('25 offline comparisons, local links, navigation, slider and desktop/mobile widths OK');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
