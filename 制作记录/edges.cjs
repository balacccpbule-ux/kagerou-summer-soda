const {open,qa}=require('./review.cjs'),path=require('path'),fs=require('fs');
(async()=>{const {browser,page}=await open({layers:true,sheets:true});try{
for(const [name,x,y,w,h,s,k] of [['左界',590,425,380,450,2,25],['右界',1325,300,235,560,2,20],['桌沿',215,775,460,100,2,25]]){
const b=await page.evaluate(async([x,y,w,h,s,k])=>{
let c=document.createElement('canvas'); c.width=w*s;c.height=h*s;const d=c.getContext('2d');d.scale(s,s);d.translate(-x,-y);const art=new Image();art.src=window.summerImage;await art.decode();d.drawImage(art,0,0,1672,941);
d.font="7px Consolas";d.fillStyle="#ff465b";d.strokeStyle="#36bfb589";d.lineWidth=.5;
for(let i=Math.ceil(x/k)*k;i<x+w;i+=k){d.beginPath();d.moveTo(i,y);d.lineTo(i,y+h);d.stroke();for(let j=y;j<y+h;j+=k*4){d.fillText(i,i+1,j+8)}}
for(let i=y;i<y+h;i+=k){d.beginPath();d.moveTo(x,i);d.lineTo(x+w,i);d.stroke();for(let j=x;j<x+w;j+=k*6){d.fillText(i,j+2,i-1)}}
d.strokeStyle='#fe1747';d.beginPath();for(let Y=y;Y<y+h;Y++){let edge=summer.edgeAt(x>1200?summer.rightBorder:summer.leftBorder,Y);d.lineTo(edge,Y)}d.stroke();
return c.toDataURL().split(',')[1]},[x,y,w,h,s,k]);fs.writeFileSync(path.join(qa,name+'.png'),Buffer.from(b,'base64'))}
}finally{await browser.close()}})()
