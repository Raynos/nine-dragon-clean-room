import {cells,city,nativeInfo,currentHashes,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [oldFile,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(oldFile))),oldPin=data.sourcePin;
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),result=[];
for(const s of data.cells){
 const rows=cells.solid(s.cell).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===s.piece&&eq([b.x,b.y,b.z],s.center)&&eq([b.hx,b.hy,b.hz],s.half)&&eq(b.rot??null,s.rot)&&eq(b.paint,s.paint)&&sha(joinMesh([b],undefined,[0,0,0]))===s.nativeHash);
 assert.equal(rows.length,1,s.piece);const b=rows[0];assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 const m=cells.make(s.cell,x=>x!==b).mesh;
 assert.deepEqual(m.at,s.at);
 assert.deepEqual([...m.pos.slice(0,72)],s.stock.pos);assert.deepEqual([...m.nrm.slice(0,96)],s.stock.nrm);
 assert.deepEqual([...m.paint.slice(0,72)],s.stock.paint);assert.deepEqual([...m.idx.slice(0,36)],s.stock.idx);
 result.push({piece:s.piece,cell:s.cell,priorNth:s.nth,currentNth:b.nth,priorPieceIndex:s.pieceIndex,currentPieceIndex:b.piece,stockNativeMeshHash:s.nativeHash,exactStockLocalArrays:true,stockFarPhone:true});
 s.nth=b.nth;s.pieceIndex=b.piece;
}
data.sourcePin=nativeInfo.source;
const decoded=JSON.stringify(data);writeFileSync(join(out,'v31-far-art-pilot-data.json.gz'),gzipSync(decoded,{level:9}));writeFileSync(join(out,'current-rebase-receipt.json'),JSON.stringify({oldPin,nativeInfo,sourceHashes:currentHashes(),oldSHA256:createHash('sha256').update(gunzipSync(readFileSync(oldFile))).digest('hex'),newDecodedSHA256:createHash('sha256').update(decoded).digest('hex'),rows:result,scope:'Actual source stock byte-exact rejoin; reused H11 models, no new GLBs or game deployment.'},null,2)+'\n');console.log(result);
