const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright-core');
const root=path.dirname(__dirname),qa=path.join(__dirname,'检查'),pkg=process.argv[2]||path.join(root,'Kagerou_Summer_Soda_4K');
const raw=f=>fs.readFileSync(path.join(pkg,f));
const manifest=JSON.parse(raw('project.json')),fields={...manifest.general.properties};delete fields.schemecolor;
assert.deepEqual(fs.readdirSync(pkg).sort(),['index.html','preview.gif','project.json']);
assert(!('workshopid' in manifest)&&manifest.type==='web');
const html=raw(manifest.file).toString();
assert(!/butterfly|swallowtail|https?:\/\/|[A-Z]:\\|file:\/\/\/|\.exe\b|workshopid|[A-Z]:[\\/]Users[\\/]|\bfetch\s*\(|WebSocket|xmlhttprequest|<script src=/i.test(html));
const decoded=Buffer.from(html.match(/window\.summerImage='data:image\/png;base64,([^']+)'/)[1],'base64');
assert(decoded.equals(fs.readFileSync(path.join(root,'Web','summer.png'))));
const preview=raw(manifest.preview);
assert(preview.length<500000&&preview.toString('ascii',0,3)==='GIF'&&preview.readUInt16LE(6)===256&&preview.readUInt16LE(8)===256);
const result={host:'Edge / offline, simulated WE property callbacks',source:crypto.createHash('sha256').update(decoded).digest('hex'),files:fs.readdirSync(pkg),gifBytes:preview.length};
(async()=>{
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 let err=[];page.on('pageerror',e=>err.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))err.push(r.url().slice(0,60))});
 const file=pathToFileURL(path.join(pkg,manifest.file)).href;
 await page.goto(file);
 await page.waitForFunction(()=>!!window.summer?.render&&summer.status.elapsed>.14||document.body.dataset.fault,null,{timeout:24000});
 const check=await page.evaluate(props=>{
   if(document.body.dataset.fault||document.body.dataset.gpu)throw Error(JSON.stringify(document.body.dataset));
   const l=window.wallpaperPropertyListener, s=window.summer;
   l.setPaused(true);
   if([...s.sourceSize,...s.layers,s.canvas.width,s.canvas.height].join()!=='3840,2160,3840,2160,3840,2160,3840,2160')throw Error('native texture check');
   const defaults={...s.settings};
   l.applyUserProperties(props);
   const mismatch=Object.keys(defaults).filter(k=>s.settings[k]!==defaults[k]);
   const changed=[],bad=[];
   for(const [k,d] of Object.entries(props)){
     const previous={...s.settings},v=d.type==='bool'?false:d.type==='slider'?d.min:'contain';
     l.applyUserProperties({[k]:{value:v}});
     if(k==='screenmode'?document.documentElement.dataset.fit===v:s.settings[k]===(d.type==='bool'?0:v/100))changed.push(k);else bad.push(k);
     if(Object.keys(previous).some(j=>j!==k&&previous[j]!==s.settings[j]))bad.push(k+' touched others');
     l.applyUserProperties({[k]:d});
   }
   l.applyUserProperties({camera:{value:0},leaves:{value:'false'},speed:{value:80}});
   l.applyUserProperties({sip:{value:false},ignore:{value:0}});
   if(s.settings.camera!==0||s.settings.speed!==.8||s.settings.leaves!==0||s.settings.sip!==0||s.translation(1).some(q=>q!==0))bad.push('partial update');
   l.applyUserProperties(props);l.applyGeneralProperties({fps:30});
   s.seek(2.4);return {native:[s.sourceSize,s.layers],changed,bad,mismatch,paused:s.status};
 },fields);
 assert.deepEqual(check.bad,[]);assert.deepEqual(check.mismatch,[]);assert.equal(check.changed.length,Object.keys(fields).length);
 assert.equal(check.paused.fps,30);assert(check.paused.frozen);result.callbackTests=check;
 await page.waitForTimeout(240);
 assert.equal(await page.evaluate(()=>summer.status.elapsed),check.paused.elapsed);
 const layouts=[];
 for(const [w,h] of [[1280,720],[1680,720],[500,840],[1024,768]]){
   await page.setViewportSize({width:w,height:h});
   await page.waitForTimeout(180);
   const data=await page.evaluate(()=>{const c=summer.canvas,b=document.querySelector('#wash');return [c.clientWidth,c.clientHeight,getComputedStyle(c).objectFit,getComputedStyle(b).display,b.naturalWidth,document.documentElement.scrollWidth]});
   assert.deepEqual(data,[w,h,w/h>=1.95?'contain':'cover',w/h>=1.95?'block':'none',3840,w]);layouts.push(data);
   await page.screenshot({path:path.join(qa,'WE-'+w+'x'+h+'.jpg'),quality:91});
 }
 result.layouts=layouts;
 await page.setViewportSize({width:1280,height:720});
 await page.evaluate(()=>{wallpaperPropertyListener.setPaused(false)});
 await page.waitForFunction(()=>summer.status.elapsed>2.72);
 result.resumed=true;
 result.metrics=await page.evaluate(async()=>{
   const l=wallpaperPropertyListener,p=CanvasRenderingContext2D.prototype,fn=p.drawImage;
   let frames=0;p.drawImage=function(...args){const a=fn.apply(this,args);if(this.canvas.id==='summer'&&args[0] instanceof HTMLCanvasElement&&args[0].width===3840)frames++;return a};
   const r={};
   for(const target of [30,60]){
     l.applyGeneralProperties({fps:target});const start=performance.now();frames=0;
     await new Promise(ok=>setTimeout(ok,2100));r[target]=Math.round(1000*frames/(performance.now()-start)*10)/10;
   }
   p.drawImage=fn;return r;
 });
 assert(result.metrics[30]>0&&result.metrics[30]<=32&&result.metrics[60]>0&&result.metrics[60]<=62);
 const fallback=await browser.newPage();
 fallback.on('pageerror',e=>err.push('fallback '+e.message));
 await fallback.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl2'?null:f.call(this,t,...args)}});
 await fallback.goto(file);
 await fallback.waitForFunction(()=>window.summer?.status.elapsed>.14||document.body.dataset.fault);
 result.noGPU=await fallback.evaluate(()=>{if(document.body.dataset.fault)throw Error(document.body.dataset.fault);
 const d=summer.canvas.getContext('2d').getImageData(2720,900,47,47).data;
 return {flag:document.body.dataset.gpu,lit:d.some((v,j)=>j%4!==3&&v>120)}});
 assert(result.noGPU.lit&&result.noGPU.flag==='unavailable');assert.deepEqual(err,[]);result.errors=err;
 fs.writeFileSync(path.join(qa,process.argv[2]?'本地草稿检查.json':'发行目录检查.json'),JSON.stringify(result,null,2));
 console.log(result);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
