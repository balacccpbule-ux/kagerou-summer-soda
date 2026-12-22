// 汽水放晴 / Summer Soda. Values are relative to the quiet default, zero switches an effect off.
'use strict';
(() => {
const settings = {camera:1, shaft:1, leaves:1, gaze:1, expression:1, details:1, cloth:1, grip:1, garden:1.14, wind:1.03, water:1.12, bubbles:1, sun:1, pollen:1, speed:1, blink:1, ears:1, hair:1.12, breath:1, sip:1};
const originalSettings={...settings};
for(const key of Object.keys(settings)){
 const v=window.summerConfig?.[key];if(Number.isFinite(v))settings[key]=Math.max(0,Math.min(1.5,v));
}
const W=1672, H=941, seconds=20, pi=Math.PI, tau=pi*2;
const {sin,cos,pow,max,min}=Math;
const unit=x=>x-Math.floor(x);
const canvas=document.getElementById('summer'), out=canvas.getContext('2d',{alpha:false});
const U=3840,V=2160,ux=U/W,uy=V/H;
const stage=surface(U,V);let ctx=stage.getContext('2d'),gardenOnly=false;
let fps=60, frozen=false, ready=false, stamp=null, elapsed=0, due=0;
const p=new URLSearchParams(location.search);
const manual=p.has('still');if(p.has('fixed'))settings.camera=0;
const art=new Image();
let seed=4539201;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const series=(count,fun)=>Array.from({length:count},(_,i)=>fun(i));
const path=d=>new Path2D(d);
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
const plate=surface(U,V), back=plate.getContext('2d');
// Fingerprint of source layout: screen-left wind bell, small brook and the tall glass.
const paper=path('M111 254 L154 262.5 Q150 281 143.5 304 C136 329 124 372 116 394 L72.8 384 C88 347 102 297 111 254Z');
const thread=path('M135.4 220.4 L140.1 220.8 L134.5 252 L132.3 264 L128.2 263.5 L132.2 244Z');
function paintArt(c,x,y,w,h,dx,dy,dw,dh){
 c.drawImage(art,x*ux,y*uy,w*ux,h*uy,dx,dy,dw,dh);
}
function prepare(){
 back.drawImage(court,0,0);back.setTransform(ux,0,0,uy,0,0);
 // Interpolate across the occluded strip from the foliage just outside both edges.
 // Overlay a feathered matte only along the paper and the string. No colour readback needed.
 const bg=surface(240,442), b=bg.getContext('2d');
 const mask=surface(240,442), m=mask.getContext('2d');
 for(let y=216;y<=421;y++){
   const mid=136-(y-250)*.27;
   const left=Math.floor(mid-34),right=left+67;
   paintArt(b,left-8,y,8,1,0,y,240,1);
   paintArt(b,right,y,8,1,mid+22,y,64,1);
   for(let i=0;i<15;i++){
     b.globalAlpha=(i+1)/16;
     paintArt(b,right,y,8,1,mid-23+3*i,y,3,1);
   }
   b.globalAlpha=1;
 }
 m.save(); m.strokeStyle='#000';m.lineJoin='round';m.lineWidth=25;
 m.filter='blur(4px)';m.fill(paper);m.stroke(paper);m.restore();
 m.save();m.filter='blur(1px)';m.lineWidth=4;m.stroke(thread);m.fill(thread);m.restore();
 m.globalCompositeOperation='source-in';m.filter='blur(2px)';m.drawImage(bg,0,0);
 back.save();back.beginPath();back.rect(0,221,220,208);back.clip();back.drawImage(mask,0,0);back.restore();
}
// A periodic wind load drives three damped oscillators. Let transients decay before recording one loop.
function simulate(){
 const n=seconds*120, dt=1/120, wave=new Float32Array(n*3);
 let bell=0, v=0, ribbon=0, u=0, tree=0, w=0;
 for(let i=-n;i<n;i++){
   let t=i*tau/n;
   const gust=(0.62+0.22*sin(2*t-0.3)+0.16*cos(3*t-0.4));
   const air=gust*(0.76*sin(5*t)+0.55*sin(7*t+1.54)+0.43*sin(3*t+2.35)+0.22*sin(13*t+1.12)+0.09*cos(18*t));
   v+=dt*(39*(0.05*air-bell)-6.9*v);bell+=dt*v;
   u+=dt*(18*(0.177*air-ribbon)-3.6*u-0.36*v);ribbon+=dt*u;
   w+=dt*(32*(air-tree)-6.8*w);tree+=dt*w;
   if(i>=0){wave[3*i]=bell;wave[3*i+1]=ribbon;wave[3*i+2]=tree}
 }
 return (t,k)=>{
   const a=unit(t)*n,j=Math.floor(a);
   return wave[3*j+k]*(1-a+j)+wave[3*((j+1)%n)+k]*(a-j);
 }
}
const air=simulate();
function chime(t,a){
 const b=air(t,0)*settings.wind, f=air(t-0.004,1)*settings.wind;
 ctx.save();ctx.translate(137.7,221);ctx.rotate(b);ctx.translate(-137.7,-221);
 ctx.save();ctx.clip(thread);paintArt(ctx,124,218,20,48,124,218,20,48);ctx.restore();
 ctx.translate(130.3,267.8);ctx.rotate(f-b);
 ctx.transform(1-.045*settings.wind*(1-cos(9*a)),.019*sin(7*a)*settings.wind,0,1,0,0);
 ctx.translate(-130.3,-267.8);ctx.clip(paper);
 paintArt(ctx,69,252,90,145,69,252,90,145);
 ctx.fillStyle='rgba(255,250,188,'+min(.25,max(0,f*1.4))+')';ctx.fillRect(68,245,100,158);ctx.restore();
}
function glow(x,y,rx,ry,color,alpha,rot=0){
 if(alpha<.0005)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(rx,ry);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba('+color+',1)');g.addColorStop(.42,'rgba('+color+',.46)');g.addColorStop(1,'rgba('+color+',0)');
 ctx.fillStyle=g;ctx.globalAlpha=min(1,alpha);ctx.fillRect(-1,-1,2,2);ctx.restore();
}
const ivory='255,249,204',cool='207,247,255',lime='217,255,113';
function glint(x,y,r,alpha,rot=0){
 if(alpha<.01)return;
 glow(x,y,r*2.7,r*2.7,ivory,alpha*.21);
 glow(x,y,r*1.4,r*.12,ivory,alpha,rot);
 glow(x,y,r*.09,r*.82,'255,255,255',alpha*.92,rot);
 glow(x,y,r*.28,r*.28,'255,255,255',alpha*1.15);
}

// Lid profiles measured separately at the two canthi. The iris is occluded, never scaled.
const sat = x=>max(0,min(1,x));
function smooth(x){ x=sat(x); return x*x*(3-2*x); }
const mix=(x,y,b)=>x+(y-x)*b;
function pulse(t,on,close,hold,open) {
 const u=t-on;
 return smooth(u/close)*(1-smooth((u-close-hold)/open));
}
function lids(t){
 return pulse(t,1.39,.096,.041,.169)+pulse(t,5.32,.139,.112,.239)
 +pulse(t,9.08,.092,.048,.147)+.76*pulse(t,9.44,.080,.014,.143)
 +pulse(t,14.34,.158,.163,.265)+pulse(t,18.03,.087,.039,.172);
}
function drinking(t){
 return pulse(t,3.71,.51,.88,.43)+.94*pulse(t,12.84,.60,1.09,.50);
}
const lMask=path('M1047 396 Q1053 388 1060 383 L1060 376 Q1074 377 1080 374 L1095 373 L1114 373 L1126 379 L1136 391 Q1122 414 1099 418 Q1072 422 1054 408Z');
const rMask=path('M1198 365 L1211 348 Q1225 337 1242 333 Q1259 328 1267 326 L1275 334 L1286 338 L1291 341 L1277 356 Q1272 374 1255 378 Q1233 386 1214 378Z');
const fringeL=path('M1053 382 Q1071 376 1076 365 L1081 370 L1098 366 Q1097 373 1090 379 Q1097 377 1103 372 L1114 373 L1107 381 Q1119 375 1127 371 L1126 359 L1058 344Z');
const fringeR=path('M1247 312 Q1259 330 1234 350 Q1256 343 1254 314 L1250 307Z M1259 312 Q1270 339 1284 338 L1282 354 L1298 330 L1288 315Z');
function eyelid(left,b){
 if(b<.007)return;
 const ox=left?1052:1280,oy=left?399:345;
 // x-axis runs from the temporal to the nasal corner; keep the original eye tilt.
 const dx=left?80:-77,dy=left?-10:22;
 const points=(x,y)=>[ox+x*dx/80,oy+dy*x/80+y];
 const X=(x,y)=>points(x,y).join(' '), M=(x,y)=>'M'+X(x,y), L=(x,y)=>'L'+X(x,y);
 const Q=(x,y,u,v)=>'Q'+X(x,y)+' '+X(u,v);
 const C=(x,y,u,v,j,k)=>'C'+X(x,y)+' '+X(u,v)+' '+X(j,k);
 const layer=left?lMask:rMask;
 const blend=smooth(b/.18);
 const pos=left?[1037,359,115,69]:[1186,312,121,79];
 const [sx,sy,sw,sh]=pos;
 const lid=eyeCanvas.getContext('2d');
 lid.setTransform(1,0,0,1,0,0);
 lid.clearRect(0,0,eyeCanvas.width,eyeCanvas.height);
 lid.setTransform(3,0,0,3,-sx*3,-sy*3);
 const paint=(d,c)=>{lid.fillStyle=c;lid.fill(typeof d==='string'?path(d):d)};
 const line=(d,c,w)=>{lid.lineWidth=w;lid.strokeStyle=c;lid.stroke(path(d))};
 const g=lid.createLinearGradient(...points(0,0),...points(78,0));
 for (const [s,c] of (left?[[0,'#c8766a'],[.18,'#e39185'],[.54,'#efaa9c'],[1,'#eec6ba']]:
 [[0,'#d77d71'],[.18,'#ed9e91'],[.55,'#efb0a1'],[1,'#efc8bd']]))g.addColorStop(s,c);
 // Replace the sclera and lash silhouette with shaded skin. Keep the existing lower rim until it lifts.
 lid.save();lid.filter='blur(5.8px)';lid.fillStyle=g;lid.fill(layer);lid.restore();
 lid.save();lid.fillStyle=g;lid.globalAlpha=.83;lid.filter='blur(2.7px)';lid.fill(layer);lid.restore();
 lid.save();lid.clip(layer);
 const skin=lid.createLinearGradient(...points(37,-19),...points(37,21));
 skin.addColorStop(0,'rgba(141,56,55,.24)');skin.addColorStop(.54,'rgba(255,226,214,.21)');skin.addColorStop(1,'rgba(225,139,125,.04)');
 paint(layer,skin);lid.restore();
 const upper=left?[-4,-19,-19,0]:[-2,-16,-16,0];
 const y0=mix(upper[0],1.65,b),y1=mix(upper[1],19.5,b),y2=mix(upper[2],21.4,b),y3=mix(upper[3],7.1,b);
 const lower=left?[1.4,28,25,8]:[1,29,26,7.6];
 const lo=lower.map((z,i)=>mix(z,[1.65,19.5,21.4,7.1][i],b*b));
 const start=M(3,y0), arch=C(21,y1,55,y2,77,y3);
 const lowerArch=C(55,lo[2],21,lo[1],3,lo[0]);
 if(b<.994){
   lid.save();lid.clip(path(start+arch+L(77,lo[3])+lowerArch+'Z'));
   paintArt(lid,sx,sy,sw,sh,sx,sy,sw,sh);
   lid.save();lid.filter='blur(6px)';line(start+arch,'rgba(58,11,30,.58)',7.2);lid.restore();
   lid.restore();
 }
 // Subtle double-fold line stays near the brow as the lid travels.
 lid.save();lid.globalAlpha=b*.44;
 paint(M(11,-11)+Q(41,-25,71,-10)+Q(44,-21.5,11,-11),'#ab4e50');
 paint(M(12,-9)+Q(41,-21,61,-12)+Q(40,-19.5,12,-9),'rgba(176,73,70,.51)');
 lid.restore();
 const width=8.5-3.8*b;
 const inner=mix(y3,y3-.58,b);
 const liner=M(-7,y0-.4-4*b)+Q(1,y0+1.1,5,y0+1.2)+C(24,y1+.9,52,y2+.25,77,inner)+
  C(61,y2-width*.90,23,y1-width*1.08,4,y0-width*.54)+Q(1,y0-1.9-2.5*b,-7,y0-.4-4*b)+'Z';
 lid.save();lid.filter='blur(5px)';lid.translate(0,1.5);paint(liner,'rgba(132,35,46,.61)');lid.restore();
 const ink=lid.createLinearGradient(...points(0,0),...points(78,0));
 for(const [i,c] of [[0,'#57202a'],[.2,'#27111e'],[.43,'#351625'],[.83,'#4d1f2a'],[1,'#a04d46']])ink.addColorStop(i,c);
 paint(liner,ink);
 // Tapered outer lashes follow the cubic arc at the lid margin.
 function lash(q,len,up,thick) {
   const r=1-q, x=3*r*r*r+3*21*r*r*q+3*55*r*q*q+77*q*q*q;
   const y=r*r*r*y0+3*r*r*q*y1+3*r*q*q*y2+q*q*q*y3;
   const l=len*(1-.14*b),h=up*(1-.35*b);
   paint(M(x+thick,y-width*.45)+Q(x-l*.74,y-h*.55,x-l,y-h)+Q(x-l*.44,y-h*.33,x-1,y+.25),ink);
 }
 lash(.097,14,10,5.6);lash(.18,12,13,4.6);lash(.286,8,12.6,4.6);lash(.405,7,9.7,3.9);lash(.54,4,8,3.8);
 paint(M(14,y0-.5)+C(27,y1-width*.33,48,y2-width*.37,62,y3-3+b*6)+C(45,y2-width*.39,26,y1-width*.47,14,y0-.5),'rgba(215,108,91,.53)');
 if(b>.12){lid.save();lid.globalAlpha=b*.82;paint(M(10,5)+Q(2,2,-2,-2)+Q(1,5,14,9),'#3a101b');paint(M(14,7)+Q(6,4,4,2)+Q(7,8,18,11),'#52212c');lid.restore()}
 // At a closed eyelid the near lashes are seen from above, slightly curled past the outer corner.
 if(b>.24){
   lid.save();lid.globalAlpha=smooth((b-.24)/.55)*min(1,settings.details);
   for(const [q,length,tail] of [[.084,9.7,2.1],[.14,9.3,3.6],[.201,7.5,3.3],[.275,7.2,3.2],[.37,4.8,2.9],[.47,3.7,2.3]]){
     const r=1-q, x=3*r*r*r+63*r*r*q+165*r*q*q+77*q*q*q;
     const y=r*r*r*y0+3*r*r*q*y1+3*r*q*q*y2+q*q*q*y3;
     paint(M(x+1.3,y-1.6)+Q(x-length*.47,y+tail*.95,x-length,y+tail)+Q(x-length*.38,y+tail*.22,x-.94,y-1.9),ink);
   }
   paint(M(16,12.1)+Q(30,19.6,45,17.6)+Q(30,20.36,16,12.1),'rgba(255,208,189,.68)');
   lid.restore();
 }
 if(b<.97){lid.globalAlpha=(1-b)*.63;line(M(75,lo[3])+lowerArch,'#ae4c50',1);lid.globalAlpha=1;}
 lid.save(); lid.clip(left?fringeL:fringeR);paintArt(lid,sx,sy,sw,sh,sx,sy,sw,sh);lid.restore();
 ctx.save();ctx.globalAlpha=blend;ctx.imageSmoothingQuality='high';ctx.drawImage(eyeCanvas,0,0,sw*3,sh*3,sx,sy,sw,sh);ctx.restore();
}
const eyeCanvas=surface(380,246);
function face(t){
 let sipping=drinking(t)*settings.sip;
 const b=min(1,settings.blink*lids(t));
 if(b>.006||lids(t-.008)*settings.blink>.006){
    eyelid(true,b);eyelid(false,min(1,settings.blink*lids(t-.008)));
 }
 // A light flush while she pauses to swallow.
 if(sipping>.001){
   ctx.save();ctx.globalCompositeOperation='source-over';
   glow(1120,426,49,24,'233,97,87',sipping*.085,-.20);
   glow(1242,397,28,21,'221,87,80',sipping*.07,-.2);
   glow(1191,488,19,8,'255,224,201',sipping*.15,-.23);
   // Tiny fizz streams near the submerged tube as she sips. The tube is opaque above the float.
   ctx.save();ctx.clip(drink);
   for(let j=0;j<12;j++){
     const u=unit(t*(.85+(j%3)*.15)+j*.267), y=750-u*82;
     const x=1111+(750-y)*.434+(j%2?1:-1)*(10+3.8*cos(2*pi*u+j*5));
     const r=1+.72*sin(j*4);
     ctx.globalAlpha=sat(sipping*.9*sin(pi*u));
     ctx.strokeStyle='#fffcd6';ctx.lineWidth=.82;ctx.beginPath();ctx.arc(x,y,r,2.08,7.24);ctx.stroke();
   }
   ctx.restore();
   ctx.restore();
 }
}

// Each pinna is hinged behind the hair. The cropped tip on the far side continues past the upper frame.
const ears=[
 {x:850,y:20,w:207,h:240,base:[984,171],edge:'M868 41 Q901 85 974 106 L1009 120 L1005 113 L1026 126 L1047 133 L1055 161 990 258 947 251 942 232 L935 237 L944 231 L935 222 L921 211 L928 211 L914 202 L923 207 L908 181 L897 155 L891 138 L896 144 L886 119 L882 109 L886 112 Q872 78 868 41Z'},
 {x:1168,y:-20,w:191,h:247,base:[1253,151],edge:'M1184 118 L1197 95 Q1214 75 1230 58 L1231 63 Q1257 33 1268 6 L1280 -15 L1295 -15 L1299 9 L1304 34 L1305 31 L1311 78 L1315 72 L1317 125 L1323 120 L1318 139 L1325 139 L1316 148 L1315 157 L1324 160 L1314 168 L1322 179 L1311 179 L1317 192 L1307 197 L1304 211 L1260 212 1170 125 1184 121Z'}
];
function prepareEars(){
 for (const e of ears){
   const {x,y,w,h}=e; e.tile=surface(Math.ceil(w*ux),Math.ceil(h*uy));const c=e.tile.getContext('2d');c.scale(e.tile.width/w,e.tile.height/h);
   c.translate(-x,-y);c.save();const cut=path(e.edge);c.clip(cut);c.drawImage(art,0,0,W,H);
   if(y<0)paintArt(c,1260,0,65,1,1260,-18,65,19);
   c.restore();
 }
}
function flick(s,at,scale){
 const u=(s-at)/scale;
 if(u<0||u>1.42)return 0;
 // Elastic recoil at the tip following a quick swivel of the base.
 return pulse(u,.012,.132,.038,.235)-.265*pulse(u,.30,.161,.003,.244)
   +.071*pulse(u,.59,.137,.002,.23);
}
function earPose(s,i){
 let a=i? .76*flick(s,2.53,.96)+flick(s,7.12,1.18)+.56*flick(s,7.7,.80)+.49*flick(s,11.26,.9)+flick(s,16.8,1.12):
   flick(s,2.29,1.13)+.42*flick(s,7.37,.94)+.98*flick(s,11.06,1.06)+.44*flick(s,11.64,.86)+.68*flick(s,16.92,.99);
 const soft=sin(tau*s*.25+i*1.25)*.031+sin(tau*s*.45+i*.7)*.011;
 return (a+soft+.156*drinking(s)*settings.sip+.38*flick(s,i?14.97:15.18,.86)-.30*pulse(s,5.12,.32,.34,.62)*settings.sip)*settings.ears;
}
function moveEars(s){

 for(const [i,e] of ears.entries()){
    const u=earPose(s,i),rot=u*(i?.061:-.083);
    const [x,y]=e.base;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(rot);
    const turn=.19*u;
    ctx.transform(cos(turn),0,(i?-1:1)*.04*sin(turn),cos(.197*u),0,0);
    ctx.translate(-x,-y);
    ctx.drawImage(e.tile,e.x,e.y,e.w,e.h);earLight(i,s,u);
    ctx.restore();
 }
}
// Skinned portrait mesh. Bone weights are painted in source coordinates; the drink, hands and table are pins.
const weights=[
 // Head weight tapers into neck and rests on hand.
 [9,'M827 42 L1335 -42 1349 174 1407 294 1430 326 1368 366 1334 366 1305 370 1277 402 1263 437 1238 465 1217 519 1172 528 1100 513 1042 464 986 458 875 413 928 245Z'],
 // left shoulder
 [16,'M736 626 Q787 548 932 449 Q998 434 1052 561 L1090 700 976 753 873 727 797 731 701 708Z'],
 // far shoulder
 [12,'M1322 470 L1400 443 1462 518 1518 640 1506 782 1449 791 1412 691Z'],
 // chest and brooch, cup occlusion subtracted below
 [12,'M938 655 L1040 528 1185 544 1245 554 1277 673 1271 779 1156 802 1034 750 923 741Z'],
 // blowing hair at three depths
 [10,'M218 846 Q325 770 372 727 L403 640 606 497 704 454 765 402 881 416 976 391 901 471 712 549 411 751 300 849Z'],
 [8,'M233 858 L330 766 473 693 620 595 778 539 899 474 849 556 749 644 742 682 649 767 633 854Z'],
 [8,'M1361 259 Q1431 270 1455 366 L1449 467 1538 572 1644 677 1660 816 1501 829 1516 693 1530 648 1480 526 1376 413Z'],
 // longer curls near the shoulder
 [10,'M330 838 L473 681 653 639 764 539 716 650 641 719 534 833Z'],
 [4,'M859 341 Q915 300 948 233 L993 227 976 437 998 519 975 517 949 426 891 395Z M1333 224 L1371 238 1406 312 1437 295 1426 365 1383 346 1352 339Z'],
 // articulate around contact at the cheek and the fixed thumb
 [4,'M1329 374 L1345 363 1356 416 1353 466 1340 534 1366 589 1345 689 1286 664 1249 554 1232 483 1262 433 1291 424 1292 385Z'],
 [1.8,'M1068 578 Q1086 510 1170 537 L1206 577 1202 701 1153 795 1151 859 1199 875 1194 890 1063 890 1106 763 1071 702Z M1065 574 L1075 550 1103 549 1108 569Z'],
 [5,'M830 849 L895 798 991 813 1042 762 1085 750 1144 797 1145 870 1061 888 921 884Z']
];
function makeMesh(gl,program,spec=weights){
 const spacing=4,nx=Math.ceil(W/spacing)+1,ny=Math.ceil(H/spacing)+1,N=nx*ny,stride=14;
 const mesh=new Float32Array(N*stride), tri=new Uint32Array((nx-1)*(ny-1)*6);
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++){
   const n=j*nx+i;mesh[n*stride]=min(i*spacing,W);mesh[n*stride+1]=min(j*spacing,H);
   if(i+1<nx&&j+1<ny){tri[k++]=n;tri[k++]=n+1;tri[k++]=n+nx;tri[k++]=n+1;tri[k++]=n+nx+1;tri[k++]=n+nx;}
 }
 const layer=surface(nx,ny),m=layer.getContext('2d',{willReadFrequently:true});
 m.setTransform(1/spacing,0,0,1/spacing,.5,.5);
 spec.forEach(([r,shape],k)=>{
    m.clearRect(-6,-6,W+12,H+12);
    m.filter='blur('+(r/spacing)+'px)';m.fill(path(shape));
    const a=m.getImageData(0,0,nx,ny).data;
    for(let v=0;v<N;v++)mesh[v*stride+2+k]=a[v*4+3]/255;
 });
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
 for(let i=0;i<=3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===0?2:4,gl.FLOAT,false,4*stride,4*(i?2+4*(i-1):0))}
 if(spec===weights)bindRods(gl,mesh,N,stride);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tri,gl.STATIC_DRAW);
 return tri.length;
}
const vertex=`#version 300 es
precision highp float;
uniform vec2 pan;
layout(location=0) in vec2 pos;
layout(location=1) in vec4 trunk;
layout(location=2) in vec4 locks;
layout(location=3) in vec4 guards;
uniform vec4 breath;
uniform vec4 sip;
uniform highp sampler2D hinges;
uniform highp int rear;
out vec2 portrait;
layout(location=4) in vec4 rodA;
layout(location=5) in vec4 rodB;
layout(location=6) in vec4 mixA;
layout(location=7) in vec4 mixB;
vec4 pivot(float idx){
 int j=int(idx);
 return mix(texelFetch(hinges,ivec2(j,0),0),texelFetch(hinges,ivec2(j+1,0),0),fract(idx));
}
vec2 curl(){
 vec4 m=vec4(0.);
 for(int i=0;i<4;i++){
  if(mixA[i]>.0)m+=mixA[i]*pivot(rodA[i]);
  if(mixB[i]>.0)m+=mixB[i]*pivot(rodB[i]);
 }
 return pos*m.x+vec2(-pos.y,pos.x)*m.y+m.zw;
}

uniform vec4 attention;
uniform vec4 character;
uniform vec4 gesture;
out vec2 uv;
float disc(vec2 center,vec2 axes) {
 vec2 d=(pos-center)/axes;
 return exp(-dot(d,d));
}

void main(){
 float x=pos.x, y=pos.y;
 uv=pos/vec2(1672.,941.);
 float hand=guards.y, cup=guards.z, grip=guards.w;
 float steady=(1.-cup)*(1.-grip)*(1.-hand);
 // Two shoulders have different ranges, the supporting elbow stays on the counter.
 float lift=breath.x;
 vec2 off=vec2(-1.06,-3.48)*trunk.y*lift;
 off+=vec2(.89,-2.05)*trunk.z*breath.y;
 off+=vec2(-.21,-2.51)*trunk.w*breath.z;
 off+=vec2(-.08,-1.48)*disc(vec2(1219.,634.),vec2(42.,79.))*breath.z;
 off+=vec2(-.32,-1.35)*disc(vec2(1197.,534.),vec2(44.,24.))*sip.z;
 // Lift the cheek on the palm, angle the head around their contact rather than translating the frame.
 vec2 r=pos-vec2(1286.,426.);
 float turn=.0051*breath.w-.0067*sip.x-.0023*sip.z+.012*attention.w-.007*attention.z;
 vec2 head=vec2(-r.y,r.x)*turn+vec2(-.64*breath.w-.83*sip.x,-.47*breath.w+1.1*sip.x);
 float scalp=trunk.x*(1.-.84*hand);
 off+=head*scalp*smoothstep(63.,128.,y);
 off*=steady;
 // Sip and release. At the straw the lips close in first; tension in the cheek and the swallow follow.
 vec2 mouth=vec2(1185.,468.);
 float lip=disc(mouth,vec2(38.,20.));
 float cheek=disc(vec2(1127.,449.),vec2(43.,26.));
 float jaw=disc(vec2(1173.,497.),vec2(64.,20.));
 off+=sip.y*cheek*vec2(2.63,-1.04)+vec2(0.,1.38*sip.z-.95*sip.y)*jaw;
 off+=lip*(vec2(2.17,1.84)*sip.x+(mouth-pos)*vec2(.20,.145)*sip.y);
 off+=disc(vec2(1202.,459.),vec2(14.,12.))*vec2(-1.62,2.09)*sip.y;
 off+=disc(vec2(1138.,517.),vec2(30.,17.))*vec2(.96,-1.58)*sip.z;
 // The straw pivots inside the ice cream. Sample the same motion as the contact at the lips.
 float strawX=1185.-(y-468.)*.29;
 float stem=(1.-smoothstep(4.6,10.,abs(x-strawX)))*smoothstep(463.,474.,y)*(1.-smoothstep(531.,539.,y));
 vec2 lipTarget=vec2(-42.,-101.)*turn+vec2(-.64*breath.w-.83*sip.x,-.47*breath.w+1.1*sip.x)+vec2(2.17,1.84)*sip.x;
 off=mix(off,lipTarget*clamp((537.-y)/69.,0.,1.),stem);
 // Rear hair is articulated independently of the shoulders and of the table.
 if(rear==1){
   float west=1.-step(1100.,x);
   float blend=west*smoothstep(184.,265.,y)*(1.-smoothstep(885.,971.,x))
              +(1.-west)*smoothstep(176.,260.,y)*smoothstep(1327.,1385.,x);
   // At the temple the root follows the moving skull. Beyond the temple,
   // inertia takes over. The end may pass behind the sleeve and counter.
   float mount=west*smoothstep(816.,928.,x)*(1.-smoothstep(405.,542.,y))
                  +(1.-west)*(1.-smoothstep(1336.,1416.,x))*(1.-smoothstep(313.,454.,y));
   off=off*mount+curl()*blend;
 }
 // Preserve the contact with the straw while the outer edges of the mouth curve upwards.
 float joy=attention.z;
 if(rear==0 && x>710. && y>115.){
   float lips=smoothstep(3.,12.,abs(x-1185.));
   off+=joy*lips*(disc(vec2(1201.,460.),vec2(12.,10.5))*vec2(2.25,-4.6)
        +disc(vec2(1173.,465.),vec2(10.,9.))*vec2(-1.16,-2.46));
   off+=joy*(disc(vec2(1250.,399.),vec2(39.,28.))*vec2(-.8,-2.48)
          +disc(vec2(1103.,427.),vec2(44.,21.))*vec2(.64,-2.23));
   off+=vec2(0.,-1.35*attention.w-1.85*joy)*(disc(vec2(1229.,305.),vec2(42.,20.))
          +.57*disc(vec2(1091.,333.),vec2(42.,20.)));
   // Contact: little roll at the cheek, the palm, then the fingertips against the temple.
   off+=gesture.w*(disc(vec2(1263.,456.),vec2(39.,28.))*vec2(-1.19,-1.79)
        +disc(vec2(1305.,406.),vec2(12.,20.))*vec2(-1.05,-2.3)
        +disc(vec2(1337.,389.),vec2(15.,34.))*vec2(-1.82,-2.74)
        +disc(vec2(1342.,451.),vec2(22.,41.))*vec2(-.32,-1.36));
   // Overlapping bangs and a light lock on the cheek. No pressure on the eyes.
   float free=character.x;
   float w=1.-smoothstep(344.,379.,y);
   off+=w*vec2(-3.4,-.34)*free*disc(vec2(1152.,322.),vec2(46.,84.));
   off+=disc(vec2(1187.,365.),vec2(15.,44.))*vec2(-2.73,.91)*free;
   off+=disc(vec2(1067.,445.),vec2(28.,19.))*vec2(-2.17,-1.8)*free;
   off+=disc(vec2(1269.,423.),vec2(19.,18.))*vec2(-1.33,.68)*free;
   // Different phases at the two hems. The collar and the pinned brooch restrain the cloth.
   float cape=disc(vec2(827.,640.),vec2(108.,63.));
   float pleat=disc(vec2(976.,702.),vec2(92.,42.));
   off+=steady*(cape*vec2(-2.97,3.31)*character.y+pleat*vec2(-1.54,1.93)*character.z
       +disc(vec2(1467.,649.),vec2(61.,64.))*vec2(.94,1.85)*character.z
       +disc(vec2(1247.,759.),vec2(54.,48.))*vec2(-3.24,.56)*character.w);
   off+=disc(vec2(1223.,635.),vec2(23.,36.))*character.w*vec2(-.76,.24);
 }
 if(rear==0)off*=1.-smoothstep(807.,831.,y);
 // Individual knuckles articulate against the glass. Keep the bowl, stem, foot and counter still.
 if(y>714. && x>914. && x<1153.){
    float anchor=(1.-smoothstep(1137.,1147.,x))*(1.-smoothstep(860.,875.,y));
    vec2 fingers=gesture.x*(vec2(.47,2.87)*disc(vec2(1081.,770.),vec2(45.,17.))
               +vec2(-.62,2.46)*disc(vec2(1124.,796.),vec2(16.,15.)));
    fingers+=gesture.y*(vec2(1.47,2.09)*disc(vec2(1072.,801.),vec2(51.,16.))
               +vec2(1.61,1.48)*disc(vec2(1114.,830.),vec2(18.,17.)));
    fingers+=gesture.z*vec2(2.3,-1.25)*disc(vec2(1084.,846.),vec2(59.,18.));
    off+=anchor*fingers;
 }
 if(rear==0)off*=smoothstep(0.,28.,1672.-x);
 portrait=pos+off;
 off.y*=smoothstep(0.,25.,y);
 gl_Position=vec4((x+off.x)/836.-1.,1.-(y+off.y)*2./941.,0.,1.);
 gl_Position.xy=gl_Position.xy*1.0036+pan;
}`;
const fragment=`#version 300 es
precision highp float;
uniform sampler2D painting;
uniform vec4 attention;
uniform vec4 lightCycle;
uniform float front;
in vec2 uv;
in vec2 portrait;
uniform highp int rear;
out vec4 color;
vec2 lidArcs(float u,bool left){
 float r=max(0.,u-17.),l=max(0.,-u-9.);
 if(left)return vec2(385.4-.218*u+.0051*u*u+.008*r*r,
     410.55-.261*u-.0034*u*u-.029*l*l-.012*r*r);
 return vec2(350.95-.35*u+.0051*u*u+.006*r*r,
     373.72-.065*u-.001*u*u-.027*r*r-.01*l*l);
}
float splat(vec2 u){return exp(-dot(u,u));}
float ribbon(float p,float w){float q=p/w;return exp(-q*q);}
float brush(vec2 p,float a){
 vec2 v=p+vec2(sin(p.y*.65+a*3.),.61*cos(.83*p.x-2.*a));
 return sin(v.x*.92-v.y*.37)*cos(v.y+.18*v.x)+.53*sin(1.7*v.x+1.9*v.y+.76*sin(2.*a))+.25*cos(3.6*v.x-2.25*v.y);
}
void main(){
 // Reparameterize each original eye between traced lid arcs. Move the iris in this
 // curved space, with the boundary constrained to each lid even at maximum glance.
 if(rear==1){
   float lip=portrait.x<1100.?867.30-.0196*portrait.x:866.95-.0217*portrait.x;
   if(portrait.y>lip+.12) discard;
 }
 vec2 sampleUV=uv;
 if(front>.5 && uv.x>.625 && uv.x<.77 && uv.y>.355 && uv.y<.445){
   vec2 q=uv*vec2(1672.,941.);
   bool left=q.x<1165.;
   float u=q.x-(left?1096.:1236.);
   vec2 bounds=lidArcs(u,left);
   float h=max(1.,bounds.y-bounds.x);
   float v=(q.y-bounds.x)/h;
   float rim=min(q.y-bounds.x,bounds.y-q.y);
   float fall=left?smoothstep(-32.,-21.,u)*(1.-smoothstep(19.,34.,u)):smoothstep(-31.,-21.,u)*(1.-smoothstep(22.,36.,u));
   float k=smoothstep(-2.4,1.6,rim)*fall;
   float dx=attention.x*k;
   vec2 tap=lidArcs(u-dx,left);
   float mapped=mix(tap.x,tap.y,v);
   float vertical=attention.y*k*smoothstep(0.,6.5,rim);
   if(k>0.)sampleUV=vec2(q.x-dx,mapped-vertical)/vec2(1672.,941.);
 }
 vec4 src=texture(painting,sampleUV);
 vec3 c=src.rgb;
 float al=src.a;
 if(al<.0001){color=src;return;}
 vec2 p=uv*vec2(1672.,941.);
 float x=p.x,y=p.y;
 float t=lightCycle.x, wind=lightCycle.y, power=lightCycle.z;
 float wave=.43+.23*cos(t*2.-2.7)+.21*sin(3.*t+.34)+.13*sin(t*5.-.2);
 float shaft=lightCycle.w;
 float bright=dot(c,vec3(.22,.70,.08))/al;
 vec3 gold=vec3(1.,.88,.53);
 vec3 mint=vec3(.69,.95,.52);
 vec3 cool=vec3(.14,.23,.23);
 float table=smoothstep(859.,871.,y+.02*x);
 float tree=0.;
 if(front<.5){
   float top=1.-smoothstep(115.,185.,y+.11*x);
   float zone=(1.-table)*(1.-top)*(1.-smoothstep(1080.,1380.,x));
   vec2 d=p-vec2(899.,-183.);
   float rr=pow((y+183.)/540.,.79);
   float f=(d.x+.824*d.y + 15.*wind + 20.*sin(t*2.))/rr;
   float slant=ribbon(f+85.,117.)*.51+ribbon(f-198.,51.)*.43+ribbon(f-12.,41.)*.67+ribbon(f+224.,29.)*.36;
   slant+=.32*ribbon(f+117.,10.)+.22*ribbon(f+175.,5.)+.23*ribbon(f-131.,13.)+.27*ribbon(f-164.,22.);
   float bark=brush(vec2(.0105*x,.014*y)+vec2(.43*wind+.4*sin(t*2.),.29*cos(3.*t)),t);
   float mottling=smoothstep(-.4,1.,bark);
   float windows=zone*(.38+.62*smoothstep(.06,.68,bright));
   c*=1.+(.17*wave+.126*mottling-.139)*windows*power;
   c+=mint*al*.081*windows*power*mottling;
   float rays=slant*(.128+.217*wave)*zone*smoothstep(50.,210.,y)*(1.-.74*smoothstep(288.,818.,y))*shaft;
   // Dust scattering drifts in front of the green shade, never across the eyes.
   c+=vec3(1.,.988,.796)*rays*(vec3(al)-c*.87);
   float sun=splat((p-vec2(763.,189.))/vec2(307.,231.));
   c+=sun*gold*(.038+.086*wave)*shaft*al*zone;
   // Window of sun across the bamboo slats.
   c+=splat((p-vec2(1603.,270.+44.*wind))/vec2(120.,180.))*gold*(.025+.083*wave)*power*al;
   float caustic=splat((p-vec2(375.,778.))/vec2(248.,99.));
   c+=caustic*vec3(.64,.94,1.)*.07*power*(1.-table)*(.55+.45*sin(t*7.+x*.02))*al;
 } else {
   // Soft secondary bounce along the outside of the hair and the sleeve.
   float border=splat((p-vec2(827.,449.))/vec2(326.,415.));
   float edge=splat((p-vec2(1201.,101.))/vec2(265.,159.));
   c+=power*(.048+.119*wave)*(border+.48*edge)*al*gold*(.39+.81*bright);
   float silk=splat((p-vec2(778.+22.*wind,734.))/vec2(122.,89.));
   c+=silk*power*gold*al*(.046+.033*sin(t*4.));
 }
 // The counter is split across both source textures. Keep one light field on the two halves.
 if(table>.001){
   vec2 q=vec2(.025*x,.094*y)+vec2(wind*.57+.43*sin(2.*t),.52*cos(2.*t))+.3*vec2(sin(y*.08),cos(x*.014));
   float cut=brush(q,t);
   float dapple=smoothstep(.19,1.05,cut)*splat((p-vec2(491.,874.))/vec2(509.,179.));
   float highlight=smoothstep(.50,.96,bright);
   c+=power*table*(vec3(al)-.87*c)*gold*(.29*dapple*(.58+wave)+.18*highlight*wave);
   float delta=x-1173.-2.1*(y-890.);
   float shine=ribbon(delta+wind*6.,62.)*smoothstep(883.,895.,y)*(1.-smoothstep(910.,958.,y));
   float ca=.54+.16*sin(delta*.094+wind)+.19*sin(delta*.31+1.2*cos(3.*t))+.13*sin(delta*.55-2.*t);
   c+=vec3(.52,.79,.086)*ca*shine*(.53+.28*sin(2.*t+.4))*power*al;
 }
 vec2 vign=2.*uv-1.;
 c*=1.-power*.048*pow(dot(vign,vign)*.5,2.0);
 color=vec4(min(c,vec3(al)),al);
}`;

