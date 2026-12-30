import assert from 'node:assert/strict';
import {root,tracked,pin,blob} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {CityFronts,nameOf,keyOf,ownOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {cellOf}=await mod('src/core/space.ts');
const {inCity}=await mod('src/fronts/form.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {TOWER,RINGS,runs}=await mod('src/districts/tower-rail.ts');
const compressed=readFileSync(process.argv[3]);const releaseHash=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseHash,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const raw=gunzipSync(compressed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString());
undress(city);city.raised=JSON.parse(blob('src/zone/city/land/878defec.raised.json'));const built=builtCity(city,JSON.parse(blob('pages/city/places.json')));
hollows(built.geo.solids);const cuts=JSON.parse(blob('src/zone/city/cuts/878defec.json')).map(roomOfRow);cutRooms(built.geo.solids,cuts);
const roofs=standing(JSON.parse(blob('src/zone/city/roofs/878defec.json')),EVERY);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const land0=blob('src/zone/city/land/878defec.land'),ld=land0[0]===31?gunzipSync(land0):land0;
const cells=new Cells(built,unpackLand(ld.buffer.slice(ld.byteOffset,ld.byteOffset+ld.byteLength)));
const rows=[],land=[];
for(const id of cells.ids){const t=cells.solid(id).tris;if(!t)continue;for(let i=0;i<t.idx.length;i+=3){const tri=[t.idx[i],t.idx[i+1],t.idx[i+2]].map(k=>Array.from(t.verts.slice(3*k,3*k+3)));if(tri.every(v=>v[0]<-215)||tri.every(v=>v[0]>-55)||tri.every(v=>v[1]<36)||tri.every(v=>v[1]>230)||tri.every(v=>v[2]<50)||tri.every(v=>v[2]>195))continue;land.push(tri);}}
const pById=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:undefined;
 if(p?.g==='4972')pById.set(p.id,p);
 if(p?.g!=='4972'&&(b.x+b.hx < -205 || b.x-b.hx> -62 || b.y+b.hy<40 || b.y-b.hy>225 || b.z+b.hz<55 || b.z-b.hz>190))continue;
 rows.push({row:b.nth??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,piece:p?.id??null,group:p?.g??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),inside:b.inside??false,near:b.near??false,material:p?.m??null});
}
const sourcePieces=[...pById.values()];const f0=blob('src/zone/city/fronts/878defec.fronts'),fronts=new CityFronts(f0[0]===31?gunzipSync(f0):f0);
const psData=JSON.parse(readFileSync(process.argv[5],'utf8')); const ps=new Passages(cuts,psData.sills);
const frontsById=[];
for(const p of sourcePieces){if(!p.c||!p.size)continue;
 const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 const a=fronts.in(cellOf(...p.c)).filter(f=>keyOf(f)===key);
 for(const f of a){const bays=ps.bays(f);frontsById.push({piece:p.id,front:{...f,bays}});}
}
writeFileSync(process.argv[4],gzipSync(JSON.stringify({pin,releaseHash,rows,land,sourcePieces,frontsById,palette:city.palette,tower:TOWER,rings:RINGS,cuts:cuts.length,sills:psData.sills.length,ringRuns:Object.values(RINGS).map(r=>({y:r.y,runs:runs(r)}))}),{level:6}));
writeFileSync(join(process.argv[4],'..','source-receipt.json'),JSON.stringify({pin,releaseHash,sourceHashes:tracked,rows:rows.length,land:land.length,sourcePieces:sourcePieces.length,groupRows:rows.filter(r=>r.group==='4972').length,groupFar:rows.filter(r=>r.group==='4972'&&r.far).length,fronts:frontsById.length,cutRooms:cuts.length,approachSills:psData.sills.length},null,2)+'\n');
console.log('rows',rows.length,'group',rows.filter(r=>r.group==='4972').length,'groupFar',rows.filter(r=>r.group==='4972'&&r.far).length,'sourcePieces',sourcePieces.length,'fronts',frontsById.length,'land',land.length);
