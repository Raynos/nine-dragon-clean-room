import {cells,city,nativeInfo,currentHashes,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [fitsFile,out,ledgerPath,heldPlanPath]=process.argv.slice(4);const fits=JSON.parse(gunzipSync(readFileSync(fitsFile)));
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const allowed=JSON.parse(readFileSync(join(fitsFile,'../native-packing-admission.json')));
const allowedKeys=new Set(allowed.admission.map(r=>[r.cell,r.piece,r.nativeHash].join('|')));
const chosen=fits.filter(x=>allowedKeys.has([x.cell,x.piece,x.nativeHash].join('|')));
assert.equal(chosen.length,48);assert.equal(allowedKeys.size,48);
assert(chosen.every(x=>[16,18,19].includes(x.paint.as)&&(x.paint.as!==16||x.half[1]*2>=1.2-1e-6)));
const current=JSON.parse(gunzipSync(readFileSync(ledgerPath))).rows;
const rootBy=new Map(current.map(r=>[[r.cell,r.piece,r.nativeMeshHash].join('|'),r]));
const held=fits.filter(x=>!chosen.includes(x));assert.equal(held.length,0);
const plan=JSON.parse(gunzipSync(readFileSync(heldPlanPath)));const heldRows=plan.visibleMaterialHeld.map(x=>{const y=rootBy.get([x.cell,x.piece,x.nativeHash].join('|'));assert(y);assert.equal(y.paint.as,x.paint.as);assert(!chosen.some(q=>q.piece===x.piece));return {piece:x.piece,group:x.group,cell:x.cell,nth:y.row,pieceIndex:y.pieceIndex,paint:x.paint,half:x.half,nativeHash:x.nativeHash,reason:x.materialHoldReason}});
assert.equal(heldRows.length,6);
writeFileSync(join(out,'held-native-material-owners.json'),JSON.stringify(heldRows,null,2)+'\n');
const guard=JSON.parse(readFileSync(join(fitsFile,'../provenance-validation.json')));assert.equal(guard.rootSourceCommit,nativeInfo.source);assert.equal(guard.selectedStableOwners,48);assert.equal(guard.matchAnyWorkerFront,0);assert.equal(guard.closedWorkerAddresses,0);
const outRows=[];
for(const fit of chosen){
 const counts=[...cells.ids].flatMap(c=>cells.solid(c).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===fit.piece));assert.equal(counts.length,1,'whole owner only');
 const rows=cells.solid(fit.cell).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===fit.piece&&eq([b.x,b.y,b.z],fit.center)&&eq([b.hx,b.hy,b.hz],fit.half)&&b.paint?.as===fit.paint.as&&b.paint?.tint===fit.paint.tint&&sha(joinMesh([b],undefined,[0,0,0]))===fit.nativeHash);
 assert.equal(rows.length,1,fit.piece);const b=rows[0],p=city.city.pieces[b.piece];
 const physical=rootBy.get([fit.cell,fit.piece,fit.nativeHash].join('|'));assert(physical,'exact current ledger physical SHA');
 assert.equal(physical.row,b.nth);assert.equal(physical.pieceIndex,b.piece);assert.deepEqual(physical.center,fit.center);assert.deepEqual(physical.half,fit.half);assert.deepEqual(physical.rot,fit.rot);assert.deepEqual(physical.paint,fit.paint);assert.equal(p.g,fit.group);assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 const mesh=cells.make(fit.cell,x=>x!==b).mesh;const pos=mesh.pos.slice(0,72),nrm=mesh.nrm.slice(0,96),paint=mesh.paint.slice(0,72),idx=mesh.idx.slice(0,36);
 const ref=joinMesh([b],undefined,mesh.at);assert.deepEqual(pos,ref.pos);assert.deepEqual(nrm,ref.nrm);assert.deepEqual(paint,ref.paint);assert.deepEqual(idx,ref.idx);
 const phase=fit.paint.as===16?'concrete-saturated-standing':'opaque-worldspace-far';assert(phase!=='concrete-saturated-standing'||b.hy*2>=1.2-1e-6);
 const stockTone=[...nrm].filter((_,i)=>i%4===3).map(x=>x&127),pBytes=[...paint];assert(stockTone.every(x=>x===fit.paint.as));assert([...Array(24)].every((_,i)=>pBytes[i*3]===fit.paint.tint&&pBytes[i*3+2]===pBytes[2]&&pBytes[i*3+1]<=1));
 outRows.push({fit,sourceGroup:p.g,sourceShape:p.shape,sourceKind:p.kind,phase,cell:fit.cell,piece:fit.piece,nth:b.nth,pieceIndex:b.piece,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint,at:mesh.at,stock:{pos:[...pos],nrm:[...nrm],paint:[...paint],idx:[...idx]},nativeHash:sha(joinMesh([b],undefined,[0,0,0]))});
}
for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/cells.ts','src/page/draw.ts','src/zone/city/stream.ts']){const {gitRead}=await import('./native.mjs');gitRead(f)}
writeFileSync(join(out,'current-opaque-source.json.gz'),gzipSync(JSON.stringify(outRows),{level:9}));writeFileSync(join(out,'source-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),count:outRows.length,held:heldRows.length,currentPhysicalLedgerSHA256:createHash('sha256').update(readFileSync(ledgerPath)).digest('hex'),scope:'Current H22 48 explicitly admitted worker-free opaque structural owners, exact native joinMesh and full Cells.make local corner/paint bytes. Surface16 saturated concrete standing classification, 18/19 proven world-space FAR shader branches. No renderer or GPU.'},null,2)+'\n');
