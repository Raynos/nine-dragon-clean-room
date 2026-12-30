import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {cellOf}=await mod('src/core/space.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf,KINDS,thing}=await mod('src/zone/city/roofs.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const read=p=>JSON.parse(execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8',maxBuffer:32*1024*1024}));
const compressed=readFileSync(process.argv[3]);
const releaseSHA256=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const fileBytes=gunzipSync(compressed);
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const raw=read('src/zone/city/roofs/878defec.json'), roofs=standing(raw,EVERY), index=new Map(raw.map((row,i)=>[row,i]));
console.log('active roofs current',roofs.length);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=execFileSync('git',['-C',root,'show','HEAD:src/zone/city/land/878defec.land'],{maxBuffer:16*1024*1024});
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const rows=[],land=[];
for(const id of cells.ids){const t=cells.solid(id).tris;if(!t)continue;for(let i=0;i<t.idx.length;i+=3){const tri=[t.idx[i],t.idx[i+1],t.idx[i+2]].map(k=>Array.from(t.verts.slice(3*k,3*k+3)));if(tri.every(v=>v[0]<-100)||tri.every(v=>v[0]>-25)||tri.every(v=>v[1]<50)||tri.every(v=>v[1]>151)||tri.every(v=>v[2]<-145)||tri.every(v=>v[2]>-40))continue;land.push(tri);}}
console.log('land tris',land.length);
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 if(b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6))continue;
 if(b.x+b.hx < -96 || b.x-b.hx> -35 || b.y+b.hy<55 || b.y-b.hy>145 || b.z+b.hz< -140 || b.z-b.hz>-44) continue;
 rows.push({row:b.nth??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),inside:b.inside??false});
}
writeFileSync(process.argv[4],JSON.stringify({rows,land,palette:city.palette}));
console.log('rows',rows.length);
// build is run separately
/* Native build separated for iterative model development. */