// Rest centerlines traced from the 4K illustration, expressed in camera units.
// Inputs are response width, wind compliance, stiffness and rest vertices. A shared
// breeze reaches each successive joint later. The curves themselves are not scaled.
const fiberSpecs=[
 ['west flyaway',13,.069,8, 942,256,923,295,887,327,879,311,858,307],
 ['west temple',15,.085,7, 952,257,912,312,885,350,880,375,889,392,915,381],
 ['ear to loop',17,.051,6.1, 940,303,908,374,873,417,846,456,820,470,782,479],
 ['upper ring',24,.087,6.7, 938,381,916,416,882,442,855,451,823,444,786,435,753,442,737,457,735,475,746,494,764,510],
 ['ribbon',27,.058,5.7, 932,415,895,451,861,481,816,500,781,502,744,493,693,493,655,507,624,537,612,575,617,609,633,632],
 ['long outer bow',25,.04,5.6, 931,425,889,467,844,505,790,526,730,522,673,523,618,534,568,553,511,588,467,629,434,679,424,703,432,732],
 ['thin outer bow',11,.047,6.9, 916,435,847,504,791,527,714,522,638,530,567,553,491,607,435,646,401,689,391,722,405,739,428,739],
 ['middle filament',12,.046,6.25, 910,450,834,504,766,543,681,584,602,622,539,659,491,695,460,730,448,746],
 ['west trailing edge',20,.036,4.7, 904,453,842,510,756,558,661,611,578,660,492,701,422,735,358,764,307,791,273,821,247,864,240,909],
 ['outer silk',33,.031,4.25, 908,440,863,491,790,541,710,584,633,628,560,669,472,707,405,742,364,778,340,821,341,864,354,911],
 ['rear curl',17,.039,4.86, 906,453,838,503,746,571,643,625,528,685,465,712,414,754,393,786,411,809],
 ['inner gold',27,.036,3.9, 927,425,886,476,827,517,749,564,667,614,569,660,501,699,458,745,446,783,456,821,499,862,528,904],
 ['low curl',19,.033,5.5, 912,451,845,505,746,571,634,636,576,678,497,727,442,786,394,819,373,852,355,894],
 ['heavy mane',66,.019,3.75, 931,418,888,480,812,539,734,599,656,646,579,690,532,736,508,790,504,834,509,891],
 ['edge of sleeve',40,.021,4.5, 929,431,889,480,813,536,770,592,706,648,650,713,611,774,605,825,611,882],
 ['copper fold',22,.03,5.4, 938,398,899,457,827,521,750,566,668,630,623,682,618,713,628,751,660,774],
 ['side curl',18,.106,7.75, 1323,209,1352,248,1379,273,1393,302,1390,325,1379,342],
 ['top tip',13,.118,8.3, 1336,254,1355,278,1386,303,1410,315,1424,310,1427,302,1420,293],
 ['below tip',16,.104,7.8, 1333,286,1354,313,1381,340,1406,351,1418,342,1421,322],
 ['east light',19,.057,6.5, 1343,298,1371,347,1402,394,1436,442,1460,481,1476,517,1486,551],
 ['over screen',10,.062,6.1, 1361,343,1410,401,1448,465,1491,510,1524,555,1549,593],
 ['east fringe',18,.039,5.2, 1358,321,1392,391,1434,472,1467,528,1522,565,1566,598,1602,643,1619,687,1613,716,1599,735],
 ['outer east',12,.051,6.8, 1381,369,1427,458,1466,515,1519,564,1580,614,1615,660,1635,706,1631,749],
 ['inner east',15,.042,5.3, 1391,367,1432,460,1465,526,1490,561,1543,620,1563,666,1569,702],
 ['east back',37,.021,4.15, 1360,352,1409,440,1458,527,1490,612,1524,690,1547,745,1564,801,1565,857],
 ['east ends',19,.027,4.9, 1374,369,1423,456,1467,534,1498,607,1532,666,1583,715,1615,760,1626,807,1621,863],
 ['east outside',12,.033,5.7, 1374,373,1427,467,1468,536,1506,616,1554,689,1602,736,1647,798,1653,859]
];

