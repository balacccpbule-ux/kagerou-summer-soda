// Independent UHD frames in the page. Local JPEG 4:4:4 frame pipe to NVENC.
 // The frame clock is independent of the display refresh rate.
const {open,root,qa}=require('./review.cjs'),fs=require('fs'),path=require('path'),cp=require('child_process'),{once}=require('events'),assert=require('assert/strict');
const {WebSocketServer}=require(process.env.WS_ROOT||'ws');
const {randomUUID}=require('crypto');
const start=Date.now();
(async()=>{
const {browser,page}=await open();
const token='/'+randomUUID();const server=new WebSocketServer({host:'127.0.0.1',path:token,port:0});
try{
 await once(server,'listening');
 for(const fixed of (process.argv[2]?[process.argv[2]==="fixed"]:[false,true])){
  const name=fixed?'固定机位':'平面微移',target=path.join(root,'汽水放晴 4K-'+name+'.mp4');
  if(fs.existsSync(target)){console.log('preserved',name);continue}
  const ff=cp.spawn('ffmpeg.exe',['-hide_banner','-loglevel','error','-nostdin','-n','-r','60','-f','mjpeg','-i','pipe:0','-an','-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','h264_nvenc','-preset','p5','-tune','hq','-rc','constqp','-qp','14','-bf','3','-g','1201','-profile:v','high','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart',target],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const end=once(ff,'close');let count=0;
  server.once('connection',s=>{
    s.on('message',b=>{
      if(count===0)fs.writeFileSync(path.join(qa,name+'首帧.jpg'),b);
      count++;
      if(count%120===0||count===1)console.log(name,count,Math.round((Date.now()-start)/1000)+'s');
      ff.stdin.write(b,()=>s.send(String(count)));
    });
  });
  try{
   await page.evaluate(async({uri,fixed})=>{
    const {render,canvas,settings}=summer;settings.camera=fixed?0:1;
    const socket=new WebSocket(uri);
    await new Promise((res,rej)=>{socket.onopen=res;socket.onerror=rej});
    let sent=0,acked=0,error='',submitted=0;
    socket.onmessage=e=>acked=+e.data;socket.onerror=e=>error='socket';
    const wait=async()=>{if(error)throw Error(error);await new Promise(r=>setTimeout(r,3))};
    if(canvas.width!==3840||canvas.height!==2160)throw Error('wrong canvas');
    try{
      const queue=[];
      async function flush(){
        const frame=await queue.shift();
        if(!frame||frame.type!=='image/jpeg')throw Error('no frame '+sent);
        socket.send(await frame.arrayBuffer());sent++;
      }
      for(let i=0;i<1200;i++){
        while(sent-acked>5)await wait();
        render(((i+194)%1200)/60);
        queue.push(new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.99)));
        if(queue.length>=4)await flush();
      }
      while(queue.length)await flush();
      while(acked<sent)await wait();
    }finally{socket.close()}
   },{fixed,uri:'ws://127.0.0.1:'+server.address().port+token})
  }finally{ff.stdin.end()}
  const [rc]=await end;assert.equal(rc,0);assert.equal(count,1200)
 }
}finally{server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})


