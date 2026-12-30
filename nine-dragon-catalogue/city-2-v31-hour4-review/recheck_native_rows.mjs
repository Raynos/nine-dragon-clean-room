// Reconstruct current native cells independently and compare exact stable-ID/cell/row/geometry.
// No game edits. Same public release and exact pinned current source.
import assert from 'node:assert/strict';
import {root,commit,dependencies} from './hooks.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const read=(p)=>JSON.parse(execFileSync('git',['-C',root,'show',commit+':'+p],{maxBuffer:32*1024*1024}));
const payload=readFileSync(process.argv[3]);
assert.equal(createHash('sha256').update(payload).digest('hex'),'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const bytes=gunzipSync(payload),city=isPacked(bytes)?unpackCity(bytes):JSON.parse(bytes.toString());
const original=city.city.pieces;
undress(city); // undress REASSIGNS the array; index is post-undress.
const active=city.city.pieces;
assert.notEqual(original,active);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);cutRooms(built.geo.solids,cuts);
built.geo.solids.push(...thingsOf(standing(read('src/zone/city/roofs/878defec.json'),EVERY),city.palette));
const cells=new Cells(built,new Map());
const roots=process.argv[4];
const get=(team,f,hour=4)=>JSON.parse(gunzipSync(readFileSync(join(roots,'nd2-v31-hour'+hour+'-'+team,'publish',f))));
const normalize=r=>({...r,center:r.center??r.sourceCenter,half:r.half??r.sourceHalf,activeIndex:r.activeIndex??r.activePieceIndex??r.sourcePieceIndex??r.pieceIndex});
const kitchen=get('kitchen-line','source-native.json.gz');
const station=get('station-north','candidate-placements.json.gz');
const blind=get('blindbacks','placements.json.gz');
const tower=get('new-tower','restoration-mounts.json.gz',3).selected;
const strict=tower.filter(r=>r.strictNominalPaintClear===true);
const strictRows=strict.map(r=>({...r,piece:'none',center:r.originalCenter,half:r.originalHalf}));
const inputs={
 stationMounts:[...station.structural,...station.overlays].map(r=>r.source),
 stationTargets:get('station-north','source-native.json.gz').targets.flatMap(t=>t.rows.map(r=>({...r,piece:t.piece}))),
 kitchenTargets:[...kitchen.targets,...kitchen.foundations].flatMap(t=>t.rows.map(r=>({...r,piece:t.piece}))),
 kitchenMounts:get('kitchen-line','placements.json.gz').fits,
 westTargets:get('west-market','source-native.json.gz').targets.flatMap(t=>t.rows.map(r=>({...r,piece:t.piece}))),
 westMounts:get('west-market','placements.json.gz').fits,
 blindbacks:blind,
 casingMaterial:get('blindbacks','casing-material-addresses.json.gz').targets,
 adjacentTargets:get('adjacent-housing','source-native.json.gz').targets.flatMap(t=>t.rows.map(r=>({...r,piece:t.piece}))),
 adjacentMounts:get('adjacent-housing','placements.json.gz').accepted,
 towerStrict:strictRows,
};
const all=Object.values(inputs).flat().map(normalize);
const key=r=>[r.cell,r.row,String(r.piece)].join('|');
const requested=new Set(all.map(key)),selected=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 const p=Number.isInteger(b.piece)?active[b.piece]:undefined;
 const pid=p?String(p.id):'none';const k=[id,b.nth,pid].join('|');
 if(!requested.has(k))continue;
 const v={row:b.nth,cell:id,piece:pid,pieceIndex:b.piece,group:p?String(p.g):'drawn near-only',center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],far:showsFar(b),phone:showsFar(b,THIN_PHONE),near:!!b.near,paint:b.paint??null,rot:b.rot??{x:0,y:0,z:0,w:1}};
 if(!selected.has(k))selected.set(k,[]);selected.get(k).push(v);
}
const close=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-6);
const cmp=(raw,kind)=>{
 const rows=raw.map(normalize);let matched=0,mismatches=[],ambiguous=0,checkedActiveIndices=0;
 for(const p of rows){
   const k=key(p),same=selected.get(k)??[];
   const cand=same.filter(x=>close(p.center,x.center)&&close(p.half,x.half)&&(p.activeIndex==null||p.activeIndex===x.pieceIndex)&&(p.group==null||String(p.group)===x.group));
   if(!cand.length){mismatches.push({key:k,declared:{center:p.center,half:p.half,activeIndex:p.activeIndex,group:p.group},actual:same.slice(0,3)});continue}
   if(kind==='towerStrict')assert(cand.some(x=>x.near&&!x.far),'strict candidate otherwise stock visible '+k);
   if(cand.length>1)ambiguous++;
   if(p.activeIndex!=null)checkedActiveIndices++;
   matched++;
 }
 return {declared:rows.length,uniqueRowKeys:new Set(rows.map(key)).size,matched,checkedActiveIndices,ambiguous,mismatches:mismatches.slice(0,5),totalMismatches:mismatches.length};
};
assert.equal(strict.length,178);
for(const t of strict){for(let i=0;i<3;i++)assert(Math.abs(t.center[i]-t.originalCenter[i])+t.half[i]<=t.originalHalf[i]+1e-7);}
const details=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,cmp(v,k)]));
const out={sourcePin:commit,originalCount:original.length,activeCount:active.length,selectedRows:[...selected.values()].reduce((n,a)=>n+a.length,0),uniqueRequestedRowKeys:requested.size,cutCount:cuts.length,towerStrictSourceSegments:strict.length,towerConditionalHeld:tower.length-strict.length,details};
writeFileSync(process.argv[5],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
