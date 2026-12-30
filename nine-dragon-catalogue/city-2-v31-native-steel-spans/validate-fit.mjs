import assert from 'node:assert/strict';import {join} from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,city,currentHashes} from './native.mjs';
const {joinMesh}=await mod('src/page/cells.ts');const P=process.argv[4];
const rows=JSON.parse(gunzipSync(readFileSync(join(P,'placements.json.gz'))));
const key=(r,b,id)=>{const p=city.city.pieces[b.piece];return p?.g===r.group&&p?.id===r.piece&&b.piece===r.pieceIndex&&b.nth===r.row&&id===r.cell&&JSON.stringify([b.x,b.y,b.z])===JSON.stringify(r.center)&&JSON.stringify([b.hx,b.hy,b.hz])===JSON.stringify(r.half)&&JSON.stringify(b.rot??{x:0,y:0,z:0,w:1})===JSON.stringify(r.rot)&&JSON.stringify(b.paint)===JSON.stringify(r.paint)&&!b.was&&!b.hull&&!b.inside&&showsFar(b)&&showsFar(b,THIN_PHONE)}
const allOwnerIds=new Set(rows.map(r=>r.piece));let nativeFragmentCensus=0;
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){const id=city.city.pieces[b.piece]?.id;if(!allOwnerIds.has(id))continue;nativeFragmentCensus++;assert.equal(rows.filter(r=>key(r,b,cell)).length,1,'Every source fragment must appear once for whole-piece gating');}
assert.equal(nativeFragmentCensus,rows.length);
let reject=0;
for(const r of rows){
 const stock=cells.solid(r.cell).boxes.filter(b=>key(r,b,r.cell));assert.equal(stock.length,1);
 const m=joinMesh(stock,undefined,[0,0,0]),hash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex');assert.equal(hash,r.nativeHash);
 const p=city.city.pieces[r.pieceIndex];assert.equal(p.mat,r.group==='10'?'steel':'lattice');if(r.group!=='10')assert.equal(p.kind,'truss');assert.equal(p.shape,'box');
 for(const w of [{...r,piece:'missing'},{...r,group:'wrong'},{...r,pieceIndex:r.pieceIndex+1},{...r,row:r.row+1},{...r,cell:'255,255,255'},{...r,center:r.center.map((v,i)=>v+(i===0?.01:0))},{...r,half:r.half.map((v,i)=>v+(i===1?.02:0))},{...r,paint:{...r.paint,tint:(r.paint.tint+1)%255}}]){assert.equal(key(w,stock[0],r.cell),false);reject++}
}
writeFileSync(join(P,'native-fit-validation.json'),JSON.stringify({source:nativeInfo,dependencyHashes:currentHashes(),exactMatches:rows.length,nativeFragmentCensus,wholeStableOwners:allOwnerIds.size,wrongIdentityRejected:reject,nearAndPhysicsUnchanged:true,sourceMaterial:'lattice/opaque steel',scope:'Fresh native source loader re-extract after stock undress, cuts, bodies, roofs, packed land; exact stable ID, active piece index, group/cell/row, OBB, paint and stock mesh bytes.'},null,2)+'\n');console.log({exactMatches:rows.length,nativeFragmentCensus,wholeStableOwners:allOwnerIds.size,wrongIdentityRejected:reject})
