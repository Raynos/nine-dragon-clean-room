import assert from 'node:assert/strict';
import {registerHooks, createRequire} from 'node:module';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
export const root=resolve(process.argv[2]??'/tmp/nd2-resume-main');
export const commit='9354cb494088c0af2cf7a01f7832feefa5a6b6a3';
export const loaded=new Set();
const req=createRequire(join(root,'package.json'));
const three=dirname(dirname(req.resolve('three')));
const dependencyPaths=Object.fromEntries(['@dimforge/rapier3d-compat','meshoptimizer'].map(x=>[x,req.resolve(x)]));
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm|css|woff2)$/.test(p);
registerHooks({
 resolve(spec,ctx,next){
  if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts'])if(existsSync(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
  }
  if(spec==='three'||spec.startsWith('three/')){
   const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
   if(build)return next(pathToFileURL(join(three,'build',build)).href,ctx);
   return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
  }
  if(spec==='@dimforge/rapier3d-compat' || spec==='meshoptimizer')return next(pathToFileURL(dependencyPaths[spec]).href,ctx);
  return next(spec,ctx);
 },
 load(url,ctx,next){
  const u=new URL(url); if(u.protocol!=='file:')return next(url,ctx);
  const path=relative(root,fileURLToPath(u));
  if(isAsset(u.pathname))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
  if(url.endsWith('.json')&&url.startsWith(pathToFileURL(root+'/').href)){loaded.add(path);return {format:'module',source:'export default '+readFileSync(join(root,path),'utf8'),shortCircuit:true};}
  const r=next(url,ctx);
  if(url.startsWith(pathToFileURL(root+'/').href)&&url.endsWith('.ts')){
   loaded.add(path);
   let s=typeof r.source==='string'?r.source:Buffer.from(r.source??[]).toString();
   if(url.endsWith('/src/zone/city/district.ts')){
    const cards=readdirSync(join(root,'src/districts'),{withFileTypes:true}).filter(x=>x.isDirectory()&&existsSync(join(root,'src/districts',x.name,'card.ts'))).map(x=>'src/districts/'+x.name+'/card.ts').sort();
    const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
    assert.equal(s.split(needle).length,2); const rel=p=>'../../'+p.slice(4);
    s=cards.map((p,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__roofCard'+i).join(',')+'}');
   }
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
  }
  return r;
 }
});
