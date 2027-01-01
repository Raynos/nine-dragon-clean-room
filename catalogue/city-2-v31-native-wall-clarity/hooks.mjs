import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
export const root=resolve(process.argv[2] ?? '.');
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
export const commit=git('rev-parse','HEAD').trim();
export const loaded=new Set();

const overlay=process.env.CITY2_ART_OVERLAY && resolve(process.env.CITY2_ART_OVERLAY);
const over=p=>overlay&&p.startsWith(root+'/')&&existsSync(join(overlay,relative(root,p)));
const pilotDir=dirname(fileURLToPath(import.meta.url));
const candidateFiles=new Map([['src/zone/city/tower-far.ts','tower-far.ts'],['src/zone/city/strict-data.ts','strict-data.ts']]);
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('file:')&&over(fileURLToPath(spec)))return {url:spec,shortCircuit:true};
 if(spec.startsWith('file:')&&candidateFiles.has(relative(root,fileURLToPath(spec))))return {url:spec,shortCircuit:true};
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(candidateFiles.has(relative(root,p+'.ts')))return {url:pathToFileURL(p+'.ts').href,shortCircuit:true};
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix)||over(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='@dimforge/rapier3d-compat'&&process.env.CITY2_NODE_MODULES){return next(pathToFileURL(join(process.env.CITY2_NODE_MODULES,'@dimforge/rapier3d-compat/dist/rapier.mjs')).href,ctx)}
 if(spec==='meshoptimizer'&&process.env.CITY2_NODE_MODULES){return next(pathToFileURL(join(process.env.CITY2_NODE_MODULES,'meshoptimizer/index.js')).href,ctx)}
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build) return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 const u=new URL(url),path=relative(root,fileURLToPath(u));
 if(overlay&&over(fileURLToPath(u))){try{git('rev-parse',commit+':'+path);loaded.add(path)}catch{}return {format:'module-typescript',source:readFileSync(join(overlay,path),'utf8'),shortCircuit:true}}
 if(candidateFiles.has(path))return {format:'module-typescript',source:readFileSync(join(pilotDir,candidateFiles.get(path)),'utf8'),shortCircuit:true};
 if(path==='src/zone/city/stream.ts'&&u.search==='?strictPilot')return {format:'module-typescript',source:readFileSync(join(pilotDir,'stream-pilot.ts'),'utf8'),shortCircuit:true};
 if(isAsset(new URL(url).pathname))return {format:"module",source:"export default "+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith(".json")){const path=relative(root,fileURLToPath(url));loaded.add(path);const s=git("show",commit+":"+path);return {format:"module",source:"export default "+JSON.stringify(JSON.parse(s)),shortCircuit:true}}
 const r=next(url,ctx);
 if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){
   const relPath=relative(root,fileURLToPath(url));loaded.add(relPath);
   let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();
   if(url.endsWith('/src/zone/city/district.ts')){
      const cards=git('ls-tree','-r','--name-only',commit,'src/districts').trim().split('\n').filter(x=>/^src\/districts\/[^/]+\/card\.ts$/.test(x));
      const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
      assert.equal(s.split(needle).length,2);
      const rel=p=>'../../'+p.slice(4);
      s = cards.map((p,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__roofCard'+i).join(',')+'}');
   }
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});

assert.ok(['5d502e81f370f7e6b195d766661a28ebf1cf45f9'].includes(commit), 'pin source checkout');
