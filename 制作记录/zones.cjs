const {open,qa}=require('./review.cjs'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {browser,page}=await open();
 try {
 const result=await page.evaluate(()=>{
  const {settings,render,canvas}=summer;
  for(let k in settings)settings[k]=0;
  const regions=[['stairs',1212,1370,54,24],['blind',3400,508,232,336],['gate',880,990,481,210],['trees',1480,974,151,107],['curl',1464,960,441,293],['ends',560,1588,593,380],['right',3260,900,496,791]];
  const view=canvas.getContext('2d',{willReadFrequently:true});
  const results={};
  for(let strength of [1.12,1.3]){
   settings.hair=strength;render(0);
   const areas=regions.map(([name,x,y,w,h])=>({name,x,y,w,h,base:view.getImageData(x,y,w,h).data,worst:0,at:0,nonzero:0}));
   for(let f=1;f<40;f++){
     render(f/2);
     for(let a of areas){
      const v=view.getImageData(a.x,a.y,a.w,a.h).data;
      let n=0;
      for(let i=0;i<v.length;i+=4)if(v[i]!==a.base[i]||v[i+1]!==a.base[i+1]||v[i+2]!==a.base[i+2])n++;
      if(n>a.worst){a.worst=n;a.at=f/2}
      if(n)a.nonzero++;
     }
   }
   results[strength]=areas.map(({base,...rest})=>rest)
  }
  return results;
 });
 fs.writeFileSync(path.join(qa,'头发独立摆动-40时刻.json'),JSON.stringify(result,null,2))
 for(const [k,tests]of Object.entries(result)){
 console.log(k,tests.map(({name,worst,at})=>[name,worst,at]));
 for(const x of tests.slice(0,4))assert.equal(x.worst,0,x.name);
 for(const x of tests.slice(4))assert(x.worst>500);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
