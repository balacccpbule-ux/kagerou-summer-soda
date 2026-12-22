// Send the archived API graph once, only on --run. Works with an existing local ComfyUI.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
import { parseArgs } from 'node:util';
const {values:{scene,run}}=parseArgs({options:{scene:{type:'string',default:'04'},run:{type:'boolean'}}});
assert(/^(0[1-9]|10)$/.test(scene), 'Use --scene 01 through --scene 10');
const file=scene==='04'?'art/01-comfy/api.json':'art/studies/scenes/'+scene+'/api.json';
const graph=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const { seed, steps, cfg, sampler_name, scheduler } = graph[3].inputs;
const { width, height } = graph[5].inputs;
console.log({ scene, model:graph[4].inputs.ckpt_name, seed, steps, cfg, sampler_name, scheduler, width, height });
if (!run) {
  console.log('Plan only. Pass --run to queue one sketch in the local ComfyUI.');
  process.exit(0);
}
const port = Number(process.env.COMFY_PORT || 8188);
assert(Number.isInteger(port) && port > 0 && port <= 65535);
const base = `http://127.0.0.1:${port}/api/`;
async function get(route, options={}) {
  const res = await fetch(base+route, {signal:AbortSignal.timeout(60000),redirect:'error',...options});
  if (!res.ok) throw Error(route+' '+res.status+' '+(await res.text()).slice(0,500));
  return res;
}
const out = path.join(root, 'out','sketch-'+scene+'-'+Date.now());
fs.mkdirSync(out,{recursive:true});
const job = await (await get('prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:graph})})).json();
assert(job.prompt_id, 'No task ID');
const id = encodeURIComponent(job.prompt_id);
fs.writeFileSync(path.join(out,'job.json'),JSON.stringify(job,null,2));
console.log('ComfyUI task',id);
let item;
for(let i=0;i<1200;i++) {
  await sleep(1300);
  const run = (await (await get('history/'+id)).json())[job.prompt_id];
  if(!run) continue;
  if (run.status?.status_str==='error') throw Error('ComfyUI failed. See local execution log for '+id);
  item = run.outputs?.[20]?.images?.[0]; if(item) break;
}
assert(item, 'No output for '+id+' within the polling window. Check the local history before re-submitting.');
const {filename, type, subfolder=''}=item;
const b = Buffer.from(await (await get('view?'+new URLSearchParams({filename,type,subfolder}))).arrayBuffer());
assert.equal(b.readUInt32BE(0),0x89504e47);
assert.equal(b.readUInt32BE(16),width);assert.equal(b.readUInt32BE(20),height);
fs.writeFileSync(path.join(out,'sketch.png'),b,{flag:'wx'});
console.log(out);
