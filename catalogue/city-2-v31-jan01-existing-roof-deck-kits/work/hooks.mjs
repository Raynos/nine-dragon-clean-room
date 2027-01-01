import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join,dirname,relative} from 'node:path';
export const root=resolve(process.argv[2]??process.cwd());
export const commit='9354cb494088c0af2cf7a01f7832feefa5a6b6a3', loaded=new Set();
const rq=createRequire(join(root,'package.json')), three=dirname(dirname(rq.resolve('three'))),deps=Object.fromEntries(['@dimforge/rapier3d-compat','meshoptimizer'].map(k=>[k,rq.resolve(k)]));
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm|css|woff2)$/.test(p);
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u); if(p.endsWith('.json')||isAsset(p))return{url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts','.js','/index.js'])if(existsSync(p+suffix))return{url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='@dimforge/rapier3d-compat'||spec==='meshoptimizer')return next(pathToFileURL(deps[spec]).href,ctx);
 if(spec==='three'||spec.startsWith('three/')){
  const b={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(b)return next(pathToFileURL(join(three,'build',b)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx);
},load(url,ctx,next){
 if(!url.startsWith('file:'))return next(url,ctx);
 const p=fileURLToPath(new URL(url)), path=relative(root,p);
 if(isAsset(p))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
 if(p.endsWith('.json')&&p.startsWith(root+'/')){loaded.add(path);return {format:'module',source:'export default '+JSON.stringify(JSON.parse(readFileSync(p,'utf8'))),shortCircuit:true}}
 const r=next(url,ctx);
 if(p.startsWith(root+'/')&&p.endsWith('.ts')){
   loaded.add(path);let s=typeof r.source==='string'?r.source:Buffer.from(r.source??[]).toString();
   if(path==='src/zone/city/district.ts'){
     const cards=readdirSync(join(root,'src/districts')).map(d=>'src/districts/'+d+'/card.ts').filter(x=>existsSync(join(root,x))).sort();
     const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";assert.equal(s.split(needle).length,2);
     const rel=p=>'../../'+p.slice(4);s=cards.map((p,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__roofCard'+i).join(',')+'}');
   }
   // For all other imports, non-runtime asset globs are not needed by exact geometry construction.
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});
export const readSource=p=>{loaded.add(p);return readFileSync(join(root,p));};
export const blobHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const currentHashes=()=>Object.fromEntries([...loaded].sort().map(p=>[p,blobHash(readFileSync(join(root,p)))]));
