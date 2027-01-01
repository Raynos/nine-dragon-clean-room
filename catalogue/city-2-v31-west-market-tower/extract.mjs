import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,commit,dependencies} from './hooks.mjs';
const mod = p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {CityFronts,keyOf,nameOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {cellOf}=await mod('src/core/space.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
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
const cells=new Cells(built,new Map());
const housing=new Map(), rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const tilt=!!(b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6));
 const rad=Math.hypot(b.hx,b.hy,b.hz); if(b.x+rad<-265||b.x-rad>-185||b.y+rad<220||b.y-rad>318||b.z+rad<76||b.z-rad>155)continue;
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const row={tilt,row:b.nth??null,piece:p?.id??null,group:p?.g??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),inside:b.inside??false};
 rows.push({...row,pieceIndex:b.piece??null});
 // Actual source Drowned Market arc lower housing; broad extant arc, no placeholder labels.
 if(tilt||!p||p.g!=='2642'&&p.g!==2642||!b.paint?.pitch||b.paint.as<64||b.paint.as>80||b.inside||b.hull||!showsFar(b))continue;
 if(String(p.id)!=='21879')continue;
 const k=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 if(!housing.has(k)){
  const f=frontArchive.in(cellOf(...p.c)).filter(n=>keyOf(n)===k);
  if(!f.length)continue;
  housing.set(k,{piece:p.id,group:p.g,center:p.c,originalHalf:p.h,turn:p.r,fronts:f.map(f=>({...f,cutBays:ps.bays(f),bands:ps.bands(f)})),sills:[],rows:[],activePieceIndex:b.piece});
 }
 housing.get(k).rows.push({...row,pieceIndex:b.piece??null});
}
const targets=[...housing.values()];
for(const h of targets)for(const f of h.fronts)for(const b of f.bays){
 // Every possible source approach and cut validated externally against actual geometry;
 // ps.projects requires actual parts; retain original f/b records.
}
const deps=Object.fromEntries([...dependencies].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[5],gzipSync(JSON.stringify({source:commit,releaseSHA256,archiveSHA256:createHash('sha256').update(frontBytes).digest('hex'),cuts:cuts.length,approaches:sills.sills.length,rows,targets,palette:city.palette,scans:SCANS.map(({id,mean})=>({id,mean})),dependencies:deps})));
console.log('target blocks',targets.length,'rows',rows.length,'fragments',targets.reduce((n,x)=>n+x.rows.length,0),'fronts',targets.reduce((n,x)=>n+x.fronts.length,0),'bays',targets.reduce((n,x)=>n+x.fronts.reduce((m,y)=>m+y.bays.length,0),0));
