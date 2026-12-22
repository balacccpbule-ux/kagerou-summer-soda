// Run exactly the binding, interpolation and projection from the published script.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../Web/breeze.js'),'utf8');
function range(a,b){let from=src.indexOf(a),to=src.indexOf(b,from+1);assert(from>=0 && to>from);return src.slice(from,to)}
const defs=[range('const W=1672','const canvas='),range('function simulate()','function chime('),
  range('const sat =','function pulse('),range('const fiberSpecs=','// Native RGBA cutout.')].join('\n');
const run=Function(defs+`
const mesh=new Float32Array(419*237*2),gpu={bindBuffer(){},createBuffer(){},bufferData(){},enableVertexAttribArray(){},vertexAttribPointer(){}};
for(let j=0;j<237;j++)for(let i=0;i<419;i++){mesh[(j*419+i)*2]=4*i;mesh[(j*419+i)*2+1]=min(941,j*4)}
bindRods(gpu,mesh,419*237,2);cacheBreeze();
return {rods,pins,bendRods,jointData,guideXYZ};
`);
const {rods,pins,bendRods,jointData:M,guideXYZ:P}=run();
function pose({x,y,weights}){
 let X=x,Y=y;for(const {id:i,B,X:a,Y:b} of weights){
   X+=a*M[i]-b*M[i+1]+B*M[i+2]; Y+=a*M[i+1]+b*M[i]+B*M[i+3]
 }
 return [X,Y];
}
const results=[];
for(const strength of [0,1.12,1.3]){
 let maxError=0,seam=0;const n=1200,first=[],traces=rods.map(({label})=>({label,dArc:0,segment:0,peak:0,spanX:0,spanY:0,minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity}));
 for(let k=0;k<=n;k++){
   bendRods(k/n,strength);
   for(const {samples,base,id} of rods){
     const current=traces[id];
     let length=0,arc=0;
     let prev=pose(pins[base]);
     for(let j=1;j<samples.length;j++){
       const a=samples[j-1],b=samples[j],h=base+j,o=3*h;
       let L=Math.hypot(b.x-a.x,b.y-a.y);
       const real=Math.hypot(P[o]-P[o-3],P[o+1]-P[o-2],P[o+2]-P[o-1]);
       maxError=Math.max(maxError,Math.abs(real-L));
       const p=pose(pins[h]);
       const dl=Math.hypot(p[0]-prev[0],p[1]-prev[1]);
       arc+=dl;length+=L;
       current.segment=Math.max(current.segment,Math.abs(dl/L-1));
       if(k===0)first[h]=p;
       if(k===n)seam=Math.max(seam,Math.hypot(first[h][0]-p[0],first[h][1]-p[1]));
       if(j===samples.length-1){
         const x=p[0]*3840/1672,y=p[1]*2160/941;
         current.minX=Math.min(x,current.minX);current.maxX=Math.max(x,current.maxX);
         current.minY=Math.min(y,current.minY);current.maxY=Math.max(y,current.maxY)
       }
       prev=p;
     }
     if(Math.abs(arc/length-1)>current.dArc){current.dArc=Math.abs(arc/length-1);current.peak=k}
   }
 }
 for(let f of traces){
   f.spanX=f.maxX-f.minX;f.spanY=f.maxY-f.minY;
   for(let k of ['minX','minY','maxX','maxY'])delete f[k];
 }
 const maxArc=Math.max(...traces.map(t=>t.dArc)),maxSegment=Math.max(...traces.map(t=>t.segment));
 console.log({strength,seam,maxError,maxArc,maxSegment});
 results.push({strength,seam,maxError,maxArc,maxSegment,traces});
 assert(maxError<1e-7&&seam<1e-6);
 if(strength===0)assert(maxArc<.00001);else assert(traces.every(t=>t.spanX+t.spanY>1));
}
fs.writeFileSync(path.join(__dirname,'检查','定长与蒙皮投影复核.json'),JSON.stringify(results,null,2));