const hairJoints=20, jointFloats=4, numRods=fiberSpecs.length;
const rods=fiberSpecs.map(([label,radius,carry,omega,...coords],id)=>{
  const pairs=[],lengths=[0];
  for(let i=0;i<coords.length;i+=2){
    pairs.push([coords[i],coords[i+1]]);
    if(i)lengths.push(lengths[lengths.length-1]+Math.hypot(coords[i]-coords[i-2],coords[i+1]-coords[i-1]));
  }
  const length=lengths[lengths.length-1],samples=[];
  for(let i=0,q=1;i<hairJoints;i++){
    const rest=length*i/(hairJoints-1);
    while(q<lengths.length-1 && rest>lengths[q])q++;
    const f=(rest-lengths[q-1])/(lengths[q]-lengths[q-1]);
    const [a,b]=pairs[q-1],[c,d]=pairs[q];
    samples.push({x:mix(a,c,f),y:mix(b,d,f)});
  }
  const left=samples[0].x<1100;
  return {id,label,radius,omega,carry,left,length,samples,base:id*hairJoints};
});
const stateSteps=seconds*60, jointCount=hairJoints*rods.length;
const state=new Float32Array(jointCount*stateSteps);
const jointData=new Float32Array(jointCount*4);
const guideXYZ=new Float64Array(jointCount*3);
function cacheBreeze(){
 // Integrate damped torsion, not x/y springs. Warm up for an entire loop so
 // velocity, phase and bending torque are continuous over the 20s seam.
 const ds=1/60;
 for(const r of rods){
   const bend=new Float64Array(hairJoints),vel=bend.slice();
   const lag=.032+.059*((r.id*3)%5)+(r.omega<4.6?.17:0),nu=7+r.id%5,spin=2.39996323*r.id;
   const propagation=.19+.00049*r.length+.103*((r.id*5)%4)+(r.omega<4.7?.29:0);
   for(let i=-stateSteps;i<stateSteps;i++){
     const phase=i/stateSteps;
     for(let j=0;j<hairJoints;j++){
       const q=j/(hairJoints-1),theta=tau*(phase-(lag+propagation*q)/seconds);
       const gust=air(phase-(lag+propagation*q)/seconds,2);
       // The secondary eddy has much less energy than the prevailing wind.
       const eddy=(.371*sin(nu*theta+spin)+.19*cos((nu+4)*theta-spin*.4)+.11*sin(theta*4-spin+q))*(.82+.18*cos(theta*3));
       const drive=(.68*gust+eddy)*(.19+1.07*q)+.12*sin(theta*5+spin-2*q)*q;
       const torque=j===0?drive:drive*.66+bend[j-1]*.34;
       const w=r.omega*(1.08-.19*q);
       vel[j]+=ds*(w*w*(torque-bend[j])-1.37*w*vel[j]);bend[j]+=ds*vel[j];
       if(i>=0)state[i*jointCount+r.base+j]=bend[j]*r.carry;
     }
   }
 }
}
function bendRods(t,strength){
 const k=unit(t)*stateSteps, i=Math.floor(k),mixT=k-i;
 const p=i*jointCount,n=((i+1)%stateSteps)*jointCount;
 for(const r of rods){
   const s=r.samples,g=r.base,phase=tau*t;
   const common=(r.left?.017:.0215)*air(t-(r.left?.014:.009),2);
   const pivotX=r.left?933:1345,pivotY=r.left?403:327;
   const headroom=r.left?smooth((s[0].y-308)/100):smooth((s[0].y-218)/123);
   const swing=strength*common,rootAngle=swing*headroom;
   const dx=s[0].x-pivotX,dy=s[0].y-pivotY;
   let X=pivotX+dx*cos(rootAngle)-dy*sin(rootAngle),Y=pivotY+dy*cos(rootAngle)+dx*sin(rootAngle),Z=0;
   for(let k=0;k<hairJoints;k++){
     const h=g+k,q=k/(hairJoints-1);
     const A=swing*(headroom+(1-headroom)*smooth(q*2))+strength*mix(state[p+h],state[n+h],mixT);
     const depth=strength*(.013+.65*r.carry)*q*sin(phase*(5+r.id%3)+r.id*2.4-1.46*q);
     const c=cos(A),sn=sin(A),{x,y}=s[k];
     guideXYZ[h*3]=X;guideXYZ[h*3+1]=Y;guideXYZ[h*3+2]=Z;
     // Rigid transport of the entire cross section around its material center.
     jointData[h*4]=c-1;jointData[h*4+1]=sn;
     jointData[h*4+2]=X-x-(c-1)*x+sn*y;
     jointData[h*4+3]=Y-y-(c-1)*y-sn*x;
     if(k+1<hairJoints){
       const ux=s[k+1].x-x,uy=s[k+1].y-y;
       const project=cos(depth);
       X+=(ux*c-uy*sn)*project;Y+=(ux*sn+uy*c)*project;
       Z+=Math.hypot(ux,uy)*sin(depth);
     }
   }
 }
 if(strength>0)projectSkin();
}
let fiberTex,hinges,hingeLoc,lockPass;
function initHair(){
 cacheBreeze();
 fiberTex=splitHair();
 hingeLoc=gl.getUniformLocation(rig,'hinges');lockPass=gl.getUniformLocation(rig,'rear');
 gl.useProgram(rig);gl.uniform1i(hingeLoc,1);
 gl.activeTexture(gl.TEXTURE1);hinges=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,hinges);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,jointCount,1,0,gl.RGBA,gl.FLOAT,null);
 gl.activeTexture(gl.TEXTURE0);
}
function drawHair(t){
 bendRods(t,settings.hair);
 gl.activeTexture(gl.TEXTURE1);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,jointCount,1,gl.RGBA,gl.FLOAT,jointData);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fiberTex);
 gl.uniform1i(lockPass,1);
 gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
 gl.uniform1i(lockPass,0);
 gl.bindTexture(gl.TEXTURE_2D,fgTex);
}

// Bind the mesh once in material coordinates. A vertex always samples the
// same joints, including when neighboring contours move across one another.
let skinAttributes;
function bindRods(gl,mesh,N,stride){
 const strideB=16,info=new Float32Array(N*strideB);
 const near=new Float64Array(numRods),q=new Float64Array(numRods);
 for(let v=0;v<N;v++){
  const x=mesh[v*stride],y=mesh[v*stride+1];
  if(y<155||(x>1004&&x<1272))continue;
  const west=x<1100;
  let best=1e30;
  for(const r of rods){
    if(r.left!==west){near[r.id]=1e32;continue}
    let d=1e12,id=0;
    for(let j=0;j<hairJoints-1;j++){
      const p=r.samples[j],a=x-p.x,b=y-p.y,c=r.samples[j+1].x-p.x,e=r.samples[j+1].y-p.y;
      const f=sat((a*c+b*e)/(c*c+e*e));
      const A=a-c*f,B=b-e*f,t=A*A+B*B;
      if(t<d){d=t;id=j+f}
    }
    const soft=west?27:23;
    near[r.id]=d/(soft*soft+.15*r.radius*r.radius);
    q[r.id]=r.base+min(id,hairJoints-1.001);best=min(best,near[r.id]);
  }
  const scale=1.08+.43*best;
  let sum=0;const idx=v*strideB;
  for(let k=0;k<8;k++){
    let key=-1,score=1e12;
    for(let j=0;j<numRods;j++)if(near[j]<score){key=j;score=near[j]}
    const influence=Math.exp(-.94*(score-best)/scale);
    if(influence<.0004)break;
    near[key]=1e30;info[idx+k]=q[key];info[idx+8+k]=influence;sum+=influence;
  }
  for(let j=0;j<8;j++)info[idx+8+j]/=sum;
 }
 skinAttributes=info;constrainSkin(info);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,info,gl.STATIC_DRAW);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,64,i*16)}
}
// A length constraint on the guides alone does not prevent weighted skin from
// sliding at crossings. Project the actual textured triangles back toward
// their rest arclengths as a second, small positional solve.
const pins=[],edges=[];
function constrainSkin(info){
 const ramp=(x,y)=>x<1100?smooth((y-184)/81)*(1-smooth((x-885)/86)):smooth((y-176)/84)*smooth((x-1327)/58);
 function point(x,y){
   const ix=Math.floor(x/4),iy=Math.floor(y/4),a=x/4-ix,b=y/4-iy;
   const corners=a+b<=1?[[0,0,1-a-b],[1,0,a],[0,1,b]]:[[1,1,a+b-1],[0,1,1-a],[1,0,1-b]];
   const weights=new Map();
   for(const [dx,dy,t] of corners){
     const u=ix+dx,v=iy+dy,off=16*(u+419*v),amount=t*ramp(4*u,4*v);
     for(let j=0;j<8;j++){
       const f=info[off+j],w=info[off+j+8]*amount;
       if(!w)continue;
       const h=Math.floor(f),r=f-h;
       for(let i=0;i<=1;i++){
          const id=4*(h+i),k=w*(i?r:1-r);
          let p=weights.get(id);
          if(!p){p={id,B:0,X:0,Y:0};weights.set(id,p)}
          p.B+=k;p.X+=k*4*u;p.Y+=k*4*v;
       }
     }
   }
   const pt={x,y,weights:Array.from(weights.values()),X:0,Y:0};
   pins.push(pt);return pt;
 }
 for(const r of rods){
   const chain=r.samples.map(p=>point(p.x,p.y));
   for(let j=1;j<chain.length;j++){
     const a=chain[j-1],b=chain[j],length=Math.hypot(b.x-a.x,b.y-a.y);
     const grad=new Map();
     for(const w of a.weights)grad.set(w.id,-w.B);
     for(const w of b.weights)grad.set(w.id,(grad.get(w.id)||0)+w.B);
     let denom=0,delta=[];
     for(const [idx,k]of grad){if(Math.abs(k)<.0001)continue;denom+=k*k;delta.push({idx,k})}
     if(denom>1e-6)edges.push({a,b,length,delta,denom});
   }
 }
}
function projectSkin(){
 const m=jointData;
 function pose(p){
     let X=p.x,Y=p.y;
     for(let k=0;k<p.weights.length;k++){
       const w=p.weights[k],i=w.id;
       X+=w.X*m[i]-w.Y*m[i+1]+w.B*m[i+2];Y+=w.X*m[i+1]+w.Y*m[i]+w.B*m[i+3];
     }
     p.X=X;p.Y=Y;
   }
   for(let pass=0;pass<7;pass++){
   for(let i=0;i<edges.length;i++){
     const {a,b,length,delta,denom}=edges[pass%2===0?i:edges.length-1-i];
     pose(a);pose(b);
     const x=b.X-a.X,y=b.Y-a.Y,L=Math.hypot(x,y);
     const q=.89*(length-L)/(max(L,.001)*(denom+.009));
     const dx=x*q,dy=y*q;
     for(let j=0;j<delta.length;j++){
       const v=delta[j];
       m[v.idx+2]+=dx*v.k;m[v.idx+3]+=dy*v.k;
     }
   }
 }
}

