import {root,commit,dependencies} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const [src,fitFile,out]=process.argv.slice(3);const unpack=p=>JSON.parse(gunzipSync(readFileSync(p)));
const data=unpack(src),placement=unpack(fitFile);const mod=p=>import(pathToFileURL(join(root,p)));
const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {EVERY}=await mod('src/zone/city/district.ts');const {Shape}=await mod('src/look/parts/shape.ts');const {SCANS}=await mod('src/look/scans/scans.ts');const {joinMesh}=await mod('src/page/cells.ts');
const cuts=JSON.parse(execFileSync('git',['-C',root,'show',commit+':src/zone/city/cuts/878defec.json'],{encoding:'utf8',maxBuffer:32*1024*1024})).map(roomOfRow);
const sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s}))); const ps=new Passages(cuts,sills);
const hosts=[...data.targets,...data.foundations],fronts=new Map(hosts.flatMap(h=>h.fronts.map(f=>[f.id,{f,h}]))),verified=[],rejects=[],stockHashes={};
for(const h of hosts)for(const r of h.rows){
 const [x,y,z]=r.center,[hx,hy,hz]=r.half,b={x,y,z,hx,hy,hz,rot:r.rot,tone:r.tone,paint:r.paint};
 const g=joinMesh([b],undefined,[0,0,0]); const sig=createHash('sha256').update(Buffer.from(g.pos.buffer)).update(Buffer.from(g.nrm.buffer)).update(Buffer.from(g.idx.buffer)).update(Buffer.from(g.paint.buffer)).digest('hex');
 const key=r.cell+':'+r.row;assert(!stockHashes[key]);stockHashes[key]={sha256:sig,ownerSeed:g.paint[2],triangles:g.idx.length/3,phase:[...new Set(Array.from(g.paint).filter((_,i)=>i%3===1))],activeIndex:r.activeIndex,piece:r.piece,center:r.center,half:r.half};
}
let approachChecks=0,masked=0,maskChecks=0,sourceChecks=0;
const overlap=(a,b,pad=0)=>Math.min(a[2],b[2]+pad)-Math.max(a[0],b[0]-pad)>1e-5&&Math.min(a[3],b[3]+pad)-Math.max(a[1],b[1]-pad)>1e-5;
for(const p of placement.fits){
 const {f,h}=fronts.get(p.front),r=f.fragments.find(r=>r.cell===p.cell&&r.row===p.row),hash=stockHashes[p.cell+':'+p.row];assert(r);
 assert.equal(h.piece,p.piece);assert.equal(r.activeIndex,p.activeIndex);assert.deepEqual(r.center,p.sourceCenter);assert.deepEqual(r.half,p.sourceHalf);
 assert.equal(hash.sha256,p.sourceMeshSHA256);assert.equal(hash.ownerSeed,p.stockSeed);assert.equal(f.seed,p.sourceSeed);assert.deepEqual(p.phase,[r.u0,r.u1]);
 const fit=ps.bays(f);assert.deepEqual(fit,f.cutBays);assert.deepEqual(ps.bands(f),f.bands);
 let bad=false;
 for(const q of p.parts){approachChecks++;const lo=q.lo,hi=q.hi,rect=[lo[0],lo[1],hi[0],hi[1]];assert(lo[0]>=r.lo[0]&&lo[1]>=r.lo[1]&&hi[0]<=r.hi[0]&&hi[1]<=r.hi[1]);
  maskChecks+=r.masks.length;assert(!r.masks.some(a=>overlap(rect,a,.065)));
  for(const b of [...f.bays,...f.cutBays]){
   sourceChecks++;if(b.walk||['shop','door','shutter'].includes(b.fill.is))assert(!overlap(rect,[b.x,b.y,b.x+b.wide,b.y+b.high]));
   if(b.hole)assert(!overlap(rect,[b.x+b.hole.x,b.y+b.hole.y,b.x+b.hole.x+b.hole.wide,b.y+b.hole.y+b.hole.high]));
   for(const g of b.hung??[]){const x=b.x+b.wide/2+g.x;assert(!overlap(rect,[x-g.wide/2,b.y+g.y,x+g.wide/2,b.y+g.y+g.high]));}
  }
  if(ps.projects(f,{x:0,y:0},lo[0],lo[1],hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],lo[2]))bad=true;
 }
 if(bad)rejects.push(p);else verified.push(p);
}
const stats=placement.summary;
stats.nativeApproachChecks=approachChecks;stats.approachRejections=rejects.length;stats.secondPassStockMaskChecks=maskChecks;stats.secondPassNativeBayChecks=sourceChecks;
stats.fitCounts=Object.fromEntries(Object.keys(stats.designs).map(k=>[k,verified.filter(p=>p.design===k).length]));stats.candidateModuleInstances=verified.length;stats.partCount=verified.reduce((n,p)=>n+p.parts.length,0);stats.fittedBlocksIncludingFoundations=new Set(verified.map(p=>p.piece)).size;stats.fittedFaces=new Set(verified.map(p=>p.front)).size;stats.farTriangles=stats.partCount*10;stats.sourceStockRenderTriangles=Object.values(stockHashes).reduce((n,x)=>n+x.triangles,0);
stats.registerClosedViews=314;stats.nativeClosedNonWalkViews=stats.nativeClosedViews;stats.nativeClosedWalkViews=7;stats.note='Headless current source-native worker windows, per-fragment exact packed paint bytes nominal masks, original source piece/cell matching and Passages aperture/mount fit. Optional far visual geometry, no live shader/scene/gameplay or frame cost claim. No seed continuity patch proposed.';
const native=[], reps=[];
for(const [id,title] of Object.entries(stats.designs)){
 const choices=verified.filter(p=>p.design===id);assert(choices.length,id);
 const p=choices.sort((a,b)=>b.parts.reduce((n,q)=>n+(q.hi[0]-q.lo[0])*(q.hi[1]-q.lo[1]),0)-a.parts.reduce((n,q)=>n+(q.hi[0]-q.lo[0])*(q.hi[1]-q.lo[1]),0))[0];
 const origin=[p.bounds[0],p.bounds[1],0], s=new Shape();
 for(const q of p.parts)s.box(q.lo.map((v,i)=>v-origin[i]),q.hi.map((v,i)=>v-origin[i]),{scan:'plain',tint:q.rgb,wet:.33,grime:.59},{skip:'z'});
 const g=s.build(),index=Array.from(g.index.array),attrs=Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]));
 assert(g.attributes.position.array.every(Number.isFinite));assert(index.every(v=>v>=0&&v<g.attributes.position.count));
 for(let i=0;i<index.length;i+=3){const [p,q,r]=index.slice(i,i+3).map(v=>attrs.position.array.slice(v*3,v*3+3)),u=q.map((v,k)=>v-p[k]),w=r.map((v,k)=>v-p[k]);assert(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-10);}
 native.push({id,title,tier:'far',index,attrs});reps.push({design:id,sourcePiece:p.piece,sourceRow:p.row,front:p.front,cell:p.cell,stockSeed:p.stockSeed,sourceSeed:p.sourceSeed,origin,triangles:index.length/3});
}
stats.representativeGLBs=native.length;stats.actualModuleTriangles=native.reduce((n,x)=>n+x.index.length/3,0);
writeFileSync(join(out,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native}));
writeFileSync(join(out,'representatives.json'),JSON.stringify(reps,null,2)+'\n');
writeFileSync(join(out,'placements.json.gz'),gzipSync(JSON.stringify({summary:stats,fits:verified,approachRejected:rejects.map(({piece,row,front,bay,design})=>({piece,row,front,bay,design})),stockHashes})));
writeFileSync(join(out,'fit-receipt.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify(stats,null,2));
