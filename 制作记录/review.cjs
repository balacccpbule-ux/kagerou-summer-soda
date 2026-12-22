const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_ROOT||'playwright-core');
const root=path.dirname(__dirname),web=path.join(root,'Web'),qa=path.join(__dirname,'检查');
async function open(opts={}){
 fs.mkdirSync(qa,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-timer-throttling','--enable-gpu','--use-angle=d3d11','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:3840,height:2160}});
 page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 // Expose internal layers only to the offline development probes. Nothing is added to the package.
 if(opts.layers){
    await page.route('**/breeze.js',route=>{
       let s=fs.readFileSync(path.join(web,'breeze.js'),'utf8');
       s=s.replace('window.summer={sourceSize','window.summer={actor,court,stage,rods,bendRods,guideXYZ,jointData,skinAttributes,gl,edgeAt,leftBorder,rightBorder,sourceSize');
       if(opts.sheets)s=s.replace(' d.putImageData(src,0,0);',' const sv=surface(U,V);sv.getContext("2d").putImageData(back,0,0);window.backSheet=sv;d.putImageData(src,0,0);');
       return route.fulfill({status:200,contentType:'application/javascript',body:s});
    });
 }
 await page.goto(pathToFileURL(path.join(web,'index.html')).href+'?still=0');
 await page.waitForFunction(()=>!!window.summer?.render||document.body.dataset.fault,null,{timeout:15000});
 const fault=await page.evaluate(()=>document.body.dataset.fault||document.body.dataset.gpu);
 if(fault){await browser.close();throw Error(fault)}
 return {browser,page};
}
module.exports={open,root,web,qa};
if(require.main===module)(async()=>{
 const {browser,page}=await open();try{
 const sets={
   uhd:[1020,309,304,241,2.25,2,[.02,2.1,4.5,5.56]],
   drink:[975,488,350,408,1.68,2,[.4,4.5]],
   ears:[850,0,514,252,1.08,2,[.6,2.44,7.3,11.4]],
  iris:[1040,320,250,107,2.69,2,[0,2.4,4.5,5.38]],
  sip:[1100,425,164,108,2.25,3,[0,4.3,6.07]],
  twirl:[824,0,537,245,.92,2,[0,2.51,5.45,7.51]],

   wide:[0,0,1672,941,.82,1,[4.2]],
   light:[0,0,1672,941,.423,2,[0,2.3,3.45,5.4,6.1,7.1,9.32,12.1,13.75,14.41,15.97,18.52]],
   eyes:[1017,277,372,250,1.38,3,[.15,2.18,4.2,5.56,6.18,14.55]],
   hand:[926,714,333,200,1.6,3,[.12,4.2,13.5]],
   face:[976,171,434,379,1.05,3,[.5,2.16,4.35,5.5,6.1,14.8]],
   cup:[980,520,369,421,.93,3,[1.1,4.41,14.4]],
   hair:[324,402,513,369,.83,3,[.82,5.57,7.82]],
 };
 for(let name of process.argv.slice(2)){
 const b=await page.evaluate(([x,y,w,h,k,n,times])=>{
  const c=document.createElement('canvas');const sw=Math.round(k*w),sh=Math.round(k*h);c.width=sw*n;c.height=sh*Math.ceil(times.length/n);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';
  for(let [j,s]of times.entries()){summer.render(s);g.drawImage(summer.canvas,x*3840/1672,y*2160/941,w*3840/1672,h*2160/941,sw*(j%n),sh*Math.floor(j/n),sw,sh)}
  return c.toDataURL('image/jpeg',.967).split(',')[1]
 },sets[name]);fs.writeFileSync(path.join(qa,name+'.jpg'),Buffer.from(b,'base64'))
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})


