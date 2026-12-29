import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
export const root=resolve(process.env.CITY2_REPO ?? '.');
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
const commit=git('rev-parse','HEAD').trim();

const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build) return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 if(isAsset(new URL(url).pathname))return {format:"module",source:"export default "+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith(".json")){const path=relative(root,fileURLToPath(url));const s=git("show",commit+":"+path);return {format:"module",source:"export default "+JSON.stringify(JSON.parse(s)),shortCircuit:true}}
 const r=next(url,ctx);
 if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){
   let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();
   const globs={
     'shapes.ts':['here'], 'shapes-worker.ts':['all'], 'cuts.ts':['FILES'],
   };
   const p=relative(root,fileURLToPath(url));
   if(p.startsWith('src/zone/city/') && globs[p.split('/').at(-1)]){
     if(p.endsWith('/cuts.ts')){
       const needle="import.meta.glob<readonly Row[]>('./cuts/*.json', { import: 'default' })";
       assert.ok(s.includes(needle));
       s=s.replace(needle,`{"./cuts/878defec.json":()=>import('./cuts/878defec.json').then(m=>m.default)}`);
     }else{
       const needle="import.meta.glob<Shapes>('../../districts/*/shapes.ts', { import: 'shapes' })";
       assert.ok(s.includes(needle));
       s=s.replace(needle, '{'+['hanging-village','mill-roofs'].map(id=>`"../../districts/${id}/shapes.ts":()=>import('../../districts/${id}/shapes.ts').then(m=>m.shapes)`).join(',')+'}');
     }
   }
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});


assert.equal(commit,'049726043ac62e634b1e81867733ae8253763554');
