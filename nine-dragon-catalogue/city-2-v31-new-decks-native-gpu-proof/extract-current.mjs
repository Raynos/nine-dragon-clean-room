import {cells,city,nativeInfo,currentHashes,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [fitsFile,out]=process.argv.slice(4);const fits=JSON.parse(gunzipSync(readFileSync(fitsFile)));
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const chosen=fits.filter(x=>String(x.group)==='894'&&x.paint.as===18);const outRows=[];
for(const fit of chosen){
 const rows=cells.solid(fit.cell).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===fit.piece&&eq([b.x,b.y,b.z],fit.center)&&eq([b.hx,b.hy,b.hz],fit.half)&&b.paint?.as===fit.paint.as&&b.paint?.tint===fit.paint.tint&&sha(joinMesh([b],undefined,[0,0,0]))===fit.nativeHash);
 assert.equal(rows.length,1,fit.piece);const b=rows[0];assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 const mesh=cells.make(fit.cell,x=>x!==b).mesh;const pos=mesh.pos.slice(0,72),nrm=mesh.nrm.slice(0,96),paint=mesh.paint.slice(0,72),idx=mesh.idx.slice(0,36);
 const ref=joinMesh([b],undefined,mesh.at);assert.deepEqual(pos,ref.pos);assert.deepEqual(nrm,ref.nrm);assert.deepEqual(paint,ref.paint);assert.deepEqual(idx,ref.idx);
 outRows.push({fit,cell:fit.cell,piece:fit.piece,nth:b.nth,pieceIndex:b.piece,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint,at:mesh.at,stock:{pos:[...pos],nrm:[...nrm],paint:[...paint],idx:[...idx]},nativeHash:sha(joinMesh([b],undefined,[0,0,0]))});
}
writeFileSync(join(out,'current-metal-source.json.gz'),gzipSync(JSON.stringify(outRows),{level:9}));writeFileSync(join(out,'source-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),count:outRows.length,scope:'Current group894 opaque tile-platform fragments, exact native joinMesh and full Cells.make local corner/paint bytes. No renderer or GPU.'},null,2)+'\n');