// Native RGBA cutout. The wall, water and the blind stay on the garden pass.
// The front plate contains the actual table and sleeves. The hair passes behind both.
const leftBorder=[[184,925],[252,947],[298,947],[350,942],[403,942],[435,948],[445,940],[452,932],[466,913],[484,889],[501,873],[523,854],[541,838],[559,824],[576,815],[588,807],[611,782],[635,756],[642,753],[649,751],[657,752],[666,755],[675,760],[681,754],[697,740],[714,725],[731,711],[740,702],[745,694],[749,681],[754,677],[766,672],[786,664],[804,655],[829,643],[837,640],[843,641],[849,643],[855,647],[861,654],[910,668]];
const rightBorder=[[176,1326],[232,1329],[270,1338],[320,1347],[349,1356],[375,1368],[402,1380],[423,1391],[444,1405],[456,1416],[466,1424],[483,1431],[500,1440],[517,1449],[537,1457],[558,1470],[575,1480],[589,1491],[606,1502],[623,1512],[638,1520],[646,1525],[652,1528],[657,1528],[665,1522],[675,1512],[684,1502],[690,1492],[695,1482],[698,1481],[709,1485],[721,1491],[738,1496],[745,1504],[754,1510],[761,1511],[782,1507],[807,1502],[822,1503],[836,1505],[859,1507]];
function edgeAt(edge,y){
 let k=0;while(k<edge.length-2 && y>edge[k+1][0])k++;
 const [y0,x0]=edge[k],[y1,x1]=edge[k+1];
 return mix(x0,x1,sat((y-y0)/(y1-y0)));
}
function splitHair(){
 const d=actor.getContext('2d'),src=d.getImageData(0,0,U,V),back=d.createImageData(U,V);
 const A=new Uint32Array(src.data.buffer),B=new Uint32Array(back.data.buffer);
 const crop=surface(U,V),cd=crop.getContext('2d',{willReadFrequently:true});cd.drawImage(art,0,0);
 const artPixels=cd.getImageData(0,0,U,V).data,raw=A.slice();crop.width=0;
 const westSlope=[[190,-.26],[250,-.20],[270,-.1],[293,-.15],[312,-.19],[335,.06],[352,.23],[363,-.39],[383,-.26],[413,-.16],[430,.18],[455,.34],[481,.69],[496,.79],[506,-.33],[531,-.55],[558,.15],[580,-.19],[604,.10],[637,.45],[665,.24]];
 const eastSlope=[[1460,0],[1518,-.24],[1546,-.16],[1569,.08],[1590,.13],[1618,.11],[1631,.04],[1657,.23]];
 const desk=x=>(x<1100?867.30-.0196*x:866.95-.0217*x);
 for(const left of [true,false]){
  const edge=left?leftBorder:rightBorder,sign=left?1:-1;
  const first=left?184:176,x0=left?186:1295,x1=left?984:1672;
  for(let v=Math.floor(first*uy);v<Math.ceil(868*uy);v++){
   const y=(v+.5)/uy,seam=edgeAt(edge,y)+(left?-1.35:(2.4+6*smooth((y-436)/55)*(1-smooth((y-560)/60))+2.9*smooth((y-616)/24)*(1-smooth((y-677)/24)))),top=smooth((y-first)/54);
   const guard=(left? smooth((y-431)/78):smooth((y-345)/94));
   const margin=3.6+guard*(left?44:40);
   const blend=y<first+54?23:mix(11,2.1,guard);
   for(let u=Math.floor(x0*ux);u<Math.round(x1*ux);u++){
    let x=(u+.5)/ux,depth=sign*(x-seam),k=v*U+u;
    if(depth>margin||y>=desk(x))continue;
    // In the narrow hidden strip, continue pigment beneath the sleeve. Never sample the sleeve or garden.
    let col=A[k];
    if(depth>0){
      let S=seam-sign*(1.14+min(6.6,depth*.26)),T=y;
      if(left){
        T=y+min(16,depth*.66)*(1.-smooth((y-805)/34));
        S=edgeAt(leftBorder,T)-2.85-min(18,depth*.53);
      } else if(y>400 && y<635){
        S=seam+1.0+min(3.2,depth*.21);
        T=y+min(13,depth*.42); S+=edgeAt(rightBorder,T)-edgeAt(rightBorder,y);
      }else if(y>=635 && y<707){
        // The cape tip overlaps the dark sheet of hair. Continue that pigment
        // behind the tip from the inward side of the same lock.
        const blend=smooth((y-635)/29)*(1.-smooth((y-676)/31));
        const radius=min(1,depth*.26)*blend;
        T=mix(y,698+.33*(y-663)+min(30,depth*.9),radius);
        S=mix(seam+2+min(3.6,depth*.23),1498+max(0,x-1465)*.48+min(25,depth*.48),radius);
      }
      col=raw[Math.floor(T*uy)*U+Math.floor(S*ux)];
      if(depth>1.1 && (col>>>24)<200)col=0;
    }
    // Continue a shaded under-lock at the point of the triangular cape.
    // Its texture comes from further down that same lock, in material coordinates.
    if(!left && y>597 && y<724 && depth>-1.5 && x<1540){
      const behind=smooth((depth+1.55)/5.7)*smooth((y-597)/40)*smooth((724-y)/30);
      const Y=700+.29*(y-655)+min(depth*.31,9);
      const X=1502+(x-1490)*.36-(y-651)*.20;
      const pigment=raw[Math.floor(Y*uy)*U+Math.floor(X*ux)];
      const part=(q)=>Math.round(mix((col>>>q)&255,(pigment>>>q)&255,behind));
      col=part(0)|(part(8)<<8)|(part(16)<<16)|(part(24)<<24);
    }
    if(!left && y>423 && y<584 && depth>-.6){
      const am=smooth((depth+.6)/6.5)*smooth((y-423)/25)*smooth((584-y)/30);
      const Y=509+.42*(y-505)+(x-1440)*.10;
      const X=edgeAt(rightBorder,Y)+8.5+min(3,depth*.2);
      const pigment=raw[Math.floor(Y*uy)*U+Math.floor(X*ux)];
      const part=(q)=>Math.round(mix((col>>>q)&255,(pigment>>>q)&255,am));
      col=part(0)|(part(8)<<8)|(part(16)<<16)|(part(24)<<24);
    }
    const al=A[k]>>>24;
    const intoHair=sat(top*smooth((-depth+.55)/blend));
    if(guard<.98 || depth>0){
       const vis=depth<=0 && al===255 ? 1 : depth>0?smooth((margin-depth)/3)*guard:mix(intoHair,1,guard);
       const alpha=col>>>24;
       B[k]=(col&0xffffff)|(Math.round(vis*alpha)<<24);
    }else B[k]=col;
    if(intoHair>0 && al>0){
      const coverage=al===255 || guard>.98 ? 1-intoHair : (1-intoHair)/max(1e-5,1-intoHair*al/255);
      A[k]=(A[k]&0xffffff)|(Math.round(al*coverage)<<24);
    }
   }
  }
  // Continue the ends past the back edge of the counter. Extrapolate the
  // last tangent into the hidden region so the hem can rise or fall freely.
  const xMin=left?174:1472,xMax=left?716:1672;
  for(let u=Math.floor(xMin*ux);u<min(U,Math.ceil(xMax*ux));u++){
   const x=(u+.5)/ux,edgeY=desk(x);
   let slope=left?edgeAt(westSlope,x):edgeAt(eastSlope,x);
   const start=Math.floor((edgeY-1.43)*uy);
   const end=Math.ceil((edgeY+65)*uy);
   for(let v=start;v<end;v++){
    const dy=(v-start)/uy;
    const sx=max(0,min(U-1,Math.round(u-slope*dy*ux/(1+dy*.037))));
    const sy=Math.floor((desk(sx/ux)-1.43)*uy)-1;
    const k=v*U+u,ref=sy*U+sx;
    B[k]=B[ref];
    if(v>=start+1&&(v+.5)/uy>=edgeY&&x<(left?647:1672)&&x>(left?192:1509)){
      const j=k*4;
      if(src.data[j+3]!==255){
        src.data[j]=artPixels[j];src.data[j+1]=artPixels[j+1];src.data[j+2]=artPixels[j+2];src.data[j+3]=255;
      }
    }
   }
  }
 }

 d.putImageData(src,0,0);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 for(const what of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,what,gl.LINEAR);
 for(const what of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,what,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,back);
 return texture;
}
let gl,count,rig,screen,uniform={};
// Truly separate, fine strands in front of the moving mane and behind the arms.
// Cubic splines only describe their rest shape. Free ends never share skinning
// weights with neighboring wisps, so the silhouettes can cross in a gust.
const fibers=[
 [1.1,.63,[255,233,176],915,414,832,488,787,388,730,463],
 [.90,.51,[255,239,200],901,451,846,529,790,477,752,482],
 [1.15,.66,[255,216,165],776,500,678,453,593,529,590,590],
 [.89,.53,[255,243,197],663,528,583,523,508,554,445,652],
 [1.14,.57,[251,195,135],474,615,390,656,355,736,406,740],
 [.92,.57,[255,218,159],466,719,394,750,321,744,285,822],
 [.82,.64,[255,243,193],934,286,904,326,856,390,898,406],
 [1.32,.58,[63,33,41],1354,292,1403,331,1432,306,1420,287],
 [1.17,.61,[88,55,47],1391,388,1443,449,1474,463,1482,516],
 [1.15,.55,[91,49,36],1546,585,1598,610,1654,668,1638,711],
 [1.03,.51,[240,190,142],1609,667,1634,722,1584,746,1589,699]
].map(([width,alpha,color,x,y,cx,cy,fx,fy,tx,ty],id)=>{
 const path=[];
 let X=x,Y=y;
 for(let j=1;j<=48;j++){
   const s=j/48,t=1-s;
   const nx=t*t*t*x+3*s*t*t*cx+3*s*s*t*fx+s*s*s*tx;
   const ny=t*t*t*y+3*s*t*t*cy+3*s*s*t*fy+s*s*s*ty;
   path.push([nx-X,ny-Y]);X=nx;Y=ny;
 }
 return {id,x,y,width,alpha,color,path};
});
let lineRig,lineBuffer,lineVao,linePan;
const strandsBuffer=new Float32Array(fibers.length*49*2*7);
function createSilk(compile){
 lineRig=gl.createProgram();
 gl.attachShader(lineRig,compile(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec3 position;
 layout(location=1) in vec4 tint;
 uniform vec2 pan;
 out vec4 dye;
 out float across;
 void main(){
   gl_Position=vec4((vec2(position.x/836.-1.,1.-position.y/470.5))*1.0036+pan,0.,1.);
   dye=tint; across=position.z;
 }`));
 gl.attachShader(lineRig,compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec4 dye;in float across;out vec4 pixel;
 void main(){
   float a=dye.a*(1.-smoothstep(.16,.99,abs(across)));
   pixel=vec4(dye.rgb*a,a);
 }`));
 gl.linkProgram(lineRig);if(!gl.getProgramParameter(lineRig,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(lineRig));
 linePan=gl.getUniformLocation(lineRig,'pan');lineVao=gl.createVertexArray();gl.bindVertexArray(lineVao);
 lineBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);gl.bufferData(gl.ARRAY_BUFFER,strandsBuffer.byteLength,gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
 gl.bindVertexArray(figVao);
}
function anchor(x,y){
 const S=skinAttributes,M=jointData;
 const u=Math.round(x/4),v=Math.round(y/4),offset=(v*419+u)*16;
 let a=0,b=0;
 for(let i=0;i<8;i++){
  const f=S[offset+i],w=S[offset+8+i],k=Math.floor(f);
  if(w===0)continue;
  for(let j=0;j<2;j++){
   const q=w*(j?f-k:1-f+k),idx=(k+j)*4;
   a+=q*(x*M[idx]-y*M[idx+1]+M[idx+2]);b+=q*(x*M[idx+1]+y*M[idx]+M[idx+3]);
  }
 }
 const f=x<1100?smooth((y-184)/81)*(1-smooth((x-885)/86)):smooth((y-176)/84)*smooth((x-1327)/58);
 return [x+a*f,y+b*f];
}
function drawSilk(t){
 if(!settings.details||!settings.hair)return;
 const B=strandsBuffer,h=settings.hair;
 let k=0;
 for(const {id,x,y,path,color,width,alpha} of fibers){
   let [X,Y]=anchor(x,y);
   const load=.064+.018*(id%3),period=7+id%6,seed=2.4*id;
   for(let j=0;j<=path.length;j++){
     const q=j/path.length,[u,v]=path[max(0,j-1)];
     const wave=t-(.08+.033*id+q*(.23+.054*(id%4)))/seconds;
     const a=tau*wave;
     const bend=h*((x<1200?.021:.028)*air(t-.014,2)+load*(.24+.81*q)*(.8*air(wave,2)+.54*sin(a*period+seed)+.17*sin(a*5.0+.9*seed)));
     const depth=.055*h*q*sin(7*a+seed);
     const A=cos(bend),D=sin(bend),dx=(A*u-D*v)*cos(depth),dy=(D*u+A*v)*cos(depth);
     if(j){X+=dx;Y+=dy}
     const len=Math.hypot(dx,dy);
     const radius=(width*(1-.73*q)+.43)*.5/len;
     const opacity=alpha*min(1,settings.details)*min(1,h*1.5)*smooth(q*6)*smooth((1-q)*4);
     for(const side of [-1,1]){
       B[k++]=X-dy*radius*side;B[k++]=Y+dx*radius*side;B[k++]=side;
       B[k++]=color[0]/255;B[k++]=color[1]/255;B[k++]=color[2]/255;B[k++]=opacity;
     }
   }
 }
 gl.useProgram(lineRig);gl.bindVertexArray(lineVao);
 const [px,py]=translation(t*seconds);gl.uniform2f(linePan,px/960,-py/540);
 gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,B);
 for(let j=0;j<fibers.length;j++)gl.drawArrays(gl.TRIANGLE_STRIP,j*98,98);
 gl.bindVertexArray(figVao);gl.useProgram(rig);
}
function createRig(){
 prepareEars();
 screen=surface(canvas.width,canvas.height);
 gl=screen.getContext('webgl2',{alpha:false,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:false,depth:false});
 if(!gl){document.body.dataset.gpu='unavailable';return}
 function compile(type,code){
   const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;
 }
 rig=gl.createProgram();
 gl.attachShader(rig,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(rig,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(rig);
 if(!gl.getProgramParameter(rig,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(rig));
 gl.useProgram(rig);figVao=gl.createVertexArray();gl.bindVertexArray(figVao);count=makeMesh(gl,rig);
 for(const name of ['breath','sip','attention','character','gesture'])uniform[name]=gl.getUniformLocation(rig,name);
 fgTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,fgTex);
 for(const which of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,which,gl.LINEAR);
 for(const which of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,which,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,U,V,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.DITHER);addGrove();camFigure=cameraUniforms(rig);camGarden=cameraUniforms(grove);initHair();createSilk(compile);
}
// Short brush strokes attached to ear cartilage, temple and wrist, in source coordinates.
function silkLine(x,y,x1,y1,x2,y2,u,v,width,ink,alpha){
 if(alpha<.002)return;
 const nx=-(v-y),ny=u-x,L=Math.hypot(nx,ny)||1;
 const bx=width*nx/L,by=width*ny/L;
 ctx.globalAlpha=sat(alpha);ctx.fillStyle=ink;
 ctx.beginPath();ctx.moveTo(x,y);
 ctx.bezierCurveTo(x1+bx,y1+by,x2+bx,y2+by,u,v);
 ctx.bezierCurveTo(x2-bx*.31,y2-by*.31,x1-bx*.31,y1-by*.31,x,y);ctx.fill();
}
function earLight(i,s,u){
 const d=settings.details;if(!d)return;
 const w=air(s/seconds-.007,2)*settings.ears;
 ctx.save();ctx.globalCompositeOperation='source-atop';
 const h=.5+.5*cos(6*tau*s/seconds+1.1*i);
 const brushes=i?[[1271,151,1272,129,1289,122,1296,98],[1270,155,1280,132,1291,145,1304,119],
 [1276,159,1290,146,1297,153,1309,145],[1272,168,1280,153,1297,172,1300,158]]:
 [[987,184,966,160,949,179,932,141],[977,186,958,169,949,196,929,166],
 [981,187,960,177,948,210,927,195],[973,194,954,193,956,216,940,214]];
 for(const [j,[x,y,b,c,k,l,e,f]] of brushes.entries()){
   const v=2.6*w*(1.2-j*.18)+2.7*u;
   silkLine(x,y,b,c,k-v,l-v*.48,e-v*1.55,f-v,1.6-j*.16,'#fff0ce',d*(i?.34:.51));
   silkLine(x-2,y,b-1,c+4,k-v,l+3,e-1-v*1.65,f+4-v,.65,'#f9b386',.44*d);
 }
 glow(i?1285:951,i?138:184,25,38,'255,183,129',d*(.06+.068*h+.08*Math.abs(u)),i?.48:-.58);
 ctx.restore();
}
function finishing(s,a){
 const d=settings.details;
 if(!d)return;
 const [dx,dy,joy,tilt,grip,mid,ring,free]=performanceKeys(s);
 const air1=air(s/seconds-.014,2)*settings.hair, air2=air(s/seconds-.021,2)*settings.hair;
 const h=.5+.5*cos(3*a+.29*sin(5*a)-.7), sun=(.55+.45*sin(4*a-.8));
 ctx.save();ctx.globalCompositeOperation='source-atop';
 // Lashes occlude the reflected window light. The shader transports these marks with the iris.
 for(const [j,[x,y]] of [[1101,396],[1237,360]].entries()){
    const h1=d*free,shift=.63*sin(7*a+j*.29)-.18*dx;
    const shine=h1*(.53+.35*h+.11*sun);
    glow(x+1,y+7.7,13,6.9,'255,150,67',shine*.42,-.28);
    glow(x+shift-1.2,y-4.4-.28*dy,3.7,3.97,'255,242,232',shine*.87);
    glow(x+8+shift,y+3.6,1.58,1.48,ivory,shine*.97);
    glow(x-6.6+shift,y+7,1.24,1.19,ivory,shine*.77);
    glint(x-1.2+shift,y-4.4-.28*dy,5.3,shine*(.17+.59*Math.pow(h,5)),-.28);
    silkLine(x-8,y+10.4,x-4,y+11.9,x+3,y+11.5,x+10,y+7.8,.86,'#ffdf90',shine*.84);
    glow(j?1223:1086,j?376:412,7.8,1.24,'255,236,226',d*(.26+.4*h+.15*joy),-.14);
 }
 // A warmer cheek after the sip and a trace of reflected green under the chin.
 glow(1106,429,48,28,'247,112,99',.18*joy*d,-.17);
 glow(1242,399,33,23,'240,112,101',.16*joy*d,-.26);
 glow(1182,474,12,3.5,'255,230,215',d*(.13+.2*joy+.21*grip),-.14);
 glow(1169,473,4,1.23,'255,252,241',d*(.31+.33*joy),.46);
 glow(1159,499,26,5,'244,255,185',d*(.08+.07*h+.08*grip),.42);
 // Secondary locks deflect later than the fringe. Keep the ends outside the eye masks.
 const k=air1*4.6,j=air2*4;
 silkLine(1177,254,1188,302,1187-k,367,1143-j,388-k*.5,1.22,'#4c2231',.7*d);
 silkLine(1174,263,1187,319,1177-k,374,1138-j,384-k*.38,.63,'#ffa881',.45*d);
 silkLine(1032,346,1018,412,1063-k,466,1105-j,446+j,1.46,'#502934',.75*d);
 silkLine(1038,399,1056,443,1088-j,470,1100-k,451+j,.87,'#9a5550',.71*d);
 silkLine(1301,317,1300,369,1307-j,404,1265-k,415+j,1.25,'#41202c',.78*d);
 silkLine(1018,412,1007,483,1052-j,548,1081-k,520+j,.85,'#edb38c',.51*d);
 silkLine(1014,433,1019,520,1043-j,527,1066-k,511+j,.94,'#592831',.7*d);
 glow(1046-k,259+j*2,11,50,'255,190,146',d*(.086+.104*sun),.34);
 glow(1163-j*2,196+k,24,4.2,'255,195,170',d*(.064+.1*h),-.29);
 // Reflections travel on the gold bezel and across individual facets of the garnet.
 const angle=3.97+.69*sin(a*4+.32)+.36*cos(7*a);
 const gx=1223+16.35*cos(angle),gy=634.4+26.15*sin(angle);
 glint(gx,gy,6.7,d*(.22+.55*h),angle*.7);
 ctx.save();ctx.beginPath();ctx.ellipse(1223,634,12.7,21.9,-.08,0,tau);ctx.clip();
 glow(1225,645,9.4,8.2,'255,111,58',d*(.26+.44*sun));
 glow(1216+15*h,622+5*sun,3.16,11.47,'255,216,178',d*(.28+.24*h),-.58);
 ctx.restore();
 // Nail polish moves with each distal phalanx.
 for(const [n,[x,y,p]] of [[1137,809,grip],[1134,853,mid],[1119,860,ring],[1096,864,ring]].entries()){
   glow(x+.67*p,y-.61+sun,3.87,1.12,'255,230,228',d*(.34+.23*h+.28*p),.98-n*.16);
 }
 glow(1080,765,20,3.1,'255,238,215',d*(.13+.24*grip),-.03);
 glow(1305,436,5,19,'255,204,156',d*(.07+.12*joy),.56);
 ctx.restore();
}
// Performance beats in seconds. Eyes lead the head. The fingers and the throat follow later.
function performanceKeys(s){
 const a=s*tau/seconds,blink=settings.blink*max(lids(s),lids(s-.008));
 const free=1-smooth(blink*2.65);
 const bell=pulse(s,1.475,.23,.98,.29)+.83*pulse(s,10.61,.215,1.02,.35);
 const listen=pulse(s,1.55,.58,.79,.81)+.86*pulse(s,10.78,.59,.68,.97);
 const atCup=(pulse(s,3.33,.25,1.67,.44)+pulse(s,12.49,.28,1.71,.43))*settings.sip;
 const smile=settings.expression*(pulse(s,5.12,.65,.82,1.28)+.39*pulse(s,8.94,.44,.3,.77)+1.07*pulse(s,14.35,.72,1.12,1.27));
 const glance=free*settings.gaze;
 const dx=glance*(-4.78*bell-1.45*atCup+.39*sin(5*a)+.15*sin(13*a+.5)+1.45*pulse(s,7.41,.18,.49,.225));
 const dy=glance*(-.76*bell+2.16*atCup+.26*sin(6*a+.43)-.45*smile);
 const pressure=n=>settings.grip*settings.sip*(pulse(s,3.41+n,.49,1.33,.62)+pulse(s,12.46+n,.55,1.63,.73));
 return [dx,dy,smile,listen*settings.gaze,pressure(0),pressure(.135),pressure(.26),free];
}
function perform(t,a){
 const s=t*seconds;
 if(!gl){out.drawImage(yard,0,0,canvas.width,canvas.height);if(!gardenOnly)out.drawImage(stage,0,0,canvas.width,canvas.height);return}
 drawGrove(t,a);bindView(rig,t,a,1);
 const sip=drinking(s)*settings.sip;
 const press=drinking(s-.104)*settings.sip*(.86+.14*cos(17*a+.3));
 const swallow=(pulse(s,5,.19,.065,.36)+pulse(s,14.45,.235,.04,.42))*settings.sip;
 function lungs(lag){
   const phase=a*5+.31*sin(a*2-1.5)-lag;
   return settings.breath*(.93*sin(phase)-.105*cos(phase*2)+.084*sin(3*a+.8))*(1-.63*sip);
 }
 gl.uniform4f(uniform.breath,lungs(.17),lungs(.24),lungs(0),lungs(.45));
 gl.uniform4f(uniform.sip,sip,press,swallow,0);
 const [x,y,smile,listen,index,middle,ring]=performanceKeys(s);
 gl.uniform4f(uniform.attention,x,y,smile,listen);
 const wind=lag=>air(t-lag,2);
 const f=(.93*wind(.005)+.23*sin(a*9)) *settings.hair;
 gl.uniform4f(uniform.character,f,(wind(.012)+.17*sin(a*6))*settings.cloth,(wind(.026)+.15*sin(5*a))*settings.cloth,settings.cloth*(.61*wind(.032)+.29*sin(a*5-.57)));
 gl.uniform4f(uniform.gesture,index,middle,ring,settings.expression*(.42*smile+.68*press+.31*listen));
 if(!gardenOnly){drawHair(t);drawSilk(t)}
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,stage);
 if(!gardenOnly)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
 out.drawImage(screen,0,0);
}
// Small facet reflections ride three travelling capillary waves. The matte excludes the stones and foreground hair.
const stream=path('M186 762 Q299 750 347 719 L367 702 L382 699 Q373 730 393 741 L365 751 Q309 775 255 830 L250 854 L229 855 Q247 839 232 812 L210 785Z M365 650 L413 641 394 689 367 688Z M368 692 L390 692 L384 697 367 698Z M449 621 L467 612 451 640 431 641Z');
const sparks=series(35,()=>[rand(),rand(),rand(),rand()]);
function brook(t,a){
 const k=settings.water;
 ctx.save();ctx.clip(stream);
 ctx.globalCompositeOperation='lighter';
 for (const [x,y,phase,w] of sparks) {
   let cycle=unit(t*(5+Math.floor(4*w))+phase);
   let rise=sin(pi*cycle), Y=657+y*196+cycle*6;
   const X=240+(823-Y)*1.04+(x-.45)*129-32*cycle;
   glow(X,Y,6+24*w,.75+1.5*y,w>.58?ivory:cool,.45*rise**4*k,-.07+.12*cos(4*a+phase*15));
 }
 for(let j=0;j<6;j++){
   const p=unit(3*t+j*.196);
   const x=337-90*p+24*sin(17*j),y=745+61*p+12*sin(8*j);
   ctx.beginPath();ctx.ellipse(x,y,12+37*p,1.7+4.5*p,-.11,.2,2.71);
   ctx.strokeStyle='rgba(212,255,251,'+(.29*k*sin(p*pi)**3)+')';ctx.lineWidth=.94;ctx.stroke();
 }
 ctx.restore();
}
// The ring of a bubble is shaded on the bottom and carries a bright crescent on top.
const grains=series(39,()=>[rand(),rand(),rand(),rand(),rand()]);
const drink=path('M1076 611 Q1100 600 1136 614 Q1131 665 1140 667 L1101 752 Q1075 710 1076 611Z M1153 674 Q1170 686 1196 674 Q1190 754 1143 770 L1117 760 Z');
function soda(t,a){
 ctx.save();ctx.clip(drink);
 for(const [c,x,e,r,z] of grains){
    const age=unit(t*(5+Math.floor(5*e))+c);
    const alpha=min(1,age*9,(1-age)*5)*settings.bubbles;
    const X=1081+111*x+sin((age*1.08+z)*tau)*2.8;
    const Y=773-178*(.55*age + .45*age*age)-25*z;
    const R=(.74+r*r*2.18)*(.68+.48*age);
    ctx.globalAlpha=min(1,alpha*.92);
    ctx.lineWidth=.65;
    ctx.strokeStyle='rgba(24,114,80,.62)';
    ctx.beginPath();ctx.arc(X,Y+.45,R,.15,2.6);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,200,.94)';ctx.beginPath();ctx.arc(X,Y,R,2.25,6.8);ctx.stroke();
    ctx.fillStyle='rgba(254,255,229,.98)';
    ctx.beginPath();ctx.arc(X-R*.38,Y-R*.5,R*.44,0,tau);ctx.fill();
 }
 ctx.restore();
 ctx.save();ctx.globalCompositeOperation='lighter';
 glow(1146,747,41,64,lime,(.085+.072*sin(a*7+1.5))*settings.bubbles);
 glint(1187.7,584,8,.68*max(0,cos(3*a+1))**26*settings.bubbles,.13);
 glint(1137,884,8,.65*max(0,sin(3*a-2))**18*settings.bubbles,-.13);
 ctx.restore();
}
const specks=series(32,()=>[rand(),rand(),rand(),rand(),rand()]);
function pollen(t,a){
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const [s,h,d,e,l] of specks){
   let f=unit(t*(1+Math.floor(2*d))+s);
   let x=14+940*h-f*(61+80*d)+12*sin(3*a+l*19);
   let y=130+585*e+85*f+13*cos(a*3+9*s);
   let R=.56+pow(d,3)*1.75, A=settings.pollen*(.34+.23*sin(4*a+e*15))*sin(pi*f)**2;
   if(x<210||y>650)A*=.4;
   if(x>540&&y>560)A*=max(0,1-(x-540)/67);
   glow(x,y,4*R,4*R,ivory,A*.28);
   glow(x,y,R*1.15,R*1.15,'255,255,237',A*1.5);
 }
 ctx.restore();
}
// No displacement or animated grading on the eyes, mouth, hands or costume.
function sunlight(t,a){
 let k=settings.sun;
 ctx.save();ctx.globalCompositeOperation='lighter';
 const wind=air(t,2);
 for(const [x,y,w,h,j] of [[380,346,137,279,3],[710,200,80,220,2],[756,189,100,320,5],[557,380,46,269,4],[298,388,23,271,5]]) {
   const alpha=k*(.035+.032*sin(a*j+y));
   glow(x+17*wind,y,w,h,ivory,alpha,.63);
 }
 glow(422+4*wind,208,145,100,lime,k*(.066+.045*sin(a*6)),.3);
 glow(655,174,104,97,lime,k*(.051+.036*cos(a*4)),.85);
 glow(315+90*wind,875,167,23,ivory,k*(.141+.11*sin(a*5)),.07);
 glow(534+60*wind,903,117,48,'255,207,124',k*(.122+.09*cos(a*4)),-.25);
 glow(1254+20*wind,912,109,18,lime,k*(.135+.11*cos(a*4)),.24);
 glow(166,149,15,17,ivory,k*.23*(1+.80*cos(5*a)));
 glint(171,148,9,k*.8*max(0,cos(3*a))**28,.2);
 glint(97,207,5,k*.7*max(0,sin(3*a-.12))**16,.1);
 ctx.restore();
}
function render(time){
 const t=unit(time/seconds),a=t*tau;
 ctx=yard.getContext('2d');ctx.setTransform(ux,0,0,uy,0,0);
 ctx.drawImage(settings.wind>0?plate:court,0,0,W,H);
 if(settings.wind>0)chime(t,a);
 if(settings.water>0)brook(t,a);
 if(settings.sun>0){sunlight(t,a);dapples(t,a)}
 if(settings.pollen>0)pollen(t,a);
 if(settings.leaves>0)windLeaves(t,a,0);
 ctx=stage.getContext('2d');ctx.setTransform(ux,0,0,uy,0,0);ctx.clearRect(0,0,W,H);
 if(!gardenOnly){
   moveEars(t*seconds);ctx.drawImage(actor,0,0,W,H);
   if(settings.bubbles>0)soda(t,a);
   face(t*seconds);finishing(t*seconds,a);
   if(settings.sun>0){
    ctx.save();ctx.globalCompositeOperation='source-atop';
    const q=.5+.5*sin(3*a+1.25);
    glow(580+176*q,665-109*q,130,17,'255,215,148',settings.sun*(.14+.095*sin(7*a)),-.54);
    glow(1254+20*air(t,2),912,109,18,lime,settings.sun*(.135+.11*cos(a*4)),.24);
    ctx.restore();
   }
 }
 perform(t,a);drawSceneFX(t,a);
}
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||frozen||!ready){stamp=null;return}
 if(stamp===null){stamp=now;due=1/fps}
 const step=Math.max(0,Math.min(Math.max(.12,1.25/fps),(now-stamp)*.001));stamp=now;due+=step;
 elapsed=(elapsed+step*settings.speed)%seconds;
 if(due+1e-7<1/fps)return;
 due-=Math.floor((due+1e-7)*fps)/fps;
 render(elapsed);
}
// Wallpaper Engine may send an initial snapshot before the two textures finish decoding,
// then only the properties that changed. Keep manual and host pauses separate.
const sliderLimits={"camera":[0,100],"speed":[50,135],"hair":[0,130],"ears":[0,120],"gaze":[0,125],"expression":[0,125],"breath":[0,120],"grip":[0,135],"cloth":[0,135],"details":[0,135],"garden":[0,145],"wind":[0,140],"sun":[0,130],"shaft":[0,140],"water":[0,135],"pollen":[0,130],"bubbles":[0,140]};
let pausedByUser=false,pausedByHost=false;
function updatePause(){frozen=pausedByHost||pausedByUser;stamp=null;due=0}
function frameMode(v){
 const mode=['cover','contain','auto'].includes(v)?v:'auto';
 document.documentElement.dataset.fit=mode;
}
window.wallpaperPropertyListener={
 applyUserProperties(props){
   for(const [key,opt] of Object.entries(props||{})){
     if(!opt||opt.value==null)continue;
     const v=opt.value;
     if(key==='screenmode'){frameMode(v);continue}
     if(['blink','sip','leaves'].includes(key)){
       settings[key]=Number(v===true||v===1||v==='1'||v==='true');continue;
     }
     if(Object.prototype.hasOwnProperty.call(sliderLimits,key)&&Number.isFinite(+v)){
       let [lo,hi]=sliderLimits[key];
       settings[key]=max(lo,min(hi,+v))/100;
     }
   }
   if(ready)render(elapsed);
 },
 applyGeneralProperties(values){
   if(Number.isFinite(+values?.fps)){fps=+values.fps>0?max(1,min(60,+values.fps)):60;stamp=null;due=0;}
 },
 setPaused(v){pausedByHost=!!v;updatePause()},
 togglePlayback(){pausedByUser=!pausedByUser;updatePause()}
};
document.addEventListener('visibilitychange',()=>{stamp=null});
// The original illustration remains the character texture.  Garden pixels have their own draw pass.
// Source coordinates, optical masks and strand boundaries are all in the 1672 by 941 camera.
const clean=new Image(), court=surface(U,V), alphaMask=surface(W,H);
const person=surface(W,H), yard=surface(U,V), actor=surface(U,V);
const mainPath=path(`
M954 247 Q958 219 986 182 Q1005 142 1035 128
Q1074 89 1113 101 Q1141 77 1205 101 L1186 120 Q1260 133 1308 212 L1317 192
C1333 210 1349 239 1366 289 L1364 313 Q1365 352 1390 420
L1416 450 L1440 483 Q1490 552 1511 592 L1524 647
Q1547 679 1559 684 C1570 727 1590 771 1581 830
L1467 837 L1472 851 L1174 870 Q1230 895 1115 894 L1050 878
Q1018 883 944 875 L825 913 Q715 923 696 904 L671 883 628 854
Q594 855 567 857 C559 841 564 815 575 791 Q566 825 561 854
L493 857 Q423 872 426 789 L442 741 571 651 621 612
Q682 573 742 546 L806 519 847 493 Q884 464 919 409 L921 368
L929 340 Q941 287 954 247Z`);
const innerRight=path(`
M1315 181 Q1339 220 1358 247 Q1394 278 1395 313
Q1393 291 1361 246 Q1342 217 1315 181Z
M1352 264 C1372 292 1415 331 1428 300 Q1429 324 1393 318 Q1366 312 1359 306Z
M1361 313 C1381 345 1410 360 1418 338 Q1418 367 1366 343Z
M1370 341 Q1455 451 1467 488 C1457 452 1404 363 1370 341Z
M1370 355 Q1385 385 1418 416 C1446 464 1475 469 1488 563 Q1475 479 1479 503 C1457 442 1405 384 1370 355Z
M1381 381 Q1408 420 1434 486 L1396 438 Z
M1434 468 Q1498 528 1482 563 Q1482 546 1463 513Z
M1458 482 Q1507 524 1567 596 Q1507 520 1458 479Z
M1471 524 Q1498 556 1558 585 C1641 634 1641 711 1603 734 C1632 654 1569 596 1491 558Z
M1481 550 C1526 591 1566 652 1575 701 C1572 634 1534 589 1496 550Z
M1528 597 Q1578 646 1575 708 L1566 698 Q1565 645 1528 597Z
M1545 621 Q1629 699 1599 747 C1601 679 1584 660 1545 621Z
M1549 676 Q1638 769 1641 825 L1631 829 Q1629 756 1549 676Z
`);
// Search regions for backlit hair. Chroma separates the warm edge from cool water in the tiny gaps.
const tailSearch=path(`M242 862 L242 837 Q288 778 406 731 Q362 700 420 635 L541 540
L625 508 Q659 473 722 478 Q721 398 840 434 L881 402 L870 370 881 336 830 319 851 300 897 312 955 208 1023 144 1080 130
L1030 432 841 737 635 855Z`);
const edgeR=path(`M1307 177 L1326 185 1358 236 1402 301 1436 296 1432 328 1405 328 1428 336 1425 360 1390 362 1464 455 1491 521 1566 573 1595 605 1634 650 1645 722 1617 747 1658 825 1531 834 1466 639 1371 424Z`);
const fine=path(`
M245 859 Q258 789 442 724 M303 855 Q340 772 382 765 M383 848 Q469 763 534 650
M408 739 C357 725 408 646 491 600
M432 732 C397 660 510 527 654 521 Q716 511 801 532
M455 714 Q470 660 631 596 M518 690 Q523 656 617 626
M601 619 Q570 548 668 499 Q723 465 800 507
M757 518 Q708 474 742 447 Q773 416 822 438 C887 465 900 427 938 381
M775 498 Q866 485 904 375 M873 393 Q868 378 932 369
M843 318 Q899 369 963 221 M899 327 Q871 393 912 395 M885 443 Q930 386 949 345
M903 360 Q930 256 963 214 Q1016 133 1094 89`);
function channel(shape,width=0,blur=0){
 const temp=surface(W,H),c=temp.getContext('2d',{willReadFrequently:true});
 c.lineJoin='round';c.lineCap='round';if(blur)c.filter='blur('+blur+'px)';
 if(width>0){c.lineWidth=width;c.stroke(shape)}else c.fill(shape);
 const pixels=c.getImageData(0,0,W,H).data,mask=new Uint8Array(W*H);
 for(let p=0;p<mask.length;p++)mask[p]=pixels[4*p+3];
 temp.width=0;return mask;
}
const rightStrokes=path(`
M1303 166 Q1364 240 1364 291 Q1390 320 1411 314 C1406 322 1376 314 1364 307
Q1376 348 1404 351 Q1384 350 1370 342 Q1378 367 1391 397 L1413 453 Q1439 483 1482 535 Q1566 604 1588 633 C1616 666 1637 712 1600 734 Q1622 689 1583 643 C1552 601 1507 590 1511 586
Q1580 669 1574 701 L1567 694 Q1568 656 1522 621 Q1511 615 1518 642
L1539 660 Q1561 679 1586 708 Q1644 768 1641 830 L1617 830
Q1613 797 1585 748 Q1594 797 1590 828 L1562 832 L1501 828 L1230 651 L1282 244 Z`);
const rightTendrils=[
 [1.5,'M1321 207 Q1382 259 1395 306 M1384 310 Q1414 323 1429 302 M1394 349 Q1414 356 1419 338 M1403 320 Q1412 342 1390 337 M1428 455 Q1474 455 1505 545 M1546 557 Q1601 590 1619 640 M1583 608 Q1659 674 1627 733 M1595 720 Q1639 778 1659 820'],
 [4,'M1384 375 Q1464 456 1486 542 M1472 485 Q1528 533 1549 566 M1569 646 Q1613 686 1604 733'],
 [7,'M1377 371 Q1443 442 1466 516 M1559 625 Q1579 663 1571 700']
];
const tailFill=path(`M920 416 C883 475 831 494 809 513 L719 578 Q596 617 513 697 Q483 730 449 783 Q453 854 498 857 L643 853 L813 747 L954 600 L980 349Z`);
const holes=path(`
M453 637 Q519 541 618 531 Q563 550 519 585 Q463 639 464 678 L469 701 457 709 438 702Z
M464 694 C444 659 491 598 521 578 C541 562 589 535 626 531 C601 552 588 575 597 607 L536 644 L480 688Z
M475 699 Q552 622 591 617 L574 628 L513 678Z
M511 756 Q528 747 567 767 Q524 798 504 855 L496 856 476 815Z
`);
const waterRestore=path(`
M458 714 C443 650 506 577 543 564 Q578 543 625 531 C598 551 589 591 601 610 Q545 635 511 660 L471 712Z
M268 816 Q333 765 393 742 L367 714 L333 741 L272 752Z
M415 731 Q455 737 383 743 L346 728 Q318 714 382 667Z
`);
const lockAccent=path(`M412 717 Q418 658 473 620 L458 653 L448 694 L460 718 451 726 427 735Z M591 604 Q598 572 611 552 L630 532 Q612 577 630 592 L598 615Z
M338 795 L369 769 Q359 787 356 818 L360 850 329 854 Q324 828 338 795Z`);
const bgFillPath=path('M200 877 Q212 751 344 696 Q376 506 669 414 L826 367 852 274 909 210 834 79 847 -32 1356 -35 1351 150 1512 307 1459 401 1643 551 1686 844 1459 860 1130 856 607 862Z');

