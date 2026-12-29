import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
const root=resolve(process.argv[2] ?? '.'), out=resolve(process.argv[3] ?? './out');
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
   if(url.endsWith('/src/look/street/dress.ts')){
      const needle='export function facade(b: Block,';
      assert.equal(s.split(needle).length,2);
      s=s.replace(needle,'function auditFacadeImpl(b: Block,');
      s += '\nexport function facade(b: Block, o: Parameters<typeof auditFacadeImpl>[1]) { return globalThis.__city2AuditFacade(b,o,auditFacadeImpl); }\n';
   }
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});

assert.equal(commit, '049726043ac62e634b1e81867733ae8253763554', 'pin source checkout');
assert.equal(git('status','--porcelain','--untracked-files=no'), '', 'clean tracked checkout required');
const {Block, PARTS}=await import(pathToFileURL(join(root,'src/look/kit/block.ts')).href);
let drawn=[], facadeCalls=[], calls=0;
globalThis.__city2AuditFacade=(block, ask, original)=>{
 const t=block.walls.triangles, p=block.walls.panes.length;
 const caller=new Error().stack?.match(/\b(src\/districts\/[^ :]+\.ts):(\d+):(\d+)/)?.slice(1).join(':');
 const result=original(block,ask);
 facadeCalls.push({...ask,caller,distant:block.distant===true,wallTriangles:block.walls.triangles-t,panes:block.walls.panes.length-p});
 return result;
};
const transforms=new WeakMap();
const originalAt=Block.prototype.at, originalDraw=Block.prototype.draw, originalHang=Block.prototype.hang;
const num=x=>Math.round(x*1e6)/1e6;
const origin=(p,yaw,where)=>{const t=yaw*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [p[0]+c*where[0]+s*where[2],p[1]+where[1],p[2]-s*where[0]+c*where[2]];};
Block.prototype.at=function(where,turn,fn){
 const old=transforms.get(this)??{p:[0,0,0],yaw:0};
 transforms.set(this,{p:origin(old.p,old.yaw,where),yaw:old.yaw+turn});
 try{return originalAt.call(this,where,turn,fn);}finally{transforms.set(this,old);}
};
let route='draw', depth=0, rejects=0;
Block.prototype.hang=function(...args){const prev=route; route='hang';try{const ok=originalHang.apply(this,args);if(!ok)rejects++;return ok;}finally{route=prev;}};
Block.prototype.draw=function(part,where,turn,o){
 const here=transforms.get(this)??{p:[0,0,0],yaw:0}, t=this.triangles, active=route; calls++;
 const src=new Error().stack?.split('\n').slice(1).map(k=>k.match(/\b(src\/(?:districts|look|zone)\/[^ :]+\.ts):(\d+):(\d+)/)).filter(Boolean)??[];
 const index=drawn.length;
 drawn.push(null);
 const nested=depth++>0;
 try{ const result=originalDraw.call(this,part,where,turn,o);
 const meta=PARTS[part], [lo,hi]=meta.wide??[meta.size[0],meta.size[0]];
 drawn[index]={part,route:active,nested,at:origin(here.p,here.yaw,where).map(num),yaw:num(here.yaw+turn),triangles:this.triangles-t,distant:this.distant,ask:{...o,wide:Math.max(lo,Math.min(hi,o.wide??meta.size[0]))},caller:src[0]?.slice(1).join(':'),districtCaller:src.find(m=>m[1].startsWith('src/districts/'))?.slice(1).join(':')};
 return result;}finally{depth--;}
};
const all=git('ls-tree','-r','--name-only',commit,'src/districts').trim().split('\n').filter(p=>p.endsWith('/shapes.ts')&&/^src\/districts\/[^/]+\/shapes\.ts$/.test(p));
const picks=process.argv.slice(4);
const coverage=[], rows=[], facades=[];
for(const path of all.filter(p=>picks.length===0||picks.includes(p.split('/')[2]))){
 const district=path.split('/')[2]; drawn=[];facadeCalls=[];rejects=0;calls=0;
 if(process.env.CITY2_TRACE_PROGRESS) console.error(district);
 try{
   const {shapes}=await import(pathToFileURL(join(root,path)).href);
   if(typeof shapes!=='function'){ coverage.push({district,path,status:'no shapes export'}); continue; }
   const result=shapes({phone:false,breaks:false});
   const at=result.at ? [result.at.x,result.at.y,result.at.z] : [0,0,0];
   assert.ok(at.every(Number.isFinite));
   const emit=drawn.filter(Boolean);
   assert.equal(emit.length,calls);
   for(const [i,r] of emit.entries()){
     assert.ok(r.at.every(Number.isFinite)&&Number.isFinite(r.yaw)&&r.triangles>=0);
     rows.push({district,path,ordinal:i+1,...r,worldIfMergedAt:r.at.map((v,k)=>num(v+at[k]))});
   }
   for(const [i,r] of facadeCalls.entries())facades.push({district,ordinal:i+1,...r});
   coverage.push({district,path,facadeRequests:facadeCalls.length,status:'ran',drawCalls:calls,rejectedHangCalls:rejects,rootDrawCalls:emit.filter(r=>!r.nested).length,positiveRootDrawCalls:emit.filter(r=>!r.nested&&r.triangles>0).length,drawnAt:at});
 }catch(e){coverage.push({district,path,status:'failed',reason:e.message,partialDrawsDiscarded:calls});}
}
const count=map=>Object.fromEntries([...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])));
const types=new Map();
const placed=rows.filter(r=>!r.nested&&r.triangles>0);
for(const row of placed){types.set(row.part,(types.get(row.part)??0)+1);}
const stats={commit,threeRevision:(await import('three/webgpu')).REVISION,scope:'desktop non-break authored district shape exports, only Block.draw; do not sum with packed or interior inventories',modules:coverage.length,ran:coverage.filter(q=>q.status==='ran').length,coveredWithParts:new Set(placed.map(q=>q.district)).size,rows:rows.length,positiveRootDraws:placed.length,uniquePartKinds:types.size,parts:count(types),facadeRequests:facades.length,facadePanes:facades.reduce((n,r)=>n+r.panes,0),facadeDigest:createHash('sha256').update(JSON.stringify(facades)).digest('hex'),digest:createHash('sha256').update(JSON.stringify(rows)).digest('hex')};
const fields=['district','ordinal','part','route','nested','x','y','z','yaw','triangles','distant','generator','authored_caller','seed','width','options'];
const csv=as=>as.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'coverage.json'),JSON.stringify({stats,coverage},null,2)+'\n');
writeFileSync(join(out,'facades.csv'),[csv(['district','ordinal','seed','left_x','left_z','right_x','right_z','from_y','top_y','distant','wall_triangles','pane_records','source','options']),...facades.map(r=>csv([r.district,r.ordinal,r.seed,...r.left,...r.right,r.from,r.top,r.distant,r.wallTriangles,r.panes,r.caller,JSON.stringify({reach:r.reach,bare:r.bare,clear:r.clear})]))].join('\n')+'\n');
writeFileSync(join(out,'placements.csv'),[csv(fields),...placed.map(r=>csv([r.district,r.ordinal,r.part,r.route,r.nested,...r.at,r.yaw,r.triangles,r.distant,r.caller,r.districtCaller,r.ask.seed,r.ask.wide,JSON.stringify(r.ask)]))].join('\n')+'\n');
console.log(stats);
