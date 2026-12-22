const {open,root,qa}=require('./review.cjs'),path=require('path'),fs=require('fs'),cp=require('child_process');
(async()=>{
 const {browser,page}=await open();
 try{
 const set=await page.evaluate(async()=>{
   const {canvas,render,settings}=summer;
   settings.camera=0;
   const sq=document.createElement('canvas');sq.width=1968;sq.height=1968;
   const d=sq.getContext('2d');d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high';
   let data=[];
   for(let i=0;i<27;i++){
     render(1.005+i/12);
     d.drawImage(canvas,1692,0,1968,1968,0,0,1968,1968);
     data.push(sq.toDataURL('image/jpeg',.995).split(',')[1]);
   }
   return data;
 });
 const frames=set.map(s=>Buffer.from(s,'base64'));
 cp.execFileSync('ffmpeg.exe',['-v','error','-y','-nostdin','-f','mjpeg','-i','pipe:0','-vf','scale=256:256:flags=lanczos,format=rgb24','-frames:v','1',path.join(root,'静态封面.png')],{windowsHide:true,input:frames[0]});
 async function cover(cols,style,out){
   const gif=cp.execFileSync('ffmpeg.exe',['-v','error','-nostdin','-framerate','12','-f','mjpeg','-i','pipe:0','-filter_complex','scale=256:256:flags=lanczos,setsar=1,format=rgb24,split[main][hist];[hist]palettegen=max_colors='+cols+':reserve_transparent=1:stats_mode=full[pal];[main][pal]paletteuse=dither='+style+':diff_mode=rectangle','-an','-loop','0','-f','gif','pipe:1'],{windowsHide:true,input:Buffer.concat(frames),maxBuffer:4000000});
   fs.writeFileSync(out,gif);console.log(path.basename(out),gif.length);return gif
 }
 for(const levels of [252,232,212,190,170]){
   const gif=await cover(levels,'bayer:bayer_scale=4',path.join(qa,'预览'+levels+'.gif'));
   if(gif.length<500000){fs.writeFileSync(path.join(root,'Kagerou_Summer_Soda_4K','preview.gif'),gif);break}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