// UHD strand mattes. These paths follow the new illustration's own backlit edges and
// cross the old stone/water and bamboo color boundaries without clipping the locks.
function strandMatte(c){
 const zone=(x,y,k,l)=>c.setTransform(k,0,0,l,x,y);
 const fill=s=>{for(const part of s.trim().split(/(?=M)/)) if(part.trim())c.fill(path(part.trim()))};
 const stroke=(w,s)=>{c.lineWidth=w;c.stroke(path(s))};
 c.save();c.globalCompositeOperation='source-over';c.fillStyle=c.strokeStyle='#fff';
 c.lineJoin=c.lineCap='round';
 // Three independent guides. These widen the search area, not the rendered strands.
 zone(480,900,1,1);
 fill(`M66 1081 Q83 1017 170 944 Q231 880 308 855 Q403 820 481 778
 Q413 799 395 759 Q383 682 480 584 Q519 541 609 468
 C739 363 855 301 960 292 Q1055 191 1152 209 L1195 221
 C1161 147 1219 84 1282 68 Q1333 58 1391 95 L1490 116 Q1531 58 1570 -8
 L1650 -16 L1746 146 L1209 889 L906 1071 Z`);
 fill(`M947 305 C1033 194 1150 181 1235 219 L1332 253 L1434 188 L1511 121 L1633 6 L1611 384 L1111 733 L800 521Z`);
 fill(`M806 370 Q885 329 969 284 L1054 321 L939 558 L685 659 L609 657 L450 842 L368 834 L531 667 L644 474 Z`);
 stroke(16,`M90 1077 C142 879 349 916 540 755
 M255 1060 Q257 956 305 902 M376 1040 Q472 989 486 860
 M471 789 C322 835 479 562 632 464 Q775 335 994 302
 M870 484 Q942 273 1126 214 M1186 220 Q1171 154 1266 90 Q1299 65 1338 92
 M1304 201 L1420 181 L1490 128 L1590 -10`);
 // Replace the brittle lower-left gate with a trace of the large curl. The trailing
 // hair which crosses the stairs changes from pure ivory to copper to brown.
 fill(`M502 772 Q538 759 584 737 C613 679 673 639 746 596 L869 521 L966 489
 L1150 453 L1170 638 L781 982 L503 929Z`);
 // Native resolution contour of the narrow filaments beside the left ear.
 zone(940,508,1,1);
 fill(`M1196 32 L1222 38 L1260 79 L1271 226 L1229 396 L1093 561 L1009 569
 Q1089 435 1103 412 C1058 375 1077 306 1104 251 Q1024 280 977 218 L1008 195
 L1100 221 Q1137 91 1196 32Z`);
 stroke(18,`M1006 214 Q1039 300 1153 208 M1045 210 Q1100 237 1127 225
 M1111 254 Q1110 167 1166 128 M1150 200 Q1132 152 1219 35
 M1080 328 Q1150 277 1148 348 M1026 521 Q1109 408 1185 303`);
 // Camera-right curls. Follow both sides across the bamboo, post, sky and rail.
 zone(2990,466,850/662,1480/1152);
 fill(`M-8 -24 L35 -24 C48 6 77 52 88 84 L111 149 Q108 171 106 184 L124 232
 L144 315 C165 386 197 453 241 502 Q278 554 334 611
 C338 652 400 735 405 794 L467 887 Q507 962 495 1128 L-8 1142Z
 M37 -16 Q78 50 132 114 L138 125 Q104 95 73 63Z
 M32 82 Q86 141 156 188 Q197 212 225 182 Q209 214 153 204 C106 199 58 146 32 141Z
 M36 182 C71 203 122 254 170 261 Q198 271 208 247 Q200 275 155 265 Q107 258 41 229Z
 M111 253 L143 263 Q188 344 242 427 C272 466 306 503 304 561 L289 560 Q297 502 235 426 Q180 346 117 284 Z
 M139 313 Q201 428 242 492 L198 443 L161 374Z
 M231 489 Q297 604 421 674 C526 734 630 873 535 952 C585 872 537 757 431 703 Q356 664 329 653 L263 575Z
 M324 623 Q496 779 487 889 L474 884 Q463 768 359 697Z
 M392 783 C444 866 514 915 520 1124 L491 1127 Q513 1001 430 907Z
 M432 827 C500 897 614 990 615 1120 L559 1127 C566 1033 496 958 449 913Z`);
 stroke(2.85,`M75 68 C119 112 164 123 162 191 M127 115 Q135 133 161 121
 M137 179 Q174 169 149 146 M148 199 Q179 246 144 248
 M166 203 Q181 238 170 262 M203 255 L209 239 M209 241 Q213 195 220 173
 M210 158 Q233 167 224 186
 M172 296 Q215 349 239 420 M197 381 Q214 418 193 444 M220 400 Q232 445 210 465
 M177 390 Q203 444 256 520 M249 442 Q270 495 262 530
 M284 479 Q368 558 344 613 M294 503 Q323 551 332 610
 M302 501 C362 570 414 581 441 693 M342 550 Q375 600 367 633
 M448 644 Q486 680 488 727 M481 788 Q534 835 549 923 M530 874 Q541 932 518 937
 M498 735 Q629 852 589 968 M529 745 Q617 782 617 889
 M512 912 Q623 1012 640 1125 M561 966 Q614 1034 616 1123`);
 stroke(7.6,`M280 482 Q323 548 328 603 M494 806 Q530 851 549 922 M527 744 Q628 878 592 965 M568 991 Q639 1053 638 1122`);
 // Accurate contours for the backlit wisps that change color over wood and shade.
 stroke(3.3,`M128 117 Q166 159 162 193 M225 178 Q217 193 194 197 M161 187 Q149 182 150 179
 M151 201 Q174 247 148 247 M168 206 Q179 230 175 261 M206 245 Q207 264 177 265
 M173 294 Q218 368 243 420 M176 349 Q222 421 198 438 M220 402 Q232 447 214 463
 M242 436 Q272 499 262 526 M298 499 L347 550 Q360 572 365 597
 M342 544 L388 596 Q420 625 441 688 M467 790 Q530 837 546 920
 M516 742 C573 788 627 835 615 893 M550 786 C588 841 609 911 591 964
 M529 872 Q538 933 518 933 M563 973 Q636 1041 639 1121`);
 fill(`M249 425 C275 461 293 493 302 528 L304 574 L291 559 Q291 508 249 425Z
 M304 511 Q332 556 334 607 L322 598 Q318 555 304 511Z
 M305 499 Q343 542 370 574 Q411 621 439 687 L394 653 Q396 605 370 575Z
 M506 730 C556 770 616 880 540 946 Q581 858 506 730 Z
 M465 789 Q537 840 548 930 Q526 847 465 789Z`);
 // Punch out the scenery between the translucent curls on a separate channel.
 c.fillStyle='#000';c.strokeStyle='#000';
 zone(480,900,1800/1440,1080/864);
 fill(`M501 364 L509 305 L587 297 L575 317 L518 358 L499 373Z
 M182 714 L186 671 L266 662 L260 693 L211 719 L192 731Z
 M312 517 L354 490 L335 508 L302 639 L296 670 L275 608Z
 M932 194 L943 205 L941 221 L919 224 L888 223 L897 205 L911 198Z
 M536 503 L542 505 L518 530 L508 504 L513 486 L556 482Z
 M368 506 L385 495 L394 505 L380 518 L363 517 Z
 M84 779 L131 777 L104 789L84 801Z
 M295 639 L329 637 L339 654 L301 662 Z`);
 // Last pass follows single-pixel filaments over the post and railing where hair and wood
 // are the same color. The red ID is internal guide data, never painted into the final image.
 c.fillStyle=c.strokeStyle='#f00';
 zone(2990,466,850/662,1480/1152);
 stroke(1.62,`M79 69 Q95 107 108 145 M131 120 Q166 157 162 194
 M167 205 Q179 231 175 257 M208 241 Q206 272 164 264
 M174 296 Q206 353 246 430 Q276 472 302 502
 M299 501 L343 547 Q361 563 366 597
 M343 546 Q371 574 388 593 Q419 618 440 685
 M392 705 Q440 731 485 889 M444 647 Q486 665 489 722
 M467 789 Q538 844 548 920 M531 878 Q538 931 519 932
 M511 739 Q623 790 616 887
 M571 821 Q609 893 592 965
 M560 972 C602 1019 638 1074 640 1122 M568 983 Q605 1038 612 1122`);
 fill(`M369 573 Q395 611 395 652 L396 651 Q395 626 389 595 Z
 M528 757 Q592 828 583 891 Q578 919 541 945 C573 875 544 789 528 757Z
 M467 791 Q529 834 549 919 L546 925 Q525 846 467 791Z
 M567 981 Q626 1037 642 1120 L637 1120 Q626 1048 567 981Z
 M180 338 Q259 430 297 502 L285 492 Q248 434 180 338 Z`);
 c.restore();
}
function finishStrands(matte,guide,F){
 // Preserve detail at native texel centers. The upper and lower locks have different
 // supporting colors; never use the value of a static water or stair polygon as alpha.
 for(let Y=381;Y<1982;Y++){
   const y=Y-900;
   for(let X=498;X<2326;X++){
     const j=(Y*U+X)*4, x=X-480;
     const g=guide[j+3]/255;
     // Clear garden pixels in the open space between the two front locks.
     if(x>687&&x<843&&y>460-(x-690)*.700&&y<539-(x-813)*.565){
       matte[j+3]=0; continue;
     }
     if((x>875&&x<907&&y>298&&y<324.5-(x-892)*.3)||(x>1100&&x<1170&&y>154&&y<204.8+(x-1140)*.082)){
       matte[j+3]=0;continue;
     }
     if(x>695&&x<824&&y>485&&y<560.1-(x-785)*.566-1.5){
       matte[j+3]=0; continue;
     }
     if(x>=634&&x<707&&y>372&&y<454-(x-650)*.738){
       matte[j+3]=Math.min(matte[j+3],Math.round(255*smooth((F[j]-198)/40)));continue;
     }
     if(x>229&&x<273&&y>855&&y<903.8-.63*(x-259)){
       matte[j+3]=0;continue;
     }
     if(guide[j+3] && ((x>160&&x<323 && y>908-(x-248)*.607&&y<1002)||
         (x>552&&x<827&&y>541&&y<764&&y>548-(x-782)*.59-3 && y<661-(x-649)*.64)||
         (x>411&&x<483 && y>560 && y<679 &&y>615-(x-456)*1.24-6 &&y<643-(x-456)*1.31)) && F[j]>158 && F[j]-F[j+1]>=-1 && F[j+1]-F[j+2]>4){
       matte[j+3]=Math.max(matte[j+3],Math.round(255*smooth((F[j]-144)/92)));continue;
     }
     if(guide[j+3]&&guide[j]>guide[j+1]+8){
       matte[j+3]=Math.max(matte[j+3],guide[j+3]);continue;
     }
     if(guide[j+3]&&guide[j]<255 && (F[j]<242||F[j+2]>F[j+1]-14) ){
       matte[j+3]=Math.round(matte[j+3]*guide[j]/255); continue;
     }
     if(g<.001)continue;
     const red=F[j],green=F[j+1],blue=F[j+2],warm=red-green;
     // Sunlight on the hair can be white, not only red. Thin lines pick up the
     // underlying water tint; recover them from brightness contrast along their normal.
     const hard=max(smooth((warm+5)/13),smooth((red-224)/24)*smooth((warm+12)/11));
     let a=hard;
     if(a<1 && red>91){
       const ix=16,iy=U*4*4;
       const local=min(max(F[j-ix],F[j+ix]),max(F[j-iy],F[j+iy]),max(F[j-iy-ix],F[j+iy+ix]),max(F[j-iy+ix],F[j+iy-ix]));
       const spec=smooth((red-local-3)/42);
       a=max(a,spec*smooth((warm+38)/26));
     }
     // More than one exposure separates the shaded interior from the rim at the curl.

     if(x>482&&x<586&&y>550&&y<735&&red>green+2)a=1;
     // Keep sunlit stones outside the sweeping arc.
     if(x>617&&x<756&&y>463&&y<518&&x>658-(y-467)*.625+14)a=0;
     if(x>354&&x<521&&y>450&&y<529)a=0;
     if(x>374&&x<467&&y>563&&y<615)a=0;
     if(x<339&&y<826)a=0;
     if(x>300&&x<375&&y<794)a=0;
     if(x>340&&x<420&&y>698&&y<767)a=0;
     if(x>1535 && y<103 && green>red+5 && red<216)a=0;
     // Occluding ripples and sun flecks inside the strand windows remain on the river.
     if(x>640&&x<850&&y>500&&y<606&&y<554-(x-799)*.50-7)a=0;
     if(x>420&&x<477&&y>659&&y<772)a=0;
     if(x>566&&x<707&&y>595&&y<618&&x>590&&x<664)a=0;
     if(x>121&&x<274&&y>879&&y<920&&x<242)a=0;
     if(x>533&&x<756&&y>351&&y<474&&red<240&&warm<15)a=0;
     if(x>848&&x<955&&y>340&&y<515&&warm>=3)a=1;
     if(x>872&&x<955&&y>339&&y<516&&x>887+Math.pow(y-454,2)*.0042&&x<949)a=1;
     if(x>570&&x<740&&y>540&&y<610&&red>197&&blue>green-11)a=0;
     if(x>1089&&x<1190&&y>175&&y<215&&y<212-(x-1109)*.036)a=0;
     if(x>197&&x<278&&y>=870&&y<947&&blue>green-22)a=0;
     const prev=matte[j+3]/255;
     let op=max(prev,a*g);
     if(x>238&&x<282&&y>865&&y<898-.60*(x-263)&&red<220)op*=.014;
     if(x>=645&&x<676&&y>410&&y<453-(x-641)*.737&&red<235)op*=.06;
     if(x>693&&x<809&&y>=526&&y<550-(x-782)*.589-3)op=0;
     if(x>389&&x<444 && y>=613&&y<648)op=0;
     if(x>390&&x<422&&y>797&&y<817)op=0;
     if(x>619&&x<687&&y>405&&y<459&&y<448-.761*(x-647)&&red<233)op=0;
     if(x>1120&&x<1143&&y>242&&y<255 && y>247-.19*(x-1125))op*=.02;
     if(x>841&&x<869&&y>420&&y<484&&red<199&&green>red-3)op*=.035;
     if(x>564&&x<654&&y>572&&y<669&&x>589-(y-600)*.34 && red>193 && warm<17)op*=.01;
     if(x<1640&&x>820&&y<350&&green-red>=2 && red<196){
       op*=smooth((red-green+21)/19);
       if(x>1157 && y>44 && y<310){
         const along=min(max(F[j-20],F[j+20]),max(F[j-5*U*4],F[j+5*U*4]));
         op=max(op,g*smooth((red-along-14)/47)*smooth((warm+32)/15));
       }
     }
     if(x<1340&&x>985&&y>300&&y<459&&red<181&&warm<2)op*=smooth((warm+6)/8);
     if(x>253&&x<276&&y>878&&y<905&&y<901-.49*(x-257)&&red<243)op=0;
     matte[j+3]=Math.round(255*op);
   }
 }

 // Reinforce hair edges on the right independently from the hue of the bamboo.
 for(let Y=466;Y<1918;Y++){
   const y=(Y-466)*1152/1480;
   for(let X=2990;X<U;X++){
     const x=(X-2990)*662/850;
     const j=(Y*U+X)*4,g=guide[j+3]/255;
     const red=F[j],green=F[j+1],blue=F[j+2],d=blue-green;
     let key=1;
     if(x>140&&y<268 && (green>121&&blue<green-39))key=.11;
     if(y>=283&&y<511&&x>160&&green>123&&d< -30)key=.13;
     if(y>=424&&x>254&&green-red>1&&green>128)key=.09;
     if(y>525&&x>305&&green>172&&red-green<12)key=.045;
     if(x>463&&y>709&&green>158&&d< -19)key=.11;
     if(x>530&&y>870&&y<903&&green>170)key=.05;
     if(x>572&&y>962&&green>177)key=.06;
     if(x>=444&&y<719&&d< -21&&green>130)key=.14;
     if(y<385&&x<121&&red<130)key=1;
     if(y<741&&y>596&&x>302&&x<496&&red>200&&green>145&&red-green>16)key=1;
     const old=matte[j+3]/255;
     let a=max(old,g*key);
     if(x>=128&&y<272&&green>125&&blue<green-32)a=min(a,.18);
     if(x>=488&&y>687&&green>red+6&&green>138)a=min(a,.10);
     if(y>890&&x>520&&y<905&&green>200)a=min(a,.03);
     if(x>120&&x<224&&y>119&&y<270&&green<62&&d>-12)a=max(a,g);
     if(x>130&&x<171&&y>122&&y<191&&green<76&&d>-16)a=max(a,g);
     if(x>170&&x<288&&y>290&&y<432&&red>187&&green>154&&d< -35 && x>(y-300)*.58+178)a*=.075;
     if(x>255&&x<308&&y>435&&y<499&&green>126&&d< -32)a*=.05;
     if(x>282&&x<346&&y>494&&y<593&&green>red-4&&green>116)a*=.015;
     if(x>333&&x<451&&y>552&&y<704 &&y<607+(x-336)*.698){
        if(x>370&&x<400 && y>573+(x-370)*1.23 && red>113 && red<194 && green<139)a=max(g,a);
        else if(green>136&&red>174||green>148&&red<green) a*=.006;
     }
     if(x>350&&x<439&&y>565&&y<690&&y<607+(x-336)*.69)a*=.02;
     if(x>452&&x<590&&y>733&&y<950&&red<171&&green<148&&d> -30)a=max(a,g);
     if(x>485&&y>720&&y<901&&green>155&&red<green+15)a*=.02;
     if(x>524&&x<590&&y>848&&y<954&&green<136&&red-green<35)a=max(a,g);
     if(x>556&&y>915&&red>160&&green>143&&blue<green-30)a*=.045;
     if(x>439&&y>699&&y<858&&green<121&&d>-23&&red<165)a=max(a,g);
     if(x>320&&x<455&&y>673&&y<811&&y>676+(x-383)*.5&&y<676+(x-383)*1.16&&red>97&&green>77&&d< -18)a*=.07;
     if(y>412&&y<508&&x>240&&x>240+(y-419)*.69+3.3)a*=.04;
     if(y>881&&x>541&&x<587&&y<948&&red<151&&green<130&&d> -38)a=max(a,g);
     if(x>550&&y>932&&y<996&&red-green<32&&d< -28&&green>99)a*=.05;
     if(x>300&&x<357&&y>529&&y<610&&green>166&&blue<green-28)a*=.05;
     if(guide[j]>guide[j+1]+8 && (red>green+1 || green<103))a=max(a,guide[j+3]/255);
     if(y>537&&x>302&&green>red+4&&green>123&&d< -9)a*=.02;
     if(y>866&&y<988&&x>579&&x<603 && green>117 && red>green+18)a*=.16;
     if(y>938&&y<1088&&x>550&&green>121&&d< -22&&red<green+41)a*=.01;
     if(y>942&&y<1000&&x>546&&green>111&&d< -28)a*=.01;
     if(y>737&&x>553&&green>163&&red-green<25)a*=.008;
     if(y>470&&y<580&&x>269&&x<371&&green<121&&d>-17&&red<145&&x<y-172)a=max(a,g);
     matte[j+3]=Math.round(255*a);
   }
 }
}
function buildLayers(){
 const c=person.getContext('2d',{willReadFrequently:true}),b=court.getContext('2d',{willReadFrequently:true});
 c.imageSmoothingQuality='high';c.drawImage(art,0,0,W,H);
 const fg=c.getImageData(0,0,W,H);
 const m=alphaMask.getContext('2d'),px=m.createImageData(W,H),A=px.data;
 const tailSolid=channel(tailFill), waterHole=channel(waterRestore),ray=channel(lockAccent),coat=channel(rightStrokes),line=rightTendrils.map(([w,s])=>channel(path(s),w));
 const ribbon=channel(path('M438 656 C463 590 564 530 628 526 L638 524 C550 542 491 614 456 688 L460 715 438 688Z'));
 const side=channel(path(`M1450 457 C1472 478 1482 503 1487 543 L1483 542 Q1478 502 1467 508 Q1466 487 1450 457Z
M1458 468 Q1499 506 1541 563 Q1489 508 1458 472Z
M1434 482 Q1478 536 1522 569 L1531 602 L1470 590Z`));
 const main=channel(mainPath),tail=channel(tailSearch),detail=channel(fine,14),right=channel(innerRight),zone=channel(edgeR);
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k++){
   const i=k*4, r=fg.data[i],g=fg.data[i+1],bl=fg.data[i+2];
   let a=main[k]/255;
   if(x<974&&y>220&&y<863){
     const matte=smooth((r-g+15)/31);
     let b=smooth((r-g+3)/23);
     const rim=smooth((r-220)/27)*smooth((r-g+6)/8);
     if(tail[k]||detail[k]||a>0){
       if(x<641 || (y<588&&x<922) || (y<682&&x<735) || (y<398&&x<948)){
          const q=max(b,rim);
          a=max(q*tail[k]/255,matte*detail[k]/255,a*max(matte,.12));
          if(x>552&&x<647&&y>706)a=max(a,matte);
       }
       if(waterHole[k]&&r-g<21)a*=smooth((r-g-7)/14);
     if(x>758&&y>541||x>719&&y>582)a=1;
     if(x>=480&&x<591&&y>=543&&y<610){
         if(y<579&&y<551+(554-x)*.60-3)a=0;
         if(r>221&&y>=550+(554-x)*.615-4&&y<550+(554-x)*.75+9)a=1;
         if(x<500&&y<579)a=0;
       }
       if(y<610&&x>=459&&x<600&&y>525&&g>74){
         
         if(r<199&&x<555&&y<601)a=0;
       }
     if(x<377&&y<793&&r-g<14)a=0;
     if(y>=542&&y<605&&x>458&&x<591 && r>199) {
          const upper= y<560? 580-2.14*(y-540):538-1.39*(y-560);
          const limit= y<560?586-2.1*(y-540):544-1.07*(y-560);
          if(x>=upper-4&&x<limit+1)a=max(a,smooth((r-201)/39));
          else if(x<upper-4&&y<600)a=0;
       }
       if(x>=499&&x<568&&y>614&&y<653&&y<635-(x-552)*.64-2.5)a=0;
       if(x>521&&x<591&&y>546&&y<596&&r<203&&!ribbon[k])a=0;
       if(x<476&&y>610&&y<730&&r>g+7&&x>453-(y-623)*.36)a=max(a,smooth((r-g)/15));
       if(x>514&&x<635&&y>670&&y<725)a=max(a,smooth((r-g+2)/14));
       if(x>575&&x<800&&y>467&&r>241&&g>226&&tail[k])a=max(a,smooth((r-g+8)/8));
     if(y>856-(x-580)*.020&&x<635)a=0;
     }
   }
   // The stair lights are warm white, just like the rim of the large curl.
   if(y>=580&&y<=629&&x>409&&x<584){
      const inner=y<596 ? 501+(596-y)*1.1 : 501-(y-596)*.87;
      if(x>inner+1.3&&y<635-(x-552)*.65-3.7)a=0;
      if(x<455&&y<616)a=0;
   }
   if(x>501&&x<556&&y>601&&y<631&&y<632-(x-552)*.62)a=0;
   if(zone[k]||right[k]||coat[k]){
     const d=bl-g;
     let warm=smooth((143-g)/40)*smooth((d+21)/20);
     if(y>448&&x>1432)warm=max(warm,smooth((r-g-2)/19)*smooth((177-g)/42));
     if(x>1372&&x<1437&&y<480)warm=smooth((d+8)/14)*smooth((140-g)/45);
     if(x>1503&&x<1555&&y<690)warm=smooth((d+11)/13)*smooth((135-g)/42);
     if(y>693&&x>1560)warm=smooth((152-g)/39)*smooth((d+23)/18);
     if(x>1560&&y>562&&y<697)warm=smooth((160-g)/37);
     if(x>1549&&y<619&&x>(y-540)*1.2+1520)warm*=.03;
     const guide=max(coat[k],right[k],line[0][k],line[1][k],line[2][k])/255;
     a=max(a,warm*max(guide,zone[k]/255),guide*smooth((165-g)/36)*.34);
     if(x>1363&&y>=351&&y<482){
       const pos=1433+(y-435)*.703;
       if(x>1363+.44*(y-351)){
         if(x>=pos-5.5&&x<=pos+5.5&&y>366)a=max(a,smooth((bl-g+24)/11)*smooth((161-g)/38));
         else if(x>pos+5.5)a=0;
         else if(x<pos-5.5&&x>1412){const outer=1414+(y-450)*.744; a=smooth((outer+1.2-x)/2.5)}
       }
     }
     if(x>1436&&x<1462&&y>=482&&y<493&&x>1437+(y-482)*.72)a=0;
     if(x>1492&&x<1554&&y>485&&y<560)a=0;
     if(x>1540&&y>831)a=0;
   }
   if(y>858-(x-500)*.022&&x>580)a=1;
   if(x>940&&x<972&&y>231&&y<275&&x>955-(y-230)*.4)a=max(a,smooth((r-g+6)/8));
   if(y>393&&y<485&&x>1360&&x<1468){
      const u=1414+(y-450)*.74;
      if(x<=u-.1&&y>438)a=1;
      if(x>u+.85&&x<1431+(y-435)*.70-6&&y>440)a=0;
   }
   if(y>456&&y<490&&x>1469&&x<1508)a=0;
   if(x>861&&x<962&&y>189&&y<=220&&r-g>35&&y>x*.2-4)a=0;
   if(x>=1450&&x<1543&&y>475&&y<564){
     if(x>1459+(y-475)*.76)a=0;
     let strip=side[k]/255;
     const slant=1463+(y-477)*.86;
     if(Math.abs(x-slant)<6 && y<546)a=max(a,smooth((bl-g+21)/17)*smooth((152-g)/50));
     a=max(a,strip*(x<1486||y>538 ? 1 : smooth((bl-g+25)/18)*smooth((165-g)/42)));
     if(y>525&&x<1487+(y-535)*1.41)a=1;
   }
   if(y>=482&&y<562&&x>1458&&x<1555){const threadX=y<510 ? 1468+(y-482)*.954 : 1494.7+(y-510)*.854; a=max(a,smooth((2.15-Math.abs(x-threadX))/1.25));}
   if(x>1485&&x<1538&&y>=537&&y<576&&x<=1485+(y-537)*1.57)a=1;
   if(x>587&&x<624&&y>534&&y<605&&g<175&&r-g>2&&x>595+(585-y)*.25)a=max(a,smooth((r-g+4)/11));
   if(x>901&&x<985&&y>215&&y<265&&x>940-(y-228)*.38&&r>238&&g>228)a=max(a,smooth((r-230)/18));
   A[i+3]=Math.round(255*sat(a));A[i]=A[i+1]=A[i+2]=255;
 }
 m.putImageData(px,0,0);
 // Replace only the areas occluded by the figure and a narrow antialias guard band.
 // No garden pixels from outside this matte are sampled by the strand skinning pass.
 const cover=surface(W,H),p=cover.getContext('2d',{willReadFrequently:true});
 p.drawImage(alphaMask,0,0);p.fill(bgFillPath);
 for(const e of ears){p.fill(path(e.edge))}
 p.globalCompositeOperation='source-over';
 const feather=surface(W,H),fc=feather.getContext('2d',{willReadFrequently:true});
 fc.filter='blur(14px)';fc.drawImage(cover,0,0);fc.filter='none';
 const band=fc.getImageData(0,0,W,H).data;
 const base=p.getImageData(0,0,W,H).data;
 // The original vector rig is defined in W x H art coordinates. Only the matte is
 // rasterized on that grid. Both visible color surfaces are sampled from the UHD PNG.
 const exposed=m.createImageData(W,H);
 for(let i=0;i<A.length;i+=4)exposed.data[i+3]=Math.round(255*max(smooth(band[i+3]/180),sat(base[i+3]/40)));
 fc.putImageData(exposed,0,0);
 const cut=surface(U,V),h=cut.getContext('2d',{willReadFrequently:true});
 h.imageSmoothingQuality='high';
 h.drawImage(feather,0,0,U,V);
 h.globalCompositeOperation='source-in';
 h.drawImage(clean,0,0,U,V);
 // Reconstructed background is used only under the moving silhouette/edge band.
 b.drawImage(art,0,0);b.drawImage(cut,0,0);
 h.globalCompositeOperation='copy';h.drawImage(alphaMask,0,0,U,V);
 const matte=h.getImageData(0,0,U,V).data;
 h.drawImage(art,0,0);
 const pixels=h.getImageData(0,0,U,V),bgPixels=b.getImageData(0,0,U,V).data;
 const F=pixels.data;
 h.globalCompositeOperation='source-over';h.clearRect(0,0,U,V);
 strandMatte(h);
 finishStrands(matte,h.getImageData(0,0,U,V).data,F);
 for(let y=0,k=0;y<V;y++)for(let x=0;x<U;x++,k+=4){
   const alpha=matte[k+3];F[k+3]=alpha;
   if(!alpha||alpha===255||(x>906*ux&&x<1350*ux&&y<260*uy))continue;
   const q=.56*(255-alpha)/alpha;
   F[k]+=q*(F[k]-bgPixels[k]);F[k+1]+=q*(F[k+1]-bgPixels[k+1]);F[k+2]+=q*(F[k+2]-bgPixels[k+2]);
 }
 actor.getContext('2d').putImageData(pixels,0,0);
  // Single-pixel edge spines stay on the same moving mesh as the locks.
 // The exposed blind, beyond their path, retains its native unwarped slats.
 const ac=actor.getContext('2d');
 ac.save();ac.setTransform(850/662,0,0,1480/1152,2990,466);
 ac.lineCap='round';
 const filament=(s,w,color)=>{ac.strokeStyle=color;ac.lineWidth=w;ac.stroke(path(s));};
 filament('M298 498 Q328 528 349 552 Q365 568 389 595',1.36,'rgba(69,41,41,.88)');
 filament('M345 548 Q359 570 365 599',1.1,'rgba(61,41,43,.68)');
 filament('M392 598 Q427 634 440 685',1.04,'rgba(244,203,160,.75)');
 filament('M577 839 Q610 889 591 964',1.48,'rgba(86,54,42,.77)');
 filament('M586 850 Q605 897 597 932',.86,'rgba(69,45,41,.78)');
 filament('M558 969 Q632 1043 639 1119',1.42,'rgba(68,41,43,.81)');
 ac.restore();
 b.save();b.setTransform(850/662,0,0,1480/1152,2990,466);
 b.clip(path('M233 -8 L675 -8 L675 508 L328 509 L286 462 L252 406 L233 384 Z'));
 b.resetTransform();b.drawImage(art,0,0);b.restore();

 cut.width=0;feather.width=0;cover.width=0;alphaMask.width=0;person.width=0;
}

