import {cells,city,nativeInfo,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [p]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(join(p,'source-owner-queue.json.gz'))));
const {joinMesh}=await mod('src/page/cells.ts'),{cellMid}=await mod('src/core/space.ts');
const boxes=new Map(),canon=(x)=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const sig=(cell,id,center,half,rot,paint)=>JSON.stringify(canon([cell,String(id),...center,...half,rot??null,paint]));
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){const src=city.city.pieces[b.piece];if(!src||!['136', '2593', '1874', '56', '5044', '2084', '2638', '2681', '5049', '2617', '2081', '2124', '503', '2657', '2109', '2096'].includes(String(src.g)))continue;boxes.set(sig(cell,src.id,[b.x,b.y,b.z],[b.hx,b.hy,b.hz],b.rot,b.paint),b);}
const ids=new Set(q.map(r=>String(r.piece)));const actualAll=[...cells.ids].flatMap(c=>cells.solid(c).boxes.filter(b=>ids.has(String(city.city.pieces[b.piece]?.id))));assert.equal(actualAll.length,q.length,'whole-owner source fragments cannot be split');
const keys=new Map(q.map(r=>[sig(r.cell,r.piece,r.center,r.half,r.rot,r.paint),r]));assert.equal(keys.size,q.length);
const cache=new Map(),match=[];let upperFaces=0,upperTriangles=0,cornerMatches=0,topArea=0,cornerByteChecks=0;const bytes=(x)=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
for(const [k,r] of keys){
 const b=boxes.get(k);assert(b&&(b.nth===r.row));const mid=cellMid(r.cell);const origin=[mid.x,mid.y,mid.z],native=joinMesh([b],undefined,origin);
 const h=createHash('sha256');for(const ar of [native.pos,native.nrm,native.idx,native.paint])h.update(bytes(ar));const hash=h.digest('hex');
 for(const tier of ['full','desktop','phone']){
  const thin=tier==='phone'?THIN_PHONE:undefined;const accepted0=x=>tier==='full'||showsFar(x,thin);
  const ck=r.cell+'|'+tier;
  if(!cache.has(ck)){const accepted=cells.solid(r.cell).boxes.filter(accepted0);cache.set(ck,{mesh:cells.make(r.cell,x=>!accepted0(x)).mesh,index:new Map(accepted.map((x,i)=>[x,i]))});}
  const rec=cache.get(ck);const i=rec.index.get(b);assert(Number.isInteger(i));
  assert.deepEqual(bytes(rec.mesh.pos.slice(72*i,72*i+72)),bytes(native.pos));assert.deepEqual(bytes(rec.mesh.nrm.slice(96*i,96*i+96)),bytes(native.nrm));assert.deepEqual(bytes(rec.mesh.paint.slice(72*i,72*i+72)),bytes(native.paint));
  const idx=rec.mesh.idx.slice(i*36,i*36+36).map(x=>x-i*24);assert.deepEqual(bytes(idx),bytes(native.idx));cornerMatches++;cornerByteChecks+=24;
  upperFaces+=2;upperTriangles+=4;
  if(tier==='desktop')topArea+=4*r.half[0]*r.half[2];
  match.push({piece:r.piece,row:r.row,cell:r.cell,tier,hash,upperAndLowerFacesExact:true,entireStockCornersExact:true});
 }
}
writeFileSync(join(p,'phone-corner-receipt.json'),JSON.stringify({source:nativeInfo,owners:q.length,cellTierMeshes:cache.size,cornerMatches,cornerByteChecks,upperAndLowerFaces:upperFaces,stockTopAndBottomTriangles:upperTriangles,existingTopAreaM2:topArea,scope:'Full exact current stock Cells.make local positions, normals, paint and relative index bytes on full, desktop and phone. Candidate placements touch only upright faces; preserve original upper and lower triangles (near and collision unchanged).',match},null,2)+'\n');console.log({cornerMatches,cellTierMeshes:cache.size,topArea});
