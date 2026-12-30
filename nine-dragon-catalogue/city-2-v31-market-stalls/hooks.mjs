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
   const rel=relative(root,fileURLToPath(url));
   const overlay=process.env.STALL_OVERLAY;
   if(overlay && ['src/look/things/market.ts','src/look/green/awning.ts','src/districts/west-market/made.ts','src/districts/west-market/plan.ts','src/districts/west-market/dressing.ts','src/look/doors/fronts.ts'].includes(rel)){
      s=readFileSync(join(overlay,rel),'utf8');
      if(process.env.STALL_MODE==='on')s=s.replace('export const TRADE_STALL_ART = false;','export const TRADE_STALL_ART = true;');
   }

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

assert.equal(commit, '049726043ac62e634b1e81867733ae8253763554', 'pin source checkout');
