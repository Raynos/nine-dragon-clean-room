import assert from 'node:assert/strict';
import {cells,city,nativeInfo,mod,currentHashes,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {createHash} from 'node:crypto';
const P=process.argv[4],read=f=>JSON.parse(gunzipSync(readFileSync(join(P,f))));const all=read('all-owner-queue.json.gz'),held=read('held-owners.json.gz'),targets=read('native-faces.json.gz'),fits=read('placements.json.gz'),q=read('source-owner-queue.json.gz');
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const key=r=>JSON.stringify([r.cell,r.row,r.pieceIndex,...r.center,...r.half,r.rot??null,r.paint??null,r.was??null]);
const want=new Map(all.map(r=>[key(r),r]));assert.equal(want.size,133);
const selection=new Set(q.map(key)),holds=new Set(held.map(key)),{joinMesh}=await mod('src/page/cells.ts');
const out=[], counts={selected:0,held:0},worker=read('worker-guards.json.gz'),workerOwners=new Set(worker.rows.map(r=>r.owner)),heldWorker=new Set();
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece];if(String(p?.g)!=='2571')continue;
 const k=sig(cell,b),r=want.get(k);assert(r, 'new/unmapped current row');assert.equal(p.id,r.piece);assert(!b.was&&!b.hull&&!b.near&&!b.inside&&!b.since&&showsFar(b)&&showsFar(b,THIN_PHONE));assert(selection.has(k)!==holds.has(k));
 const fs=targets.targets.filter(f=>f.piece===r.piece&&f.row===r.row&&f.cell===r.cell);if(selection.has(k)){assert(!workerOwners.has(p.id));assert([16,19,27].includes(b.paint.as));assert(fs.length&&fs.every(f=>[0,1,4,5].includes(f.face)));counts.selected++;}else{assert(fs.length===0);assert([18,25,80].includes(b.paint.as));counts.held++;if(workerOwners.has(p.id))heldWorker.add(p.id);}
 const m=joinMesh([b],undefined,[0,0,0]),sha=createHash('sha256');for(const t of[m.pos,m.nrm,m.idx,m.paint])sha.update(Buffer.from(t.buffer));out.push({...r,meshHash:sha.digest('hex'),selected:selection.has(k),held:holds.has(k),sourceTopFacePositions:Array.from(m.pos.slice(24,36)),sourceBottomFacePositions:Array.from(m.pos.slice(36,48))});
 want.delete(k)
}
assert.equal(want.size,0);assert.equal(out.length,133);assert.equal(counts.selected,127);assert.equal(counts.held,6);assert.equal(heldWorker.size,workerOwners.size);
// Exact join of placements to selected source piece + source row + cell; no new roofs / glass / worker fronts.
const rows=new Map(out.map(r=>[JSON.stringify([r.cell,r.row,r.piece]),r]));for(const f of fits){const r=rows.get(JSON.stringify([f.source.cell,f.source.row,f.source.piece]));assert(r?.selected);assert([0,1,4,5].includes(f.source.face));assert.equal(r.paint.as,f.source.paint.as);assert.equal(r.meshHash,f.source.meshHash);}
const rec={nativeInfo,exactSourceRows:out.length,selectedRows:counts.selected,fullyHeldRows:counts.held,allWorkerFrontOwnersHeld:[...heldWorker],workerClosedAddresses:worker.receipt.actualClosed,workerRawClippedHoles:worker.receipt.actualHoles,selectedNativeFaces:fits.length,sourceBlobHashes:currentHashes(),scope:'Exact current complete group2571 native source inventory; every held glass/roof/worker owner full source mesh hash unchanged and no target top/bottom face selected. Archive previous rank is only prioritization, no runtime mount.'};
writeFileSync(join(P,'whole-group-native.json.gz'),gzipSync(JSON.stringify(out)));writeFileSync(join(P,'whole-group-receipt.json'),JSON.stringify(rec,null,2)+'\n');console.log({...rec,sourceBlobHashes:Object.keys(rec.sourceBlobHashes).length});
