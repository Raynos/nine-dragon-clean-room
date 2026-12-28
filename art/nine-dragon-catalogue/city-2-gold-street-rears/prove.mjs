import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {resolve,relative,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const arm=process.argv[2];assert.ok(['stock','off','on'].includes(arm));
if(arm==='on')globalThis.location={search:'?gold-rear-control=courses'};
const root=resolve('src'), overlay=resolve('overlay/src');
const three=resolve(process.env.CITY2_THREE_DIR||'../capture-runtime/deps/node_modules/three');
const scope=pathToFileURL(root+'/').href;
const stub={
 'look/kit/block.ts':'export const PARTS={};',
 'look/doors/fronts.ts':'export const TRADES={};',
 'look/street/edges.ts':'export const drawStretch=0, hangOn=0, onStretch=0, stretches=0, shrine=0;',
 'look/street/signs.ts':'export const BY_DOORS=0, CUT=0, HUNG_OUT=0, PAINTED=0, TUBES=0;',
 'look/green/plants.ts':'export const leafPot=0;',
 'districts/hanging-village/houses.ts':'export const luck=()=>.5, slack=()=>{throw Error("unrelated");};',
 'districts/hanging-village/tops.ts':'export const tops=()=>{};',
};
registerHooks({
 resolve(id,ctx,next){
  if(id==='three/webgpu')return next(pathToFileURL(join(three,'build/three.webgpu.js')).href,ctx);
  if(id.startsWith('.')&&ctx.parentURL?.startsWith(scope)){
   const u=new URL(id,ctx.parentURL);
   if(u.pathname.endsWith('.json'))return {url:u.href,shortCircuit:true};
   const p=fileURLToPath(u)+'.ts',r=relative(root,p);
   if(r in stub||existsSync(p))return {url:u.href+'.ts',shortCircuit:true};
  }
  return next(id,ctx);
 },
 load(url,ctx,next){
  if(!url.startsWith(scope))return next(url,ctx);
  const p=fileURLToPath(url),r=relative(root,p);
  if(p.endsWith('.json'))return {format:'module',source:'export default '+readFileSync(p,'utf8'),shortCircuit:true};
  if(!p.endsWith('.ts'))return next(url,ctx);
  let s=stub[r]??readFileSync(arm!=='stock'&&existsSync(join(overlay,r))?join(overlay,r):p,'utf8');
  if(r==='look/stand/street.ts'){s=s.match(/^export const dice = .*$/m)?.[0];assert.ok(s);}
  if(r==='look/scans/scans.ts'){
   const SCANS=JSON.parse(readFileSync(join(root,'look/scans/sets.json'),'utf8')).sets;
   s='export const SCANS='+JSON.stringify(SCANS)+'; export function layerOf(id){const i=SCANS.findIndex(s=>s.id===id);if(i<0)throw Error("invalid scan "+id);return i;}';
  }
  if(r==='look/street/dress.ts'){
   s=s.replace('export function facade(b: Block,', 'function facadeImpl(b: Block,');
   s+='\nexport function facade(b: Block,o: Parameters<typeof facadeImpl>[1]){return globalThis._facade(b,o,facadeImpl); }\n';
  }
  return {format:'module-typescript',source:s,shortCircuit:true};
 }
});
const esc=p=>pathToFileURL(join(root,p)).href;
const {Shape}=await import(esc('look/parts/shape.ts')), {across}=await import(esc('districts/hanging-village/across.ts'));
const {SCANS}=await import(esc('look/scans/scans.ts'));
const present=p=>Object.fromEntries(Object.entries(p.attributes).sort().map(([k,v])=>[k,{stride:v.itemSize,array:[...v.array]}]));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const trial=[],all=[];
const hung=[];
const b={walls:new Shape(),distant:false,hang(...p){hung.push(p);}};
globalThis._facade=(_b,o,impl)=>{
 const h=[], walls=new Shape(), solids=impl({walls,distant:b.distant,hang(...p){h.push(p)}},o);
 const g=walls.build(),attrs=present(g),index=[...g.index.array];
 const bound=[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()];
 const row={seed:o.seed,from:o.from,top:o.top,left:o.left,right:o.right,geometryHash:hash({attrs,index}),triangles:index.length/3,panes:walls.panes.length,panesHash:hash(walls.panes),lampsHash:hash(walls.lamps),solidsHash:hash(solids),hangHash:hash(h),bound};
 all.push(row);
 if([1780,1626].includes(o.seed)) trial.push({seed:o.seed,attrs,index,panes:walls.panes});
 return impl(b,o);
};
across(b);
const g=b.walls.build(), metadata={all,wallTriangles:g.index.count/3,hungHash:hash(hung),panesHash:hash(b.walls.panes),lampsHash:hash(b.walls.lamps)};
writeFileSync(arm+'-proof.json',JSON.stringify(metadata,null,2)+'\n');writeFileSync(arm+'-shapes.json',JSON.stringify({trial,scans:SCANS.map(({id,mean})=>({id,mean}))})+'\n');
console.log(arm,all.length,metadata.wallTriangles,all.filter(v=>[1780,1626].includes(v.seed)));
