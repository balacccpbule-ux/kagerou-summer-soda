const {open,qa}=require('./review.cjs'),path=require('path'),fs=require('fs');
(async()=>{const {browser,page}=await open({layers:true,sheets:true});try{await page.goto(page.url()+'&slices=1');await page.waitForFunction(()=>window.summer&&window.backSheet);
for(const [name,x,y,w,h,s,k] of [['左片',570,430,400,465,1.5,25],['右片',1340,340,330,550,1.8,20]]){
const b=await page.evaluate(async([x,y,w,h,s,k])=>{
let c=document.createElement('canvas'); c.width=w*s;c.height=h*s;const d=c.getContext('2d');d.scale(s,s);d.translate(-x,-y);const art=new Image();art.src=window.summerImage;await art.decode();d.fillStyle='#2f3e40';d.fillRect(0,0,1672,941);d.drawImage(window.backSheet,0,0,1672,941);
d.font="7px Consolas";d.fillStyle="#ff465b";d.strokeStyle="#36bfb589";d.lineWidth=.5;
for(let i=Math.ceil(x/k)*k;i<x+w;i+=k){d.beginPath();d.moveTo(i,y);d.lineTo(i,y+h);d.stroke();for(let j=y;j<y+h;j+=k*4){d.fillText(i,i+1,j+8)}}
for(let i=y;i<y+h;i+=k){d.beginPath();d.moveTo(x,i);d.lineTo(x+w,i);d.stroke();for(let j=x;j<x+w;j+=k*6){d.fillText(i,j+2,i-1)}}
d.strokeStyle='#fe1747';d.beginPath();for(let Y=y;Y<y+h;Y++){let edge=summer.edgeAt(x>1200?summer.rightBorder:summer.leftBorder,Y);d.lineTo(edge,Y)}d.stroke();
return c.toDataURL().split(',')[1]},[x,y,w,h,s,k]);fs.writeFileSync(path.join(qa,name+'.png'),Buffer.from(b,'base64'))}
}finally{await browser.close()}})()
