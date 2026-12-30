import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [targetPath,out]=process.argv.slice(4),targets=new Set(JSON.parse(readFileSync(targetPath)));
const {joinMesh}=await mod('src/page/cells.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const rows=[],pieces=[];let seen=0;
for(const p of city.city.pieces)if(targets.has(String(p.id)))pieces.push({piece:p.id,group:p.g,center:p.c,size:p.size,yaw:p.yaw,kind:p.kind,shape:p.shape});
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;if(!p||!targets.has(String(p.id)))continue;seen++;
 const m=joinMesh([b],undefined,[0,0,0]);const nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 rows.push({cell,row:b.nth??null,piece:p.id,pieceIndex:b.piece,group:p.g,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,near:!!b.near,inside:!!b.inside,hull:!!b.hull,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),staticSkyline:coveredBy(b.was??b,skylineCard.covers),nativeMeshHash});
}
writeFileSync(join(out,'current-native-ledger.json.gz'),gzipSync(JSON.stringify({rows,pieces}),{level:7}));
writeFileSync(join(out,'current-native-receipt.json'),JSON.stringify({nativeInfo,targetStableIds:targets.size,currentPieces:pieces.length,currentNativeRows:rows.length,sourceHashes:currentHashes()},null,2)+'\n');
console.log(nativeInfo,targets.size,pieces.length,rows.length)
