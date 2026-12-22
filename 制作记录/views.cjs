const {open,qa}=require('./review.cjs'),path=require('path'),fs=require('fs');
(async()=>{const {browser,page}=await open();try{
for(const [name,x,y,w,h,k,times,n] of [
 ['左发极值',188,405,763,475,1.0,[6.07,16.25],1],
 ['右发极值',1290,216,382,652,1.18,[6.07,15.62],2],
 ['下端',228,756,465,126,1.4,[6.07,16.25],1],
 ['耳侧',823,233,172,205,1.8,[1,12,15.83],3]
]){
if(process.argv.length>2&&!process.argv.includes(name))continue;
const b=await page.evaluate(([x,y,w,h,k,times,n])=>{
 const {canvas,render,settings}=summer;settings.camera=0;settings.leaves=0;settings.hair=1.3;
 const c=document.createElement('canvas'),cw=Math.round(w*k),ch=Math.round(h*k),d=c.getContext('2d');
 c.width=cw*n;c.height=ch*Math.ceil(times.length/n);d.imageSmoothingQuality='high';
 for(let j=0;j<times.length;j++){render(times[j]);d.drawImage(canvas,x*3840/1672,y*2160/941,w*3840/1672,h*2160/941,cw*(j%n),ch*Math.floor(j/n),cw,ch)}
 return c.toDataURL('image/jpeg',.98).split(',')[1]},[x,y,w,h,k,times,n]);fs.writeFileSync(path.join(qa,name+'.jpg'),Buffer.from(b,'base64'))}
}finally{await browser.close()}})()
