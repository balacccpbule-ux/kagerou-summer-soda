const {open,root,qa}=require('./review.cjs'),path=require('path'),fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const run=(cmd,a)=>cp.execFileSync(cmd,a,{windowsHide:true,maxBuffer:180*1024*1024});
const rep={};
const file=n=>process.argv[2] ? path.resolve(process.argv[2], n==='固定机位'?'Summer-Soda-4K60-Fixed.mp4':'Summer-Soda-4K60-Drift.mp4') : path.join(root,'汽水放晴 4K-'+n+'.mp4');
for(let n of ['平面微移','固定机位']){
 const src=file(n);
 const {streams:ss,packets}=JSON.parse(run('ffprobe.exe',['-v','error','-show_entries','stream=width,height,r_frame_rate,avg_frame_rate,codec_name,nb_frames,duration,pix_fmt,time_base:packet=pts,dts,duration','-of','json',src]));
 const s=ss[0];assert(ss.length===1&&+s.duration===20&&s.nb_frames==='1200'&&s.width===3840&&s.height===2160&&s.r_frame_rate==='60/1');
 assert(packets.length===1200&&packets.sort((a,b)=>a.pts-b.pts).every((p,i)=>p.pts===i*(+s.time_base.split('/')[1]/60)&&p.duration===(+s.time_base.split('/')[1]/60)));
 const a=run('ffmpeg.exe',['-v','error','-xerror','-i',src,'-vf','scale=448:252:flags=area,format=gray','-f','rawvideo','-']);
 const size=448*252;assert(a.length===1200*size);
 let deltas=[];
 for(let k=0;k<1200;k++){
   let p=k*size,q=((k+1)%1200)*size,e=0;
   for(let j=0;j<size;j++)e+=Math.abs(a[p+j]-a[q+j]);
   deltas.push(e/size);
 }
 const order=deltas.slice().sort((a,b)=>a-b);
 rep[n]={stream:s,bytes:fs.statSync(src).size,frames:a.length/size,duplicateFrames:deltas.filter(d=>d===0).length,meanStep:deltas.reduce((a,b)=>a+b,0)/1200,p95:order[1139],max:order[1199],seam:deltas[1199]};
 console.log(rep[n]);assert(!rep[n].duplicateFrames&&rep[n].seam<order[1199]);
}
const sel=[0,180,245,420,600,754,955,1090,1199];
const gray=n=>run('ffmpeg.exe',['-v','error','-i',file(n),'-vf',"select='"+sel.map(i=>'eq(n,'+i+')').join('+')+"',scale=1920:1080:flags=area,format=gray",'-fps_mode','passthrough','-f','rawvideo','-']);
const a=gray('平面微移'),b=gray('固定机位');
function align(k,X,Y,w,h){
 const W=1920,s=k*W*1080;
 let best=Infinity,bx=0,by=0;
 for(let dy=-3;dy<=3;dy++)for(let dx=-5;dx<=5;dx++){
   let diff=0;for(let y=Y;y<Y+h;y+=2)for(let x=X;x<X+w;x+=2){
     const off=s+y*W+x;
     diff+=Math.abs(a[off+dy*W+dx]-b[off]);
   }
   if(diff<best){best=diff;bx=dx;by=dy}
 }
 return [bx,by]
}
rep.motion=sel.map((frame,k)=>({frame,gate:align(k,454,400,170,160),screen:align(k,1660,84,207,360),eye:align(k,1194,392,231,95),table:align(k,418,999,235,60)}));
console.log('pan samples',rep.motion.length);
(async()=>{
const {page,browser}=await open();try{
rep.web=await page.evaluate(()=>{
 const {settings,translation,render,canvas,framing}=summer;
 const grab=t=>{render(t);return canvas.getContext('2d').getImageData(0,0,3840,2160).data};
 const diff=(a,b,X=0,Y=0,W=3840,H=2160)=>{
   let sum=0,mx=0;
   for(let j=Y;j<Y+H;j++)for(let i=X;i<X+W;i++){
     let k=(j*3840+i)*4,d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]));if(d)sum++;mx=Math.max(mx,d)
   }return [sum,mx]
 };
 const poses=Array.from({length:1201},(_,k)=>translation(k/60));
 const mx=Math.max(...poses.map(p=>Math.abs(p[0]))),my=Math.max(...poses.map(p=>Math.abs(p[1])));
 const step=Math.max(...poses.slice(1).map(([x,y],i)=>Math.hypot(x-poses[i][0],y-poses[i][1])));
 const at0=grab(0),same=diff(at0,grab(20));settings.camera=0;
 const noCam=Math.max(...poses.map((p,i)=>Math.hypot(...translation(i/60))));
 const locked=diff(grab(0),grab(20));
 for(let k in settings)settings[k]=0;
 const inert=diff(grab(1.5),grab(14.1));settings.hair=1.12;let left=grab(.8),right=grab(7.8);
 const stairs=diff(left,right,1212,1370,54,24),blind=diff(left,right,3400,508,232,336),hair=diff(left,right,800,1240,776,436);
 return {maxHorizontal:mx,maxVertical:my,maxStep:step,noCam,framing,same,locked,inert,stairs,blind,hair};
});
console.log(rep.web);fs.writeFileSync(path.join(qa,'成片核验.json'),JSON.stringify(rep,null,2));
const r=rep.web;assert(r.maxHorizontal<3&&r.maxVertical<1.5&&r.maxStep<.04&&r.noCam===0);
assert(!r.same[0]&&!r.locked[0]&&!r.inert[0]&&!r.stairs[0]&&!r.blind[0]&&r.hair[0]>1000);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
