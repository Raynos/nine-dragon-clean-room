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
const groups=new Set(['1963','627','4931','445','4972','2700']), selected=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
  const p=Number.isInteger(b.piece)?active[b.piece]:undefined;
  const drawnNewTower=!p&&!b.of&&!!b.near&&Math.hypot(b.x-120,b.z-140)>40&&Math.hypot(b.x-120,b.z-140)<48&&b.nth!=null;
  if(!drawnNewTower&&(!p||!groups.has(String(p.g))))continue;
  const pid=p?String(p.id):'none';const key=[id,b.nth,pid].join('|'),v={row:b.nth,cell:id,piece:pid,pieceIndex:b.piece,group:p?String(p.g):'drawn near-only',center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],far:showsFar(b),phone:showsFar(b,THIN_PHONE),near:!!b.near,paint:b.paint??null,rot:b.rot??{x:0,y:0,z:0,w:1}};
  if(!selected.has(key))selected.set(key,[]);selected.get(key).push(v);
}
const roots=process.argv[4];
const get=(team,f)=>JSON.parse(gunzipSync(readFileSync(join(roots,'nd2-v31-hour3-'+team,'publish',f))));
const cmp=(rows)=>{
 let matched=0,mismatches=[],ambiguous=0;
 for(const p of rows){
  const key=[p.cell,p.row,String(p.piece)].join('|'),same=selected.get(key)??[];
  const cand=same.filter(x=>p.center.every((v,i)=>Math.abs(v-x.center[i])<1e-6)&&p.half.every((v,i)=>Math.abs(v-x.half[i])<1e-6));
  if(!cand.length){mismatches.push({key,declared:{center:p.center,half:p.half},actual:same.slice(0,3)});continue}
  if(cand.length>1)ambiguous++;
  matched++;
 }
 return {declared:rows.length,matched,ambiguous,mismatches:mismatches.slice(0,20),totalMismatches:mismatches.length};
};
const dr=get('drowned','source-native.json.gz');const drowned=cmp(dr.targets.flatMap(x=>x.rows));
const well=cmp(get('well','placements.json.gz'));
const rou=cmp(get('round','placements.json.gz').targetRows);
const ni=get('night-market','proof.json.gz');
const nightRows=Object.entries(ni.faces).map(([id,f])=>({row:f.row,cell:id,piece:'18786',center:['x','y','z'].map(k=>f.fragment[k]),half:['hx','hy','hz'].map(k=>f.fragment[k])}));const night=cmp(nightRows);
const white=get('white-wards','placements.json.gz');
const whiteRows=white.faceOut.flatMap(f=>f.fragments.map(r=>({...r,piece:f.piece})));
const whiteDedupe=[...new Map(whiteRows.map(r=>[[r.cell,r.row,r.piece,...r.center,...r.half].join('|'),r])).values()];
const ww=cmp(whiteDedupe);
const casing=get('white-wards','casing-material-addresses.json.gz').targets;
const casingProof=cmp(casing);
let newTower={pending:true};
if(existsSync(join(roots,'nd2-v31-hour3-new-tower','publish','restoration-mounts.json.gz'))){
 const native=get('new-tower','restoration-mounts.json.gz');
 const targets=[...new Map(native.selected.map(r=>[[r.cell,r.row].join('|'),{...r,piece:'none',center:r.originalCenter,half:r.originalHalf}])).values()];
 newTower=cmp(targets);
 for(const t of native.selected){
  const k=[t.cell,t.row,'none'].join('|');const v=selected.get(k)?.find(r=>r.near&&!r.far&&r.center.every((x,i)=>Math.abs(x-t.originalCenter[i])<1e-6));
  assert(v,'selected restored architecture is not stock near-only '+k);
  for(let i=0;i<3;i++)assert(Math.abs(t.center[i]-t.originalCenter[i])+t.half[i]<=t.originalHalf[i]+1e-7,k+' segment outside');
 }
 newTower.segments=native.selected.length;
 newTower.segmentsInsideOriginalEnvelope=native.selected.length;
}
const out={sourcePin:commit,originalCount:original.length,activeCount:active.length,selectedRows:[...selected.values()].reduce((n,a)=>n+a.length,0),uniqueRowKeys:selected.size,cutCount:cuts.length,drowned,well,round:rou,night,white:ww,casing:casingProof,newTower};
writeFileSync(process.argv[5],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,typeof v==='object'?{declared:v.declared,matched:v.matched,totalMismatches:v.totalMismatches}:v])),null,2));