// The branches have their own anchors and phase delays. Masks stop before masonry, the lintel and bamboo.
const branches=[
 [5,'M2 1 L108 0 122 117 100 156 61 169 23 142 3 168Z M163 1 L325 1 310 54 228 50Z'],
 [5,'M323 117 Q351 102 402 128 L425 150 411 216 332 222 311 195 300 160 344 145Z'],
 [6,'M382 143 L438 99 551 103 554 184 509 247 465 244 429 273 353 268 343 211Z'],
 [5,'M527 82 L614 81 659 109 696 140 677 205 605 217 551 184Z M447 83 L428 56 480 6 510 15 476 80Z'],
 [11,'M15 204 L77 211 104 242 54 380 79 405 158 402 179 225 264 193 327 203 317 283 232 382 130 486 20 488Z'],
 [9,'M341 229 L490 215 625 208 759 96 824 91 862 140 923 310 824 363 601 442 581 361 566 338 517 344 525 328 414 266 370 273Z'],
 [9,'M595 456 L618 381 Q681 227 807 277 L886 373 Q831 483 654 565 L588 526Z'],
 [6,'M252 384 L323 385 402 448 378 514 352 531 270 506 225 458Z M362 508 L389 463 427 482 409 541 363 530Z M3 511 L116 455 160 466 173 529 85 558 15 558Z'],
 [5,'M172 539 L223 523 259 583 255 672 203 692 197 615Z M1 651 Q104 635 210 693 L196 722 219 771 236 841 197 851 110 797 8 807Z'],
 [9,'M804 91 L979 57 1020 69 1349 23 1360 198 1334 299 1147 470 954 465 849 393Z'],
 [4,'M1460 494 L1496 491 1493 660 1455 703Z M1560 488 L1665 460 1668 673 1570 680Z'],
 [10,'M236 787 L350 754 390 722 450 697 615 687 672 718 820 717 841 827 252 843Z']
];
const groveVS=`#version 300 es
precision highp float;
uniform vec2 pan;
layout(location=0) in vec2 pos;
layout(location=1) in vec4 closeLeaves;
layout(location=2) in vec4 trees;
layout(location=3) in vec4 shrubs;
uniform float gust[12];
out vec2 portrait;
uniform float season;
uniform float garden;
uniform float water;
out vec2 uv;
vec2 sway(vec2 start,float range,float angle,float tip){
 vec2 arm=pos-start;
 float m=smoothstep(0.0,range,length(arm));
 float a=angle*m;
 // Twist from the petiole and a weaker tilt into depth.
 return mat2(cos(a)-1.,sin(a),-sin(a),cos(a)-1.-tip*a*a)*arm;
}
void main(){
 uv=pos/vec2(1672.,941.);
 float x=pos.x,y=pos.y;
 float a=season;
 vec2 bend=vec2(0.);
 bend+=closeLeaves.x*sway(vec2(37.,14.),126.,gust[0]*.085,1.2);
 bend+=closeLeaves.y*sway(vec2(427.,120.),100.,gust[1]*.098,1.5);
 bend+=closeLeaves.z*sway(vec2(485.,108.),152.,gust[2]*.103,1.8);
 bend+=closeLeaves.w*sway(vec2(582.,73.),117.,gust[3]*.105,1.5);
 vec2 cluster=vec2(sin(.042*x+.018*y-6.*a),sin(.022*x-.028*y-5.*a));
 bend+=trees.x*(vec2(-2.65,1.36)*gust[4]+cluster*.83);
 bend+=trees.y*(vec2(-3.46,-1.04)*gust[5]+cluster*.80);
 bend+=trees.z*(vec2(-5.12,1.47)*gust[6]+cluster*1.31)*smoothstep(0.,187.,563.-y);
 bend+=trees.w*(vec2(-3.75,1.21)*gust[7]+cluster*.45);
 bend+=shrubs.x*(vec2(-4.76,.93)*gust[8]+cluster*.92)*clamp((850.-y)/126.,0.,1.);
 bend+=shrubs.y*(vec2(-3.91,.81)*gust[9]+cluster*1.11);
 bend+=shrubs.z*(vec2(-3.46,1.34)*gust[10]+cluster*.62);
 // Hard pins keep the gate, eaves, stone steps and blind in compositing space.
 bend*=smoothstep(0.,23.,y)*smoothstep(0.,28.,x)*smoothstep(0.,18.,1672.-x);
 if(x>299.&&x<537.&&y>258.&&y<352.)bend*=1.-smoothstep(259.,276.,y);
 if(x>553.&&x<770.)bend*=smoothstep(0.,31.,y-(145.-.169*(x-325.)));
 if(x<361.)bend*=smoothstep(87.,168.,y);
 if(x>731.&&y<120.)bend*=smoothstep(0.,48.,y-(85.-.08*(x-731.)));
 if(x>1320.&&y>216.&&y<488.)bend=vec2(0.);
 if(x>=340.&&x<574.&&y>335.&&y<526.)bend*=smoothstep(0.,68.,438.-x);
 if(x>553.&&x<597.&&y>335.&&y<554.)bend*=smoothstep(570.,597.,x);
 if(x>260.&&x<568.&&y>531.&&y<723.)bend=vec2(0.);
 if(x>67.&&x<197.&&y>98.&&y<417.)bend=vec2(0.);
 if(y>=821.)bend*=1.-smoothstep(821.,848.,y);
 bend*=garden;
 float level=shrubs.w*water;
 bend+=level*vec2(1.78*sin(.194*y+6.*a)+1.28*sin(.127*y-4.*a),.91*sin(.156*y-5.*a)+.39*sin(.352*y+11.*a));
 vec2 q=pos+bend;portrait=q;
 gl_Position=vec4(q.x/836.-1.,1.-q.y*2./941.,0.,1.);
 gl_Position.xy=gl_Position.xy*1.0036+pan;
}`;
let grove,treeVao,figVao,groveCount,baseTex,fgTex;
function addGrove(){
 const vs=gl.createShader(gl.VERTEX_SHADER);
 gl.shaderSource(vs,groveVS);gl.compileShader(vs);
 if(!gl.getShaderParameter(vs,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(vs));
 grove=gl.createProgram();gl.attachShader(grove,vs);
 gl.attachShader(grove,gl.getAttachedShaders(rig).find(sh=>gl.getShaderParameter(sh,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER));
 gl.linkProgram(grove);if(!gl.getProgramParameter(grove,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(grove));
 treeVao=gl.createVertexArray();gl.bindVertexArray(treeVao);groveCount=makeMesh(gl,grove,branches);
 for(const id of ['season','garden','water','gust[0]'])uniform[id]=gl.getUniformLocation(grove,id);
 baseTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,baseTex);initSampler();
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.bindVertexArray(figVao);
}
function initSampler(){
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_S])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,U,V,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
}
const lags=[.7,.48,.39,.27,.96,.72,.52,.87,.98,.28,.04,0], gust=new Float32Array(12);
function drawGrove(t,a){
 gl.disable(gl.BLEND); gl.useProgram(grove); gl.bindVertexArray(treeVao);bindView(grove,t,a,0);
 for(let i=0;i<gust.length;i++){
    const delay=lags[i], breeze=air(t-delay/seconds,2);
    gust[i]=breeze+.164*sin(9*a-3.2*delay+i*.62)+.068*sin(13*a+1.32*i);
 }
 gl.uniform1fv(uniform['gust[0]'],gust);
 gl.uniform1f(uniform.garden,settings.garden);
 gl.uniform1f(uniform.season,a);gl.uniform1f(uniform.water,settings.water);
 gl.bindTexture(gl.TEXTURE_2D,baseTex);
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,yard);
 gl.drawElements(gl.TRIANGLES,groveCount,gl.UNSIGNED_INT,0);
 gl.bindVertexArray(figVao);gl.useProgram(rig);gl.enable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,fgTex);
}
function dapples(t,a){
 const wind=air(t-.012,2),k=settings.sun*settings.garden;
 if(k===0)return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const [x,y,rx,ry,u] of [[695,332,122,59,0],[804,246,91,123,2],[392,508,70,31,4],[287,426,83,78,1],[1632,598,72,118,1.6],[1020,147,155,183,3.1],[110,748,91,47,2.35]]){
    const q=wind+.4*sin(a*4+u);
    glow(x+q*24,y+11*sin(3*a+u),rx,ry,'233,250,150',(.075+.07*cos(4*a+u))*k,.5);
 }
 ctx.restore();
}

