import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join,dirname,relative} from 'node:path';
export const root=resolve(process.argv[2]??'/tmp/nd2-resume-main'),commit='9354cb494088c0af2cf7a01f7832feefa5a6b6a3',loaded=new Set();
const three=dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const requ=createRequire(join(root,'package.json'));
const depPaths=Object.fromEntries(['@dimforge/rapier3d-compat','meshoptimizer'].map(n=>[n,requ.resolve(n)]));
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts'])if(existsSync(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='@dimforge/rapier3d-compat'||spec==='meshoptimizer'){const f=depPaths[spec];return next(pathToFileURL(f).href,ctx)}
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build)return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 if(!url.startsWith('file:'))return next(url,ctx);
 const p=fileURLToPath(url), rel=relative(root,p);
 if(isAsset(new URL(url).pathname))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith('.json')){if(!rel.startsWith('..'))loaded.add(rel);return {format:'module',source:'export default '+JSON.stringify(JSON.parse(readFileSync(p,'utf8'))),shortCircuit:true}}
 const r=next(url,ctx);
 if(!rel.startsWith('..')&&url.endsWith('.ts')&&!rel.startsWith('node_modules')){loaded.add(rel);let s=typeof r.source==='string'?r.source:Buffer.from(r.source??[]).toString();
  if(rel==='src/zone/city/district.ts'){
    const cards=readdirSync(join(root,'src/districts')).filter(x=>existsSync(join(root,'src/districts',x,'card.ts'))).map(x=>'../../districts/'+x+'/card.ts').sort();
    const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
    assert.equal(s.split(needle).length,2,'district source glob changed');
    s=cards.map((x,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(x)+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((x,i)=>JSON.stringify(x)+':__roofCard'+i).join(',')+'}');
  }
  return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args)=>({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});
