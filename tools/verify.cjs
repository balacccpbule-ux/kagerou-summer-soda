const fs=require('node:fs'), crypto=require('node:crypto'), path=require('node:path'), assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p));
const hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
const api=json('art/01-comfy/api.json');
const gui=json('art/01-comfy/workflow.json').nodes;
const values=id=>gui.find(n=>n.id===id).widgets_values;
const {seed,steps,cfg,sampler_name,scheduler,denoise}=api[3].inputs;
assert.deepEqual(values(3),[seed,'fixed',steps,cfg,sampler_name,scheduler,denoise]);
assert.equal(values(4)[0],api[4].inputs.ckpt_name);
for (const id of [6,7]) assert.equal(values(id)[0],api[id].inputs.text);
assert.deepEqual(values(5).slice(0,3),[1280,720,1]);
const sketch=read('art/01-comfy/sketch.png');
const tag=sketch.indexOf('tEXtprompt\0');
assert(tag>4);
const prompt=JSON.parse(sketch.subarray(tag+11,tag+4+sketch.readUInt32BE(tag-4)).toString());
assert.deepEqual(prompt,api);
for(const [name,w,h] of [['art/01-comfy/sketch.png',1280,720],['art/02-illustration/selection.png',1672,941],['art/04-garden/clean.png',1672,941],['art/06-hand/汽水放晴-手改精修.png',1672,941],['Web/summer.png',3840,2160]]){
 const b=read(name);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h],name);
}
console.log('ComfyUI graph, embedded prompt, canvas sizes OK');
if(process.argv.includes('--art')) process.exit(0);
const folder='Kagerou_Summer_Soda_4K/';
const manifest=json(folder+'project.json');
assert(!manifest.workshopid && manifest.type==='web');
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
