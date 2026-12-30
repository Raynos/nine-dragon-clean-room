import {cells,city,nativeInfo,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [input,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(input)));
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const wanted=new Set(data.cells.map(r=>r.piece)),found=new Map(),held=[],accepted=[],updates=[];
for(const id of cells.ids)for(const b of cells.solid(id).boxes){const src=city.city.pieces[b.piece];const piece=String(src?.id);if(!wanted.has(piece))continue;if(!found.has(piece))found.set(piece,[]);found.get(piece).push({id,b,src})}
for(const r of data.cells){
 const candidates=found.get(r.piece)??[];const exact=candidates.filter(({id,b,src})=>id===r.cell&&String(src.g)===r.sourceGroup&&src.shape===r.sourceShape&&src.kind===r.sourceKind&&eq([b.x,b.y,b.z],r.center)&&eq([b.hx,b.hy,b.hz],r.half)&&eq(b.rot??null,r.rot??null)&&b.paint?.as===r.paint.as&&b.paint?.tint===r.paint.tint&&sha(joinMesh([b],undefined,[0,0,0]))===r.nativeHash&&showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 if(candidates.length!==1||exact.length!==1){held.push({piece:r.piece,why:'source stable id/whole/shape/hash hold',candidates:candidates.length,exact:exact.length});continue}
 const {id,b}=exact[0],m=cells.make(id,a=>a!==b).mesh;const same=eq(Array.from(m.pos.slice(0,72)),r.stock.pos)&&eq(Array.from(m.nrm.slice(0,96)),r.stock.nrm)&&eq(Array.from(m.paint.slice(0,72)),r.stock.paint)&&eq(Array.from(m.idx.slice(0,36)),r.stock.idx)&&eq(m.at,r.at);
 if(!same){held.push({piece:r.piece,why:'source local bytes drift'});continue;}
 accepted.push({...r,nth:b.nth,pieceIndex:b.piece});updates.push({piece:r.piece,oldNth:r.nth,newNth:b.nth,oldPieceIndex:r.pieceIndex,newPieceIndex:b.piece,nativeHash:r.nativeHash,localBytesExact:true});
}
writeFileSync(join(out,'current-preview-rejoin-receipt.json'),JSON.stringify({oldPin:data.sourcePin,currentPin:nativeInfo.source,accepted:accepted.length,held,updates},null,2)+'\n');console.log('accepted',accepted.length,'held',held);
writeFileSync(join(out,'current-preview-rejoined.json.gz'),gzipSync(JSON.stringify({...data,sourcePin:nativeInfo.source,cells:accepted}),{level:9}));
assert(accepted.some(x=>x.piece==='23994')&&accepted.some(x=>x.piece==='23995'));
