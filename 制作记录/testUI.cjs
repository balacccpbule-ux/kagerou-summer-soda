const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright-core');
const root=path.dirname(__dirname),qa=path.join(__dirname,'检查');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1512,height:914},acceptDownloads:true});
let errs=[];page.on('pageerror',e=>{errs.push(e.message);console.error(e)});page.on('request',r=>{if(r.url().startsWith('http'))errs.push('network')});
page.setDefaultTimeout(27000);
const open=async name=>{
 await page.goto(pathToFileURL(path.join(root,name)).href);
 await page.waitForFunction(()=>window.summer?.render&&summer.status.elapsed>.1);
 assert(await page.evaluate(()=>!document.body.dataset.gpu&&!document.body.dataset.fault));
};
await open('试映与调节.html');
await page.waitForSelector('#camera');
await page.click('#play');assert(await page.evaluate(()=>summer.status.frozen));
await page.click('#compare');assert(await page.isVisible('#still'));await page.click('#compare');
await page.click('#closeup');assert(await page.isVisible('#stage.close'));
await page.screenshot({path:path.join(qa,'近景试映.jpg'),quality:90});
await page.click('#closeup');assert(!(await page.isVisible('#stage.close')));
await page.click('#full');await page.waitForFunction(()=>document.fullscreenElement!==null);await page.evaluate(()=>document.exitFullscreen());
for(let e of ['fixed','drift','fixed']){await page.click('#'+e);assert.equal(await page.evaluate(()=>summer.settings.camera),+(e==='drift'))}
await page.keyboard.press('m');assert.equal(await page.evaluate(()=>summer.settings.camera),1);
await page.click('#reset');
await page.locator('#seek').evaluate(e=>{e.value=13.86;e.dispatchEvent(new Event('input'))});assert.equal(await page.evaluate(()=>+summer.status.elapsed.toFixed(2)),13.86);
await page.screenshot({path:path.join(qa,'试映页.jpg'),quality:90});
for(const b of await page.locator('.marks button').all()){await b.click();assert(!await page.evaluate(()=>summer.status.frozen))}
await page.click('#fixed');await page.click('details summary');await page.click('#leaves');
await page.locator('#gaze').evaluate(e=>{e.value=78;e.dispatchEvent(new Event('input'))});
await page.locator('#shaft').evaluate(e=>{e.value=62;e.dispatchEvent(new Event('input'))});
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
await dl.saveAs(path.join(qa,'自定样本.html'));
await page.setViewportSize({width:393,height:852});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await open('制作记录/检查/自定样本.html');assert.deepEqual(await page.evaluate(()=>[summer.settings.leaves,summer.settings.gaze,summer.settings.shaft,summer.settings.camera]),[0,.78,.62,0]);
await page.setViewportSize({width:3840,height:2160});
await open('汽水放晴 4K-单文件壁纸.html');
await page.keyboard.press('Space');assert(await page.evaluate(()=>summer.status.frozen));await page.keyboard.press('m');assert.equal(await page.evaluate(()=>summer.settings.camera),0);await page.keyboard.press('m');await page.keyboard.press('Space');
await page.dblclick('#summer');await page.waitForFunction(()=>document.fullscreenElement!==null);await page.evaluate(()=>document.exitFullscreen());
await page.waitForFunction(()=>summer.status.elapsed>.5);
const perf=await page.evaluate(async()=>{
 const stamps=[];let last=-1;const start=performance.now();let past=start;
 const p=CanvasRenderingContext2D.prototype,fn=p.drawImage;
 p.drawImage=function(...args){let v=fn.apply(this,args);if(this.canvas.id==='summer'&&args[0] instanceof HTMLCanvasElement&&args[0].width===3840)stamps.push(performance.now());return v};
 await new Promise(r=>setTimeout(r,3500));p.drawImage=fn;return {seconds:(performance.now()-start)/1000,frames:stamps.length,fps:+(stamps.length*1000/(performance.now()-start)).toFixed(2)};
});assert.deepEqual(errs,[]);
const result={studio:'ok',standalone:'ok',custom:'ok',errors:errs,perf};console.log(result);fs.writeFileSync(path.join(qa,'交互检查.json'),JSON.stringify(result,null,2))
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})


