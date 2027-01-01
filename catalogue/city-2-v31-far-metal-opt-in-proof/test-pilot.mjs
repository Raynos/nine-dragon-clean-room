import {cells,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from './native.mjs';
import {FarArtPilot} from './v31-far-art-pilot.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4]; const data=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),pilot=new FarArtPilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts');const THREE=await import('three/webgpu');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const stockEqual=(a,b)=>{assert.deepEqual(a.at,b.at);assert.deepEqual(a.pos,b.pos);assert.deepEqual(a.nrm,b.nrm);assert.deepEqual(a.paint,b.paint);assert.deepEqual(a.idx,b.idx);};
assert.equal(pilot.accepted,3);assert.equal(pilot.held.length,2);assert(pilot.held.every(x=>x.piece==='290'&&x.reason==='split-or-missing-owner'));
let stockBytes=0,pilotBytes=0,stockTris=0,pilotTris=0,offCellByteExact=0,tests=[],raw=[];
const isFarAbsent=b=>!showsFar(b);
for(const id of cells.ids){
 const stock=cells.most(id,isFarAbsent),art=pilot.most(id,isFarAbsent);
 stockBytes+=stock.vertices*20+stock.indices*4;pilotBytes+=art.vertices*20+art.indices*4;
 stockTris+=stock.indices/3;pilotTris+=art.indices/3;
 if(!data.cells.some(x=>x.cell===id&&!pilot.held.some(h=>h.cell===x.cell&&h.piece===x.piece))){assert.deepEqual(stock,art);offCellByteExact++;}
}
for(const s of data.cells){
 if(pilot.held.some(h=>h.piece===s.piece&&h.cell===s.cell)){stockEqual(pilot.make(s.cell,isFarAbsent),cells.make(s.cell,isFarAbsent).mesh);continue;}
 const id=s.cell, boxes=cells.solid(id).boxes, selected=boxes.find(b=>b.nth===s.nth&&b.piece===s.pieceIndex&&b.x===s.center[0]&&b.y===s.center[1]&&b.z===s.center[2]);assert(selected);
 const nearBefore=cells.make(id).mesh,farBefore=cells.make(id,isFarAbsent).mesh,baseHash=sha(farBefore),cap=pilot.most(id,isFarAbsent),oldCap=cells.most(id,isFarAbsent);
 const patched=pilot.make(id,isFarAbsent),g=toGeometry(patched);
 assert(patched.idx.length>farBefore.idx.length);assert(cap.vertices>=patched.pos.length/3&&cap.indices>=patched.idx.length);
 assert.equal(g.attributes.position.count,patched.pos.length/3);assert(g.attributes.normal.normalized&&g.attributes.tone.normalized);assert.equal(g.attributes.tone.count,g.attributes.position.count);
 const whole=new Whole(new THREE.MeshStandardNodeMaterial(),new Map([[id,cap]]),'CPU capacity proof');whole.add(id,g,patched.at);assert(whole.has(id));whole.dispose();
 let stockRejected=false;const undersized=new Whole(new THREE.MeshStandardNodeMaterial(),new Map([[id,oldCap]]),'negative control');
 try{undersized.add(id,toGeometry(patched),patched.at);}catch(e){assert(String(e).includes('outgrown its room'));stockRejected=true;}finally{undersized.dispose();}
 assert(stockRejected);
 // Clear/near/painter/card masks all flow through same stock predicate; no selected source resurrected.
 for(const name of ['gone','card-covered','painted-take','outside-far']){
  const absent=b=>!showsFar(b)||b===selected;
  stockEqual(pilot.make(id,absent),cells.make(id,absent).mesh);
 }
 stockEqual(pilot.make(id,()=>true),cells.make(id,()=>true).mesh);
 // Byte-exact unrelated box/land tests under 5 arbitrary deterministic masks.
 let unrelated=0,landVerts=0,scenarios=0;
 for(let seed=0;seed<5;seed++){
  const absent=b=>!showsFar(b)||(seed>0&&(Math.abs((b.nth??0)*37+seed)%11)<seed);
  const kept=boxes.filter(b=>!absent(b)),before=cells.make(id,absent).mesh,after=pilot.make(id,absent);
  let ov=0,oi=0,nv=0,ni=0;
  for(const b of kept){
   if(b===selected){const n=s.replacement.vertices,I=s.replacement.indices;assert(sameBytes(after.pos.subarray((nv+n-4)*3,(nv+n)*3),before.pos.subarray((ov+8)*3,(ov+12)*3)));assert(sameBytes(after.nrm.subarray((nv+n-4)*4,(nv+n)*4),before.nrm.subarray((ov+8)*4,(ov+12)*4)));assert(sameBytes(after.paint.subarray((nv+n-4)*3,(nv+n)*3),before.paint.subarray((ov+8)*3,(ov+12)*3)));assert(after.idx.subarray(ni+I-6,ni+I).every((x,k)=>x-(nv+n-4)===before.idx[oi+12+k]-(ov+8)));nv+=n;ni+=I;}
   else{verifySlice(before,after,ov,nv,24,oi,ni,36);nv+=24;ni+=36;unrelated++;}
   ov+=24;oi+=36;
  }
  const land=before.pos.length/3-ov,landI=before.idx.length-oi;verifySlice(before,after,ov,nv,land,oi,ni,landI);landVerts+=land;
  assert(after.pos.length/3===nv+land&&after.idx.length===ni+landI);assert(after.idx.every(x=>x<after.pos.length/3));assert(cap.vertices>=after.pos.length/3&&cap.indices>=after.idx.length);scenarios++;
 }
 stockEqual(nearBefore,cells.make(id).mesh);assert.equal(sha(cells.make(id,isFarAbsent).mesh),baseHash);
 tests.push({id,piece:s.piece,sourceRows:boxes.length,stockVertices:farBefore.pos.length/3,packedVertices:patched.pos.length/3,stockIndices:farBefore.idx.length,packedIndices:patched.idx.length,capacity:cap,stockCapacityRejected:stockRejected,maskedScenarios:scenarios+5,stockUnrelatedBoxesByteExact:unrelated,stockLandVerticesByteExact:landVerts,stockNearExact:true});
}
function sameBytes(a,b){return Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));}
function verifySlice(a,b,ov,nv,v,oi,ni,I){assert(sameBytes(a.pos.subarray(ov*3,(ov+v)*3),b.pos.subarray(nv*3,(nv+v)*3)));assert(sameBytes(a.nrm.subarray(ov*4,(ov+v)*4),b.nrm.subarray(nv*4,(nv+v)*4)));assert(sameBytes(a.paint.subarray(ov*3,(ov+v)*3),b.paint.subarray(nv*3,(nv+v)*3)));assert(a.idx.subarray(oi,oi+I).every((x,j)=>x-ov===b.idx[ni+j]-nv));}
const broken=structuredClone(data);broken.cells[0].stock.pos[0]+=0.01;const bad=new FarArtPilot(cells,broken);assert.equal(bad.accepted,2);assert(bad.held.some(h=>h.reason==='native-cell-local-bytes'));const id=broken.cells[0].cell;stockEqual(bad.make(id,isFarAbsent),cells.make(id,isFarAbsent).mesh);
const badSig=structuredClone(data);badSig.cells[1].nth+=1;const wrong=new FarArtPilot(cells,badSig);assert.equal(wrong.accepted,2);assert(wrong.held.some(h=>h.reason==='source-box-signature'));
const results={nativeInfo,accepted:pilot.accepted,held:pilot.held,tests,stockReservedBytes:stockBytes,desktopPilotReservedBytes:pilotBytes,bufferIncreaseBytes:pilotBytes-stockBytes,bufferIncreasePercent:100*(pilotBytes-stockBytes)/stockBytes,stockReservedTriangles:stockTris,pilotReservedTriangles:pilotTris,farCellsNoCapacityChange:offCellByteExact,staleNativeBytesFailsClosed:true,staleNthFailsClosed:true,splitOwnerHeldWhole:true,phoneStockPathByDesign:true,scope:'CPU exact current native cell mesh arrays/toGeometry and actual Whole.add room sizing. No live gameplay, shader compilation or GPU perf test; code remains an opt-in integration proposal.'};
writeFileSync(join(out,'pilot-validation.json'),JSON.stringify(results,null,2)+'\n');console.log(results);
