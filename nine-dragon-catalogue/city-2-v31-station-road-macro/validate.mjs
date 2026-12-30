import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';import {gzipSync,gunzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {root,commit,dependencies} from './hooks.mjs';import {model} from './models.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {Shape}=await mod('src/look/parts/shape.ts'); const {SCANS}=await mod('src/look/scans/scans.ts');
const read=p=>JSON.parse(execFileSync('git',['-C',root,'show',commit+':'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));
const [packed,source,proposed,out]=process.argv.slice(3);
const unpack=p=>JSON.parse(gunzipSync(readFileSync(p))), data=unpack(source), stock=unpack(proposed), sq=x=>x*x;
assert.equal(data.source,commit);
const bytes=gunzipSync(readFileSync(packed)),city=isPacked(bytes)?unpackCity(bytes):JSON.parse(bytes.toString());
const original=city.city.pieces.length;undress(city);const active=city.city.pieces.length;
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);cutRooms(built.geo.solids,cuts);
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);built.geo.solids.push(...thingsOf(roofs,city.palette));
const cells=new Cells(built,new Map());const sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})));const ps=new Passages(cuts,sills);
const hashes={};let farPhaseFaces=0, maxFaceError=0;
const hash=n=>createHash('sha256').update(Buffer.concat([Buffer.from(n.pos.buffer),Buffer.from(n.nrm.buffer),Buffer.from(n.idx.buffer),Buffer.from(n.paint.buffer)])).digest('hex');
for(const h of data.targets){
 const r=h.rows[0], live=cells.solid(r.cell).boxes.find(b=>b.nth===r.row&&!b.was&&showsFar(b)&&Number.isInteger(b.piece)&&city.city.pieces[b.piece]?.id===h.piece);
 assert(live);assert.equal(live.piece,h.activeIndex);assert.equal(city.city.pieces[live.piece].g,h.group);assert.deepEqual([live.x,live.y,live.z],r.center);assert.deepEqual([live.hx,live.hy,live.hz],r.half);assert(showsFar(live)&&showsFar(live,THIN_PHONE));assert(!live.was&&!live.hull);
 const geom=joinMesh([live],undefined,[0,0,0]);assert.equal(hash(geom),r.stockGeometryHash);
 hashes[h.piece]={activeIndex:live.piece,row:r.row,cell:r.cell,center:r.center,half:r.half,yaw:h.sourceYaw,hash:hash(geom),stockTriangles:geom.idx.length/3};
 for(const f of h.fronts){
  // Archive plane corners must coincide with actual stock face edges (all six
  // source face quads exist, identify independently from native vertex bytes).
  const a=f.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const positions=Array.from(geom.pos),paint=Array.from(geom.paint);
  const corners=[[0,0],[f.wide,0],[f.wide,f.high],[0,f.high]].map(([u,v])=>[f.at[0]+u*c,f.at[1]+v,f.at[2]-u*s]);
  const indices=[];
  for(let i=0;i<24;i+=4){
   let err=0;for(const q of corners){err=Math.max(err,Math.min(...[0,1,2,3].map(j=>Math.hypot(...q.map((x,k)=>x-positions[(i+j)*3+k])))));} if(err<.005)indices.push([i,err]);
  }
  // All original full-box phases from actual packed bytes and matching archive seed.
  assert.equal(indices.length,1,f.id);const [i,err]=indices[0];maxFaceError=Math.max(maxFaceError,err);
  const ns=[0,1,2,3].map(j=>paint[(i+j)*3+1]);assert.equal(Math.min(...ns),0);assert.equal(Math.max(...ns),Math.round(f.wide/live.paint.pitch));assert([0,1,2,3].every(j=>paint[(i+j)*3+2]===f.seed));farPhaseFaces++;
 }
}
const byFront=new Map(data.targets.flatMap(h=>h.fronts.map(f=>[f.id,{h,f}])));
const accepted=[],holds=[];let approachChecks=0,degenerate=0,orientationErrors=0,maxOverrun=0,vertices=0,triangles=0;const native=[],perCell={},perFamily={},scene=new Shape();
const G=s=>{const g=s.build();return {index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]))}};
const checkMesh=(g,p)=>{
 const a=g.attrs.position.array,n=g.attrs.normal.array,ix=g.index;assert(a.every(Number.isFinite)&&ix.every(i=>i>=0&&i<a.length/3));assert.equal(ix.length%3,0);
 for(let i=0;i<a.length;i+=3)for(let k=0;k<3;k++)maxOverrun=Math.max(maxOverrun,-a[i+k],a[i+k]-[p.w,p.h,p.depth][k]);
 for(let i=0;i<ix.length;i+=3){
  const [A,B,C]=ix.slice(i,i+3).map(j=>a.slice(3*j,3*j+3)),u=B.map((x,k)=>x-A[k]),v=C.map((x,k)=>x-A[k]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const ns=[0,1,2].map(k=>ix.slice(i,i+3).reduce((z,j)=>z+n[4*j+k],0));
  if(Math.hypot(...q)<=1e-9)degenerate++;
  if(q.reduce((z,x,k)=>z+x*ns[k],0)<=0)orientationErrors++;
 }
}
for(const p of stock.fits){
 const {h,f}=byFront.get(p.front);assert.equal(h.piece,p.piece);assert.equal(h.activeIndex,p.activeIndex);
 const [x,y,X,Y]=p.rect;
 assert.equal(p.sourceSeed,f.seed);assert.deepEqual(JSON.parse(JSON.stringify(ps.bays(f))),f.cutBays);assert(p.rect[1]>3.15);
 // A pseudo native full-face bay lets Passages test actual oriented projection.
 approachChecks++;if(ps.projects(f,{x:0,y:0},x,y,p.w,p.h,p.depth-.006,.006)){holds.push({...p,reason:'native projected sill'});continue;}
 const s=new Shape();model(s,p.id,p.w,p.h,p.depth);assert.equal(s.lamps.length+s.panes.length+s.boards.length,0);
 const g=G(s);checkMesh(g,p);p.vertices=g.attrs.position.array.length/3;p.triangles=g.index.length/3;vertices+=p.vertices;triangles+=p.triangles;
 const c=perCell[p.cell]??={vertices:0,triangles:0,placements:0};c.vertices+=p.vertices;c.triangles+=p.triangles;c.placements++;
 const z=perFamily[p.id]??={vertices:0,triangles:0,placements:0};z.vertices+=p.vertices;z.triangles+=p.triangles;z.placements++;accepted.push(p);
 scene.at(p.at,p.turn,()=>model(scene,p.id,p.w,p.h,p.depth));
}
for(const [id,title] of Object.entries(stock.summary.fitFamilies)){
 const parts=accepted.filter(p=>p.id===id);assert(parts.length,id);
 const tally={};for(const p of parts)tally[p.front]=(tally[p.front]??0)+p.w*p.h;
 const front=Object.entries(tally).sort((a,b)=>b[1]-a[1])[0][0], ps=parts.filter(p=>p.front===front),region=ps[0].region;
 const s=new Shape(); for(const p of ps)s.at([p.rect[0]-region[0],p.rect[1]-region[1],0],0,()=>model(s,id,p.w,p.h,p.depth));
 const g=G(s);native.push({id,title,tier:'far',actualPlacement:ps[0],parts:ps.length,coverageM2:tally[front],region,index:g.index,attrs:g.attrs});
}
const world=G(scene);assert.equal(world.index.length/3,triangles);assert.equal(world.attrs.position.array.length/3,vertices);
assert.equal(orientationErrors,0);assert.equal(degenerate,0);assert(maxOverrun<.00002,maxOverrun);
const receipts={...stock.summary,activePostUndressSourcePieces:active,originalSourcePieces:original,sourceNativeRows:hashes,sourcePhaseFaces:farPhaseFaces,maxStockArchiveCornerErrorM:maxFaceError,stockTriangles:12,accepted:accepted.length,approachChecks,approachHolds:holds.length,distinctDesigns:native.length,vertices,triangles,maxOverrunM:maxOverrun,degenerate,orientationErrors,perCell,perFamily,packedSlotAdmission:'not integrated; candidate is separate Shape render-only geometry. Reserve matching targeted slot/lifecycle before runtime integration; do not promote to live.',sourceStockGeometryChanged:false,physicalCollisionChanged:false};
writeFileSync(join(out,'fit-receipt.json'),JSON.stringify(receipts,null,2)+'\n');
writeFileSync(join(out,'placements.json.gz'),gzipSync(JSON.stringify({receipt:receipts,accepted,holds}),{level:9}));
writeFileSync(join(out,'native-models.json.gz'),gzipSync(JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native}),{level:9}));
writeFileSync(join(out,'native-candidate-scene.json.gz'),gzipSync(JSON.stringify(world),{level:9}));
const deps=Object.fromEntries([...dependencies].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(join(out,'source-receipt.json'),JSON.stringify({source:commit,releaseSHA256:data.releaseSHA256,archiveSHA256:data.archiveSHA256,dependencies:{...data.dependencies,...deps}},null,2)+'\n');
console.log(JSON.stringify(receipts,null,2));
