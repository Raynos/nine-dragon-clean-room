import {registerHooks} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const root=resolve(process.argv[2]);
const three=resolve(process.env.CITY2_THREE_DIR);
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',maxBuffer:32<<20});
export const commit=git('rev-parse','HEAD').trim();
const fallback=process.env.CITY2_FULL_SOURCE?resolve(process.env.CITY2_FULL_SOURCE):null;
const tree=new Set(git('ls-tree','-r','--name-only',commit,'src').trim().split('\n'));
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);
const source=p=>tree.has(relative(root,p));
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['', '.ts','/index.ts']) if(source(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build) return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 const p=fileURLToPath(url);
 if(isAsset(p))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith('.json')&&source(p))return {format:'module',source:'export default '+git('show',commit+':'+relative(root,p)),shortCircuit:true};
 if(p.startsWith(root+'/')&&p.endsWith('.ts')){
  let s=existsSync(p)?readFileSync(p,'utf8'):git('show',commit+':'+relative(root,p));
  if(process.env.BLACK_GORGE_PATCH && p.endsWith('/src/districts/black-streets/gorge.ts'))s=readFileSync(process.env.BLACK_GORGE_PATCH,'utf8');
  return {format:'module-typescript',source:s.replace(/import\.meta\.glob/g,'((..._args)=>({}))').replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})"),shortCircuit:true};
 }
 return next(url,ctx)
}});
