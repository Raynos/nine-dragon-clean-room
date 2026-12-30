import {cells,city,nativeInfo,currentHashes,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [fitsFile,out]=process.argv.slice(4);const fits=JSON.parse(gunzipSync(readFileSync(fitsFile)));
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const chosen=fits.filter(x=>[16,18,19,38].includes(x.paint.as));assert.equal(chosen.length,38);
const guard=JSON.parse(readFileSync(join(fitsFile,'../provenance-validation.json')));assert.equal(guard.sourceStableOwnerCount,38);assert.equal(guard.wholeOwnerSourceFrontIntersectionCount,0);assert.equal(guard.closedApertureIntersectionCount,0);
const outRows=[];
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts'); const {gitRead}=await import('./native.mjs');
for(const fit of chosen){
 const counts=[...cells.ids].flatMap(c=>cells.solid(c).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===fit.piece));assert.equal(counts.length,1,'whole owner only');
 const rows=cells.solid(fit.cell).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===fit.piece&&eq([b.x,b.y,b.z],fit.center)&&eq([b.hx,b.hy,b.hz],fit.half)&&b.paint?.as===fit.paint.as&&b.paint?.tint===fit.paint.tint&&sha(joinMesh([b],undefined,[0,0,0]))===fit.nativeHash);
 assert.equal(rows.length,1,fit.piece);const b=rows[0],p=city.city.pieces[b.piece];assert.equal(p.g,fit.group);assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 const mesh=cells.make(fit.cell,x=>x!==b).mesh;const pos=mesh.pos.slice(0,72),nrm=mesh.nrm.slice(0,96),paint=mesh.paint.slice(0,72),idx=mesh.idx.slice(0,36);
 const ref=joinMesh([b],undefined,mesh.at);assert.deepEqual(pos,ref.pos);assert.deepEqual(nrm,ref.nrm);assert.deepEqual(paint,ref.paint);assert.deepEqual(idx,ref.idx);
 const phase=fit.paint.as===16?'concrete-saturated-standing':'opaque-worldspace-far';assert(phase!=='concrete-saturated-standing'||b.hy*2>=0.8-1e-6);
 const stockTone=[...nrm].filter((_,i)=>i%4===3).map(x=>x&127),pBytes=[...paint];assert(stockTone.every(x=>x===fit.paint.as));assert([...Array(24)].every((_,i)=>pBytes[i*3]===fit.paint.tint&&pBytes[i*3+2]===pBytes[2]&&pBytes[i*3+1]<=1));
 outRows.push({fit,sourceGroup:p.g,sourceShape:p.shape,sourceKind:p.kind,phase,cell:fit.cell,piece:fit.piece,nth:b.nth,pieceIndex:b.piece,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint,at:mesh.at,stock:{pos:[...pos],nrm:[...nrm],paint:[...paint],idx:[...idx]},nativeHash:sha(joinMesh([b],undefined,[0,0,0]))});
}
const ownerSet=new Map(outRows.map(r=>[nameOf({x:r.center[0],y:r.center[1],z:r.center[2]}),r.piece]));assert.equal(ownerSet.size,38);
const front=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts')));let workerFronts=0,hits=[];for(const c of front.cells)for(const f of front.in(c)){workerFronts++;if(ownerSet.has(keyOf(f)))hits.push({piece:ownerSet.get(keyOf(f)),front:f.id})}
assert.equal(hits.length,0);writeFileSync(join(out,'current-worker-front-proof.json'),JSON.stringify({nativeInfo,workerFronts,selectedOwnerCount:ownerSet.size,matchingWorkerFronts:hits},null,2)+'\n');
for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/cells.ts','src/page/draw.ts','src/zone/city/stream.ts']){gitRead(f)}
writeFileSync(join(out,'current-opaque-source.json.gz'),gzipSync(JSON.stringify(outRows),{level:9}));writeFileSync(join(out,'source-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),count:outRows.length,scope:'Current H15 38 independently admitted worker-free H14 structural owners, exact native joinMesh and full Cells.make local corner/paint bytes. Surface16 saturated concrete standing classification, 18/19/38 proven world-space FAR shader branches. No renderer or GPU.'},null,2)+'\n');
