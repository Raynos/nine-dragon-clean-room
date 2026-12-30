import {cells,city,nativeInfo,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {gunzipSync,gzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const [oldPath,outPath,receiptPath]=process.argv.slice(4);
const q=JSON.parse(gunzipSync(readFileSync(oldPath)));const canonical=(x)=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;const key=(cell,id,c,h,rot,paint,was)=>JSON.stringify(canonical([cell,String(id),...c,...h,rot??null,paint??null,was??null]));
const old=new Map(q.map(r=>[key(r.cell,r.piece,r.center,r.half,r.rot,r.paint,r.was),r]));assert.equal(old.size,q.length);
const {joinMesh}=await mod('src/page/cells.ts');const joined=[];const held=[];let rowMoves=0,indexMoves=0;
for(const cell of cells.ids) for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece];if(!p)continue;const k=key(cell,p.id,[b.x,b.y,b.z],[b.hx,b.hy,b.hz],b.rot,b.paint,b.was);const r=old.get(k);if(!r)continue;
 const m=joinMesh([b],undefined,[0,0,0]);const h=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])h.update(Buffer.from(t.buffer));const hash=h.digest('hex');
 if(hash!==r.nativeMeshHash||String(p.g)!==r.group){held.push({reason:'Native per-row mesh/owner changed',old:r,currentHash:hash});old.delete(k);continue}
 assert.equal(r.far,showsFar(b));assert.equal(r.phone,showsFar(b,THIN_PHONE));
 joined.push({...r,priorRow:r.row,priorPieceIndex:r.pieceIndex,row:b.nth,pieceIndex:b.piece,key:[cell,b.nth,String(p.id),b.piece,r.center,r.half,b.rot??null,b.paint??null,b.was??null],currentMain:nativeInfo.source});
 rowMoves+=Number(r.row!==b.nth);indexMoves+=Number(r.pieceIndex!==b.piece);old.delete(k);
}
for(const r of old.values())held.push({reason:'Prior stable identity no longer exists exactly',old:r});
writeFileSync(outPath,gzipSync(JSON.stringify(joined),{level:9}));writeFileSync(receiptPath,JSON.stringify({nativeInfo,priorQueueRows:q.length,exactCurrentMatches:joined.length,rowMoves,indexMoves,held},null,2)+'\n');
console.log({prior:q.length,joined:joined.length,rowMoves,indexMoves,held:held.length});
