const fs=require('node:fs'), crypto=require('node:crypto'), path=require('node:path'), assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p));
const hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
function checkScene(id){
 const src='art/studies/scenes/'+id+'/';
 const dir=id==='04'?'art/01-comfy/':src;
 const ill=id==='04'?'art/02-illustration/':src;
 const costume='art/studies/wardrobe/'+id+'/';
 const api=json(dir+'api.json');
 const gui=json(dir+'workflow.json').nodes;
 const values=id=>gui.find(n=>n.id===id).widgets_values;
 const {seed,steps,cfg,sampler_name,scheduler,denoise}=api[3].inputs;
 assert.deepEqual(values(3),[seed,'fixed',steps,cfg,sampler_name,scheduler,denoise]);
 assert.equal(values(4)[0],api[4].inputs.ckpt_name);
 for (const id of [6,7]) assert.equal(values(id)[0],api[id].inputs.text);
 assert.deepEqual(values(5).slice(0,3),[1280,720,1]);
 const sketch=read(dir+'sketch.png');
 const tag=sketch.indexOf('tEXtprompt\0');
 assert(tag>4);
 const prompt=JSON.parse(sketch.subarray(tag+11,tag+4+sketch.readUInt32BE(tag-4)).toString());
 assert.deepEqual(prompt,api);
 assert.equal(sketch.readUInt32BE(16),1280);
 assert.equal(sketch.readUInt32BE(20),720);
 for(const path of [ill+'prompt.txt',costume+'prompt.txt'])assert(read(path).toString().trim().length>100,path);
 const selected=read(ill+'selection.png'),trial=read(costume+'result.png');
 assert.deepEqual([selected.readUInt32BE(16),selected.readUInt32BE(20)],[1672,941]);
 assert([1670,1671,1672].includes(trial.readUInt32BE(16)) && trial.readUInt32BE(20)===941);
 return seed;
}
const seeds=Array.from({length:10},(_,i)=>checkScene(String(i+1).padStart(2,'0')));
assert.equal(new Set(seeds).size,10);
for(const [name,w,h] of [['art/01-comfy/sketch.png',1280,720],['art/02-illustration/selection.png',1672,941],['art/04-garden/clean.png',1672,941],['art/06-banana3/汽水放晴-局部精修.png',1672,941],['Web/summer.png',3840,2160]]){
 const b=read(name);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h],name);
}
console.log('10 ComfyUI graphs, embedded prompts, 10 wardrobe studies and canvas sizes OK');
if(process.argv.includes('--art')) process.exit(0);
const folder='Kagerou_Summer_Soda_4K/';
const manifest=json(folder+'project.json');
assert(!manifest.workshopid && manifest.type==='web');
assert.equal(manifest.description.match(/Banana3/g)?.length,2);
assert(!/手工修图|manually retouched/i.test(manifest.description));
const html=read(folder+manifest.file).toString();
for(const [key,name] of [['summerImage','Web/summer.png'],['gardenURI','art/04-garden/clean.png']]){
 const data=html.split("window."+key+"='data:image/png;base64,")[1].split("'")[0];
 assert(read(name).equals(Buffer.from(data,'base64')),name);
}
assert(!/<script\s+src=|https?:\/\/|file:\/\/|\bfetch\(/i.test(html));
assert(read(folder+manifest.preview).equals(read('制作记录/preview.gif')));
if(process.argv.includes('--v10')){
 for(const [p,expected] of Object.entries(json('docs/v10-sha256.json')))assert.equal(hash(p),expected,p);
 console.log('V10 hashes OK');
}
console.log('Web package verified');