// A fixed orthographic projection is shared by every draw. Units of motion are 1080p pixels.
// No changing focal length, camera depth, rotation, offsets between layers or perspective divide.
const framing=1.0036;
function translation(time){
 const a=tau*unit(time/seconds),amp=sat(settings.camera);
 return [amp*(2.46*sin(a)+.51*sin(2*a)),amp*(1.02*sin(a*2)+.42*sin(a))];
}
function bindView(program,t,a,front){
 const [px,py]=translation(t*seconds);
 const v=program===rig?camFigure:camGarden;
 gl.uniform2f(v.pan,px/960,-py/540);
 gl.uniform1f(v.front,front);
 gl.uniform4f(v.light,a,air(t,2),settings.sun,settings.shaft);
}
function cameraUniforms(prog){
 return {pan:gl.getUniformLocation(prog,'pan'),front:gl.getUniformLocation(prog,'front'),light:gl.getUniformLocation(prog,'lightCycle')};
}
let camFigure,camGarden;
function drawSceneFX(t,a){
 const [px,py]=translation(t*seconds),w=canvas.width,h=canvas.height;
 const saved=ctx;ctx=out;
 ctx.save();
 ctx.translate(.5*w+px*w/1920,.5*h+py*h/1080);
 ctx.scale(framing*w/W,framing*h/H);ctx.translate(-.5*W,-.5*H);
 if(settings.pollen>0)shimmer(t,a);
 if(settings.leaves>0)windLeaves(t,a,1);

 if(settings.sun>0)optics(t,a);
 ctx.restore();ctx=saved;
}

