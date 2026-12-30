import {cells,mod,showsFar,nativeInfo,currentHashes} from './native.mjs';
import {OpaqueDeckPilot} from './opaque-deck-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),pilot=new OpaqueDeckPilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts'),THREE=await import('three/webgpu');
assert.equal(pilot.accepted,41);assert.equal(pilot.held.length,0);
const bytes=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)),eq=(a,b)=>{assert.deepEqual(a.at,b.at);for(const k of ['pos','nrm','paint','idx'])assert(bytes(a[k],b[k]),k);};
const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),absent=b=>!showsFar(b),by=new Map();
for(const s of data.cells){const a=by.get(s.cell)??[];a.push(s);by.set(s.cell,a)}
let bytesStock=0,bytesPilot=0,trisStock=0,trisPilot=0,unmodified=0,tests=[];
for(const id of cells.ids){
 const c=cells.most(id,absent),d=pilot.most(id,absent);bytesStock+=c.vertices*20+c.indices*4;bytesPilot+=d.vertices*20+d.indices*4;trisStock+=c.indices/3;trisPilot+=d.indices/3;
 if(!by.has(id)){assert.deepEqual(c,d);unmodified++;continue}
 const chosen=new Map();for(const s of by.get(id)){const x=cells.solid(id).boxes.find(b=>b.piece===s.pieceIndex&&b.nth===s.nth);assert(x);chosen.set(x,s);}
 const near=cells.make(id).mesh,former=cells.make(id,absent).mesh,after=pilot.make(id,absent);assert(after.idx.length>former.idx.length);assert(after.pos.length/3<=d.vertices&&after.idx.length<=d.indices);
 const m=new THREE.MeshStandardNodeMaterial(),w=new Whole(m,new Map([[id,d]]),'actual candidate source native capacity');
 w.add(id,toGeometry(after),after.at);assert(w.has(id));w.dispose();
 const undersized=new Whole(m,new Map([[id,c]]),'stock size negative');
 let reject=false;try{undersized.add(id,toGeometry(after),after.at)}catch(e){assert(String(e).includes('outgrown its room'));reject=true}finally{undersized.dispose()}assert(reject);m.dispose();
 let checkedReplacements=0,checkedUnrelated=0,checkedLand=0,checkMasks=0;
 for(let seed=0;seed<8;seed++){
  const a=b=>absent(b)||(seed!==0&&Math.abs((b.nth??0)*37+seed)%11<seed);const kept=cells.solid(id).boxes.filter(b=>!a(b)),s0=cells.make(id,a).mesh,s1=pilot.make(id,a);let ov=0,oi=0,nv=0,ni=0;
  function verify(v,i){assert(bytes(s0.pos.subarray(ov*3,(ov+v)*3),s1.pos.subarray(nv*3,(nv+v)*3)));assert(bytes(s0.nrm.subarray(ov*4,(ov+v)*4),s1.nrm.subarray(nv*4,(nv+v)*4)));assert(bytes(s0.paint.subarray(ov*3,(ov+v)*3),s1.paint.subarray(nv*3,(nv+v)*3)));for(let j=0;j<i;j++)assert.equal(s0.idx[oi+j]-ov,s1.idx[ni+j]-nv);}
  for(const b of kept){const s=chosen.get(b);if(s){const r=s.replacement,n=r.vertices,I=r.indices;assert(bytes(s1.pos.subarray(nv*3,(nv+n)*3),decode(r.pos,Float32Array)));assert(bytes(s1.nrm.subarray(nv*4,(nv+n)*4),decode(r.nrm,Int8Array)));assert(bytes(s1.paint.subarray(nv*3,(nv+n)*3),decode(r.paint,Uint8Array)));const ix=decode(r.idx,Uint32Array);for(let j=0;j<I;j++)assert.equal(ix[j],s1.idx[ni+j]-nv);
    assert(bytes(s1.pos.subarray((nv+n-4)*3,(nv+n)*3),s0.pos.subarray((ov+8)*3,(ov+12)*3)));assert(bytes(s1.nrm.subarray((nv+n-4)*4,(nv+n)*4),s0.nrm.subarray((ov+8)*4,(ov+12)*4)));assert(bytes(s1.paint.subarray((nv+n-4)*3,(nv+n)*3),s0.paint.subarray((ov+8)*3,(ov+12)*3)));for(let j=0;j<6;j++)assert.equal(s1.idx[ni+I-6+j]-(nv+n-4),s0.idx[oi+12+j]-(ov+8));
    nv+=n;ni+=I;checkedReplacements++;
  }else{verify(24,36);nv+=24;ni+=36;checkedUnrelated++}ov+=24;oi+=36;}
  let v=s0.pos.length/3-ov,i=s0.idx.length-oi;verify(v,i);checkedLand+=v;assert.equal(s1.pos.length/3,nv+v);assert.equal(s1.idx.length,ni+i);checkMasks++;
 }
 const allSelectedMasked=b=>absent(b)||chosen.has(b);eq(pilot.make(id,allSelectedMasked),cells.make(id,allSelectedMasked).mesh);eq(near,cells.make(id).mesh);
 tests.push({id,acceptedOwners:chosen.size,stockVertices:former.pos.length/3,artVertices:after.pos.length/3,stockTriangles:former.idx.length/3,artTriangles:after.idx.length/3,stockCapacityRejected:reject,maskChecks:checkMasks+1,replacementByteMatches:checkedReplacements,unrelatedSourceBoxMatches:checkedUnrelated,landVerticesByteExact:checkedLand,nearStockExact:true,sourceUpperFaceExact:true});
}
const stale=structuredClone(data);stale.cells[0].stock.pos[0]+=.01;const bad=new OpaqueDeckPilot(cells,stale);assert.equal(bad.accepted,40);assert(bad.held.some(h=>h.reason==='native-cell-local-bytes'));
const result={nativeInfo,sourceHashes:currentHashes(),accepted:pilot.accepted,held:pilot.held,tests,stockReservedBytes:bytesStock,pilotReservedBytes:bytesPilot,extraBytes:bytesPilot-bytesStock,extraPercent:100*(bytesPilot-bytesStock)/bytesStock,stockReservedTriangles:trisStock,pilotReservedTriangles:trisPilot,unmodifiedCapacityCells:unmodified,staleSourceHeld:true,scope:'Actual current Native Cells.make and Whole.add CPU packing proof, owner-free opaque tile surfaces only. No current GPU or gameplay integration.'};
writeFileSync(join(out,'deck-native-validation.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,sourceHashes:undefined},null,2));
