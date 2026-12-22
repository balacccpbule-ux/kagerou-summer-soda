const fs=require('fs'),path=require('path'),root=path.dirname(__dirname),web=path.join(root,'Web');
// The two source PNGs are canonical. Generate JS only for offline file:// loading.
function embed(sourcePath, modulePath, key) {
  const png = fs.readFileSync(path.join(root, sourcePath));
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error('Expected a PNG at '+sourcePath);
  const js = "window."+key+"='data:image/png;base64,"+png.toString('base64')+"';";
  fs.writeFileSync(path.join(root,'Web',modulePath), js);
}
embed('Web/summer.png', 'v2.js', 'summerImage');
embed('art/04-garden/clean.png', 'garden.js', 'gardenURI');
fs.mkdirSync(path.join(__dirname,'检查'),{recursive:true});
const source=name=>fs.readFileSync(path.join(web,name),'utf8').replace(/^\uFEFF/,'');
const scripts=['v2.js','garden.js','breeze.js'].map((file,i)=>{
 const body=source(file);if(body.includes('</script>'))throw Error(file);
 return '<script id="'+['artset','gardenURI','engine'][i]+'">'+body+'\n</script>'
}).join('\n');
const wall=source('index.html').replace(/<script src="v2.js">.*?<script src="breeze.js"><\/script>/,'<!--DATA-->');
if(!wall.includes('<!--DATA-->'))throw Error('Cannot bundle');
fs.writeFileSync(path.join(root,'汽水放晴 4K-单文件壁纸.html'),wall.replace('<!--DATA-->',()=>scripts));
const studio=fs.readFileSync(path.join(__dirname,'studio.html'),'utf8').replace(/^\uFEFF/,'').replace('<!--ENGINE-->',()=>scripts).replace('PLACEHOLDER',()=>JSON.stringify(wall).replaceAll('</script>','<\\/script>'));
fs.writeFileSync(path.join(root,'试映与调节.html'),studio);


const publish=path.join(root,'Kagerou_Summer_Soda_4K');
fs.mkdirSync(publish,{recursive:true});
const webHtml=wall.replace('<!--DATA-->',()=>scripts);
const publicBuild=webHtml.replace(/<script>\s*addEventListener\("keydown"[\s\S]+?<\/script>/,'');
if(!publicBuild.includes('wallpaperPropertyListener')||!publicBuild.includes('applyUserProperties'))throw Error('listeners missing');
fs.writeFileSync(path.join(publish,'index.html'),publicBuild);
const item=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8').replace(/^\uFEFF/,''));
fs.writeFileSync(path.join(publish,'project.json'),JSON.stringify(item,null,2)+'\n');
fs.copyFileSync(path.join(__dirname,'preview.gif'),path.join(publish,'preview.gif'));
