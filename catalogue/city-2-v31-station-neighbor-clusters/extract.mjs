import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,commit,dependencies} from './hooks.mjs';
const mod = p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {CityFronts,keyOf,nameOf,thrown}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {cellOf}=await mod('src/core/space.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const readBytes=p=>{dependencies.add(p);return execFileSync('git',['-C',root,'show',commit+':'+p],{maxBuffer:32*1024*1024})};
const read=p=>JSON.parse(readBytes(p));
const cityFile=readFileSync(process.argv[3]); const releaseSHA256=createHash('sha256').update(cityFile).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const bytes=gunzipSync(cityFile),city=isPacked(bytes)?unpackCity(bytes):JSON.parse(bytes.toString());
const frontBytes=readBytes('src/zone/city/fronts/878defec.fronts'), frontArchive=new CityFronts(gunzipSync(frontBytes));
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);
const prior=JSON.parse(readFileSync(process.argv[4])); const sills={sills:EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})))}; console.log("current approaches",sills.sills.length);
const ps=new Passages(cuts,sills.sills);
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);built.geo.solids.push(...thingsOf(roofs,city.palette));
const landBytes=readBytes('src/zone/city/land/878defec.land'); const landRaw=landBytes[0]===31?gunzipSync(landBytes):landBytes;
const cells=new Cells(built,unpackLand(landRaw.buffer.slice(landRaw.byteOffset,landRaw.byteOffset+landRaw.byteLength)));
const groupPieces=city.city.pieces.filter(p=>['2668','2669'].includes(String(p.g)));
const wanted=groupPieces.filter(p=>p.shape==='homes'); const exact=new Set(wanted.map(p=>String(p.id)));
const groupRegister=JSON.parse(gunzipSync(readFileSync(process.argv[6]))).filter(x=>['2668','2669'].includes(String(x[1])));
assert.equal(wanted.length,80);assert.equal(groupPieces.length,139);
assert.deepEqual([...exact].sort(),groupRegister.map(r=>r[0]).sort());
console.log('actual post-undress original source targets',wanted);

const housing=new Map(), rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const tilt=!!(b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6));
 const rad=Math.hypot(b.hx,b.hy,b.hz);
 if(!wanted.some(p=>Math.hypot(b.x-p.c[0],b.z-p.c[2])<=rad+24&&Math.abs(b.y-p.c[1])<=b.hy+p.size[1]/2+10))continue;
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const row={tilt,row:b.nth??null,piece:p?.id??null,group:p?.g??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),inside:b.inside??false};
 rows.push(row);
 // Actual source Drowned Market arc lower housing; broad extant arc, no placeholder labels.
 if(!p||!exact.has(String(p.id)))continue;
 if(tilt || b.inside || b.hull || !showsFar(b) || !showsFar(b,THIN_PHONE) || b.was || !b.paint || b.paint.as<64 || b.paint.as>=80)continue;
 const k=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 if(!housing.has(k)){
  const f=frontArchive.in(cellOf(...p.c)).filter(n=>keyOf(n)===k);
  if(!f.length)continue;
  housing.set(k,{piece:p.id,activeIndex:b.piece,group:p.g,center:p.c,sourceSize:p.size,sourceYaw:p.yaw,source:p,fronts:f.map(f=>({...f,cutBays:ps.bays(f),bands:ps.bands(f)})),sills:[],rows:[]});
 }
 const mesh=joinMesh([b],undefined,[0,0,0]); row.nominalPaint=Array.from(mesh.paint??[]); row.stockGeometryHash=createHash('sha256').update(Buffer.concat([Buffer.from(mesh.pos.buffer),Buffer.from(mesh.nrm.buffer),Buffer.from(mesh.idx.buffer),Buffer.from(mesh.paint.buffer)])).digest('hex');
 row.phone=showsFar(b,THIN_PHONE); housing.get(k).rows.push(row);
}
const targets=[...housing.values()].filter(h=>h.rows.length===1); console.log('SINGLE STOCK ROW TARGETS',targets.length, 'multi', [...housing.values()].filter(h=>h.rows.length!==1).map(h=>h.piece));
const selectedRows=new Map(targets.map(h=>[h.piece,h.rows[0]]));
for(const h of targets) for(const f of h.fronts){
 const r=selectedRows.get(h.piece),own=r.nominalPaint[2], forward=f.id.endsWith('x-')||f.id.endsWith('z+'), n=Math.round(f.wide/r.paint.pitch), bay=f.wide/n;
 const base=f.at[1], offset=(r.paint.as-64)/4, start=Math.floor((base-offset)/3);
 const hazards=[],nominalWindows=[];
 f.phaseMatch=own===f.seed;
 for(let c=0;c<n;c++)for(let k=start;k*3+offset<base+f.high;k++){
  const y0=3*k+offset-base,t=thrown(forward?c:n-1-c,k,own,base+y0), x=c*bay;
  const bounds=(l,b,u,top)=>[x+(forward?l:1-u)*bay,y0+b,x+(forward?u:1-l)*bay,y0+top];
  if(t.kind==='none')continue;
  const hole=bounds(t.x0,t.y0,t.x1,t.y1);hazards.push({kind:'opening',rect:hole});
  if(t.kind==='shutters')hazards.push({kind:'wing',rect:bounds(t.x0-.17,t.y0-.03,t.x1+.17,t.y1+.03)});
  if(t.kind==='balcony')hazards.push({kind:'balcony',rect:bounds(.06,-.02,.94,2.75)});
  if(t.hood)hazards.push({kind:'hood',rect:bounds(t.x0-.06,t.y1+.06,t.x1+.06,t.y1+.24)});
  if(t.cooler)hazards.push({kind:'cooler',rect:bounds(.52,.30,.8,.76)});
  if(t.pipe)hazards.push({kind:'pipe',rect:bounds(-.035,0,.035,3)});
  const [l,b,u,top]=hole,q=[Math.max(l,0),Math.max(b,0),Math.min(u,f.wide),Math.min(top,f.high)];
  if(q[2]-q[0]>.04&&q[3]-q[1]>.04)nominalWindows.push({rect:q,kind:t.kind,light:t.behind.lit,hue:t.behind.hue,curtain:t.behind.curtain});
 }
 f.nominalHazards=hazards;f.nominalWindows=nominalWindows;
}

for(const h of targets)for(const f of h.fronts)for(const b of f.bays){
 // Every possible source approach and cut validated externally against actual geometry;
 // ps.projects requires actual parts; retain original f/b records.
}
const deps=Object.fromEntries([...dependencies].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[5],gzipSync(JSON.stringify({source:commit,releaseSHA256,archiveSHA256:createHash('sha256').update(frontBytes).digest('hex'),groups2668and2669:{sourcePieces:groupPieces.length,housingBlocks:wanted.length,housingStableIds:[...exact].sort()},cuts:cuts.length,approaches:sills.sills.length,rows,targets,palette:city.palette,scans:SCANS.map(({id,mean})=>({id,mean})),dependencies:deps})));
console.log('target blocks',targets.length,'rows',rows.length,'fragments',targets.reduce((n,x)=>n+x.rows.length,0),'fronts',targets.reduce((n,x)=>n+x.fronts.length,0),'bays',targets.reduce((n,x)=>n+x.fronts.reduce((m,y)=>m+y.bays.length,0),0));