// Seven serrated, curved lobes share a flexible petiole. Tangents and ridges are
// rotated in 3D about the stem, then projected with the same orthographic lens.
const leafSet=[
 // birth, flight length, start and end, sway, radius, phase, focus, foreground
 [-1.6,5.6,825,22,-93,775,86,14,.5,.55,0],
 [1.15,5.86,1006,72,-142,596,127,19,1.87,.24,0],
 [2.23,4.6,731,-58,-104,803,101,32,1.06,.42,1],
 [2.83,6.17,917,88,-126,813,119,12,3.21,.43,0],
 [4.18,6.98,1201,94,236,869,145,16,4.603,.25,0],
 [5.5,4.6,1866,798,-244,947,38,47,1.95,4.8,1],
 [7.20,5.46,701,124,-120,766,148,20,5.68,.4,0],
 [8.8,6.58,1044,48,50,835,182,14,4.35,.45,0],
 [10.8,5.20,634,-72,-98,722,103,24,5.23,.25,1],
 [11.58,7.35,1303,19,154,816,167,18,1.57,.49,0],
 [11.9,5.3,691,98,-76,780,93,16,.68,.6,0],
 [12.35,4.16,1000,-88,-120,808,128,39,3.47,1.78,1],
 [13.71,5.57,730,115,-129,668,109,21,2.12,.39,0],
 [14.45,5.44,912,70,-134,901,146,12,.37,.6,0],
 [16.6,5.48,1679,175,1595,1067,88,25,4.18,.8,1],
 [17.48,5.9,1310,113,140,757,154,13,2.60,.6,0],
 [18.27,5.11,648,-88,-128,851,98,23,1.36,.47,1]
];
const breezeMesh=[];
for(let i=-3;i<=3;i++){
 const length=[1,.864,.705,.48][Math.abs(i)],angle=i*.705+.06*sin(1.37*i);
 const point=(s,w)=>{
   const q=w*(.028+.157*pow(sin(pi*s),1.10))*length*(1-.85*pow(s,9));
   const z=length*s;
   return [z*sin(angle)+q*cos(angle)+.041*s*s*sin(1.38*i),-z*cos(angle)+q*sin(angle),
    .065*Math.abs(w)*sin(pi*s)+.16*s*s*sin(i*.97-.74)-.043*sin(2*pi*s+i*.46)*s];
 };
 let up=[],down=[],veins=[],mid=[];
 for(let j=0;j<=18;j++){
   const s=j/18,r=(j%2)?.987:.78;
   up.push(point(s,r));down.push(point(s,-r));mid.push(point(s,0));
   if(j>1&&j%4===0)veins.push([point(s-.15,0),point(s,.87),point(s,-.87)]);
 }
 breezeMesh.push({up,down,veins,mid});
}
const floatTile=surface(288,288),ink=floatTile.getContext('2d');
function maple(r,theta,pitch,roll,spin,age,blur,light){
 const ca=cos(theta),sa=sin(theta),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
 const proj=([x,y,z])=>{
    z+=.1*sin(spin+4*x+1.2*y)*(x*x+y*y);
    const u=x*cr+z*sr,v=y*cp-(-x*sr+z*cr)*sp;
    return [(u*ca-v*sa)*r,(u*sa+v*ca)*r,(-x*sr+z*cr)*cp+sp*y];
 };
 const C=ink;
 const k=min(3,105/r);
 C.setTransform(1,0,0,1,0,0);C.clearRect(0,0,288,288);
 C.setTransform(k,0,0,k,144,144);C.lineCap='round';C.lineJoin='round';
 let end=proj([.078,.675,.12]);
 C.strokeStyle='#947334';C.lineWidth=max(.7,r*.027);C.beginPath();C.moveTo(0,0);C.quadraticCurveTo(...proj([.008,.27,.072]).slice(0,2),end[0],end[1]);C.stroke();
 let lobes=breezeMesh.map(l=>({...l,tip:proj(l.mid[18])})).sort((a,b)=>a.tip[2]-b.tip[2]);
 for(const l of lobes){
   const [x,y,z]=l.tip,hi=.54+.26*cp*cr+.13*sin(6*z+spin)+.14*light;
   const h=70+6*age+5*cos(spin);
   let up=l.up.map(proj),down=l.down.map(proj),mid=l.mid.map(proj);
   const lg=C.createLinearGradient(0,0,x||.001,y||.001);
   lg.addColorStop(0,'hsl('+(h+17)+' 56% '+(13+hi*15)+'%)');
   lg.addColorStop(.35,'hsl('+(h+7)+' 64% '+(21+hi*22)+'%)');
   lg.addColorStop(.92,'hsl('+h+' 81% '+(26+hi*36)+'%)');
   lg.addColorStop(1,'hsl(52 92% '+(52+hi*30)+'%)');
   for(const [side,amount] of [[up,.03+.08*sin(spin+z)],[down,.1+.09*cos(spin+z)]]){
    C.beginPath();C.moveTo(0,0);for(const p of side)C.lineTo(p[0],p[1]);
    for(let k=18;k>=0;k--)C.lineTo(mid[k][0],mid[k][1]);
    C.closePath();C.fillStyle=lg;C.fill();C.fillStyle='rgba(236,255,123,'+max(0,amount)+')';C.fill();
    C.strokeStyle='rgba(246,248,146,.44)';C.lineWidth=.36;C.stroke();
   }
   C.beginPath();C.moveTo(0,0);
   for(const m of mid)C.lineTo(m[0],m[1]);
   for(const [a,b,c] of l.veins){
     const o=proj(a),p=proj(b),q=proj(c);C.moveTo(p[0],p[1]);C.lineTo(o[0],o[1]);C.lineTo(q[0],q[1])
   }
   C.strokeStyle='rgba(73,79,13,.53)';C.lineWidth=.29;C.stroke();
 }
 ctx.save();if(blur>.4)ctx.filter='blur('+blur+'px)';
 ctx.drawImage(floatTile,-144/k,-144/k,288/k,288/k);ctx.restore();
}
function windLeaves(t,a,front){
 for(const [birth,duration,X,Y,X1,Y1,sway,r,phase,soft,layer] of leafSet){
   if(layer!==front)continue;
   const f=unit(t-birth/seconds)*seconds/duration;
   if(f>=1)continue;
   const travel=air(t-(X/42000),2);
   const c=f*tau,fl=phase+.83*c+.29*sin(c+phase);
   const x=mix(X,X1,f)+sway*(sin(fl*1.52)+.29*sin(2.46*fl+phase))*.73*sin(f*pi)+19*travel;
   const y=mix(Y,Y1,f)+48*sin(fl*2.+phase)*sin(pi*f)-11*travel;
   const tilt=phase+.58*c+.85*cos(fl*1.4)+.43*travel;
   const roll=phase+1.24*c+.66*sin(2*fl);
   const pitch=.94*sin(fl*2.07+phase)+.48*cos(fl*.83);
   const alpha=smooth(f/.108)*smooth((1-f)/.115)*min(1,settings.leaves);
   if(x< -r*2||x>W+r*2||y< -r*2||y>H+r*2)continue;
   ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha*(front?.95:.86);
   maple(r*(.85+.18*sin(f*pi)),tilt,pitch,roll,fl,f,soft,sin(a*2+phase));
   ctx.restore();
 }
}
const floatDust=series(40,()=>[rand(),rand(),rand(),rand(),rand()]);
function shimmer(t,a){
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const [b,seed,depth,s,q]of floatDust){
  let u=unit(t*(q<.75?1:2)+b);
  const x=seed*1215+60-298*u+29*sin(a*2+s*11),y=164+519*s+132*u+17*cos(a*3+s*6);
  if(x>895&&y<655)continue;
  const r=.78+pow(depth,6)*5.14,gain=(.17+.155*cos(a*6+13*s))*sin(pi*u)**2*settings.pollen;
  glow(x,y,4.8*r,4.8*r,'252,237,135',gain*.49);glow(x,y,r,r,'255,248,206',gain*1.83);
 }
 ctx.restore();
}
function optics(t,a){
 const k=settings.sun, gust=air(t-.03,2);
 ctx.save();ctx.globalCompositeOperation='lighter';
 const star=(x,y,r,phase,n=2)=>{
   let h=max(0,cos(n*a-phase));h=h**28*k;
   glint(x,y,r,h,.27+.1*gust);
   if(h>.03)glint(x,y,.62*r,h*.45,1.12+.04*gust)
 };
 star(177,145,17,1.1);star(101,210,10,4.2);
 star(1197,586,13,2.92);star(1099,554,6,2.24);star(1149,871,13,4.72,3);
 star(105,814,9,1.13,3);star(1217,627,6,4.93);
 const ca=k*pow(max(0,cos(a*2-2.5)),3);
 glow(755+21*gust,165,208,184,'255,240,185',ca*.13);
 glow(782+21*gust,196,115,81,ivory,ca*.18);
 glow(755,186,287,7,'255,241,187',ca*.12,-.11);
 glow(883,259,46,12,'255,213,133',ca*.08,-.16);
 ctx.restore();
}
art.src=window.summerImage||'summer.png';clean.src=window.gardenURI;
Promise.all([art.decode(),clean.decode()]).then(()=>{
 if(art.naturalWidth!==U||art.naturalHeight!==V)throw Error('UHD texture required');
 buildLayers();prepare();createRig();ready=true;
 const backdrop=document.getElementById('wash');
 if(backdrop)backdrop.src=art.src;
 render(Number(p.get('still'))||0);
 window.summer={sourceSize:[art.naturalWidth,art.naturalHeight],layers:[stage.width,stage.height,yard.width,yard.height],render,settings,originalSettings,translation,framing,seconds,canvas,lids,drinking,setGardenOnly(v){gardenOnly=!!v;render(elapsed)},get gardenOnly(){return gardenOnly},seek(t){elapsed=unit(t/seconds)*seconds;stamp=null;render(elapsed)},get status(){return{fps,frozen,elapsed}}};
 if(!manual)requestAnimationFrame(loop);
}).catch(e=>{
 console.error(e);document.body.dataset.fault=String(e);
 if(art.naturalWidth)out.drawImage(art,0,0,canvas.width,canvas.height);
});
})();






