import {cells,mod,showsFar,nativeInfo,currentHashes} from './native.mjs';
import {H22OpaquePilot} from './opaque-deck-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),pilot=new H22OpaquePilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts'),THREE=await import('three/webgpu');
assert.equal(pilot.accepted,48);assert.equal(pilot.held.length,0);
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
 const cloned=x=>({pos:x.pos.slice(),nrm:x.nrm.slice(),paint:x.paint.slice(),idx:x.idx.slice(),at:[...x.at]});
 const snap=()=>Object.fromEntries([['index',w.mesh.geometry.index.array],...Object.entries(w.mesh.geometry.attributes).map(([k,v])=>[k,v.array])].map(([k,z])=>[k,Buffer.from(Buffer.from(z.buffer,z.byteOffset,z.byteLength))]));
 const equalSnap=(a,b)=>{for(const k of Object.keys(a))assert(a[k].equals(b[k]),k)};
 // Native Whole.add moves a handed geometry in-place; use independent
 // clones so the source comparisons do not accidentally share mutation.
 const stockGeom=toGeometry(cloned(former));w.add(id,stockGeom,former.at);assert(w.has(id));const first=snap();
 const artGeom=toGeometry(cloned(after));w.add(id,artGeom,after.at);assert(w.has(id));const candidate=snap();
 assert(!candidate.position.equals(first.position));
 const info=w.mesh._geometryInfo[0];assert.equal(info.vertexCount,after.pos.length/3);assert.equal(info.indexCount,after.idx.length);
 for(const k of ['position','normal','tone']){
  const attr=w.mesh.geometry.attributes[k],expected=artGeom.attributes[k].array,begin=info.vertexStart*attr.itemSize;assert(bytes(attr.array.subarray(begin,begin+expected.length),expected),k);
 }
 const got=w.mesh.geometry.index.array.subarray(info.indexStart,info.indexStart+after.idx.length);
 for(let j=0;j<got.length;j++)assert.equal(got[j],after.idx[j]+info.vertexStart);
 w.remove(id);w.add(id,toGeometry(cloned(former)),former.at);assert(w.has(id));equalSnap(first,snap());assert(w.mesh.slots[0].on);
 w.add(id,toGeometry(cloned(after)),after.at);equalSnap(candidate,snap());w.dispose();
 const undersized=new Whole(m,new Map([[id,c]]),'stock size negative');
 let reject=false;try{undersized.add(id,toGeometry(cloned(after)),after.at)}catch(e){assert(String(e).includes('outgrown its room'));reject=true}finally{undersized.dispose()}assert(reject);m.dispose();
 let checkedReplacements=0,checkedUnrelated=0,checkedLand=0,checkMasks=0;
 for(let seed=0;seed<8;seed++){
  const a=b=>absent(b)||(seed!==0&&Math.abs((b.nth??0)*37+seed)%11<seed);const kept=cells.solid(id).boxes.filter(b=>!a(b)),s0=cells.make(id,a).mesh,s1=pilot.make(id,a);let ov=0,oi=0,nv=0,ni=0;
  function verify(v,i){assert(bytes(s0.pos.subarray(ov*3,(ov+v)*3),s1.pos.subarray(nv*3,(nv+v)*3)));assert(bytes(s0.nrm.subarray(ov*4,(ov+v)*4),s1.nrm.subarray(nv*4,(nv+v)*4)));assert(bytes(s0.paint.subarray(ov*3,(ov+v)*3),s1.paint.subarray(nv*3,(nv+v)*3)));for(let j=0;j<i;j++)assert.equal(s0.idx[oi+j]-ov,s1.idx[ni+j]-nv);}
  for(const b of kept){const s=chosen.get(b);if(s){const r=s.replacement,n=r.vertices,I=r.indices;assert(bytes(s1.pos.subarray(nv*3,(nv+n)*3),decode(r.pos,Float32Array)));assert(bytes(s1.nrm.subarray(nv*4,(nv+n)*4),decode(r.nrm,Int8Array)));assert(bytes(s1.paint.subarray(nv*3,(nv+n)*3),decode(r.paint,Uint8Array)));const ix=decode(r.idx,Uint32Array);for(let j=0;j<I;j++)assert.equal(ix[j],s1.idx[ni+j]-nv);
    assert(bytes(s1.pos.subarray((nv+n-4)*3,(nv+n)*3),s0.pos.subarray((ov+8)*3,(ov+12)*3)));assert(bytes(s1.nrm.subarray((nv+n-4)*4,(nv+n)*4),s0.nrm.subarray((ov+8)*4,(ov+12)*4)));assert(bytes(s1.paint.subarray((nv+n-4)*3,(nv+n)*3),s0.paint.subarray((ov+8)*3,(ov+12)*3)));for(let j=0;j<6;j++)assert.equal(s1.idx[ni+I-6+j]-(nv+n-4),s0.idx[oi+12+j]-(ov+8));
    if(s.preserveBottom){assert(bytes(s1.pos.subarray((nv+n-8)*3,(nv+n-4)*3),s0.pos.subarray((ov+12)*3,(ov+16)*3)));assert(bytes(s1.nrm.subarray((nv+n-8)*4,(nv+n-4)*4),s0.nrm.subarray((ov+12)*4,(ov+16)*4)));assert(bytes(s1.paint.subarray((nv+n-8)*3,(nv+n-4)*3),s0.paint.subarray((ov+12)*3,(ov+16)*3)));for(let j=0;j<6;j++)assert.equal(s1.idx[ni+I-12+j]-(nv+n-8),s0.idx[oi+18+j]-(ov+12));}

    nv+=n;ni+=I;checkedReplacements++;
  }else{verify(24,36);nv+=24;ni+=36;checkedUnrelated++}ov+=24;oi+=36;}
  let v=s0.pos.length/3-ov,i=s0.idx.length-oi;verify(v,i);checkedLand+=v;assert.equal(s1.pos.length/3,nv+v);assert.equal(s1.idx.length,ni+i);checkMasks++;
 }
 const allSelectedMasked=b=>absent(b)||chosen.has(b);eq(pilot.make(id,allSelectedMasked),cells.make(id,allSelectedMasked).mesh);eq(near,cells.make(id).mesh);
 tests.push({id,acceptedOwners:chosen.size,stockVertices:former.pos.length/3,artVertices:after.pos.length/3,stockTriangles:former.idx.length/3,artTriangles:after.idx.length/3,stockCapacityRejected:reject,maskChecks:checkMasks+1,replacementByteMatches:checkedReplacements,unrelatedSourceBoxMatches:checkedUnrelated,landVerticesByteExact:checkedLand,nearStockExact:true,sourceUpperFaceExact:true,flatBottomCapExact:true,actualWholeStockCandidateStockReaddBytesExact:true});
}
const held=JSON.parse(readFileSync(join(out,'held-native-material-owners.json')));assert.equal(held.length,6);
const heldChecks=[];
for(const s of held){const b=cells.solid(s.cell).boxes.find(b=>b.piece===s.pieceIndex&&b.nth===s.nth);
 assert(b);assert.equal(b.paint.as,s.paint.as);assert.equal(b.paint.tint,s.paint.tint);
 const just=b0=>b0!==b;eq(cells.make(s.cell,just).mesh,pilot.make(s.cell,just));heldChecks.push({piece:s.piece,cell:s.cell,sourceStockUnchanged:true,paint:s.paint.as});}
const badTests=[];
const checkBad=(name,change,expected,reason)=>{const q=structuredClone(data);change(q);const r=new H22OpaquePilot(cells,q);assert.equal(r.accepted,expected,name);assert(r.held.some(h=>h.reason===reason),name);badTests.push({name,admitted:r.accepted,held:r.held});};
checkBad('stale native local source array',q=>{q.cells[0].stock.pos[0]+=.01;},47,'native-cell-local-bytes');
checkBad('stale nth',q=>{q.cells[0].nth+=1;},47,'source-box-signature');
checkBad('unapproved code27 shell owner',q=>{q.cells[0].piece='20718';},47,'unapproved-owner-or-phase');
checkBad('unsupported code38 phase',q=>{q.cells[0].paint.as=38;},47,'unapproved-owner-or-phase');
checkBad('unsupported code27 plank-axis phase',q=>{q.cells[0].paint.as=27;},47,'unapproved-owner-or-phase');
checkBad('short code16 phase impossible',q=>{const x=q.cells.find(s=>s.paint.as===16);x.half[1]=.25;},47,'unapproved-owner-or-phase');
checkBad('unknown phase',q=>{q.cells[0].phase='unknown';},47,'unapproved-owner-or-phase');
checkBad('unknown source owner paint19',q=>{const x=q.cells.find(x=>x.paint.as===19);x.piece='unapproved';},47,'unapproved-owner-or-phase');
checkBad('duplicate whole-source owner',q=>{q.cells.push(structuredClone(q.cells[0]));},47,'duplicate-owner-data');
checkBad('invalid replacement index',q=>{const x=q.cells[0],a=decode(x.replacement.idx,Uint32Array);a[0]=x.replacement.vertices;x.replacement.idx=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
checkBad('changed tint on replacement',q=>{const x=q.cells[0],a=decode(x.replacement.paint,Uint8Array);a[0]^=1;x.replacement.paint=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
checkBad('bad concrete phase high-bit',q=>{const x=q.cells.find(x=>x.paint.as===16),a=decode(x.replacement.nrm,Int8Array);a[3]|=128;x.replacement.nrm=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
checkBad('candidate escaped source envelope',q=>{const x=q.cells[0],a=decode(x.replacement.pos,Float32Array);a[0]+=100;x.replacement.pos=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
checkBad('changed owner byte',q=>{const x=q.cells[0],a=decode(x.replacement.paint,Uint8Array);a[2]^=1;x.replacement.paint=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
checkBad('changed exact native roof',q=>{const x=q.cells[0],a=decode(x.replacement.pos,Float32Array);a[a.length-1]+=.001;x.replacement.pos=Buffer.from(a.buffer).toString('base64');},47,'packed-art-invalid');
let badPinRejected=false;try{new H22OpaquePilot(cells,{...data,sourcePin:'stale'})}catch{badPinRejected=true}assert(badPinRejected);
const result={nativeInfo,sourceHashes:currentHashes(),accepted:pilot.accepted,held:pilot.held,tests,stockReservedBytes:bytesStock,pilotReservedBytes:bytesPilot,extraBytes:bytesPilot-bytesStock,extraPercent:100*(bytesPilot-bytesStock)/bytesStock,stockReservedTriangles:trisStock,pilotReservedTriangles:trisPilot,unmodifiedCapacityCells:unmodified,staleSourceHeld:true,badPinRejected,negativeAdmissionTests:badTests,heldMaterialOwnerByteChecks:heldChecks,scope:'Actual current Native Cells.make and Whole.add CPU packing proof, exact H22 worker-free opaque structures; source-specific saturated concrete standing and world-space opaque FAR phase policies. No current GPU or gameplay integration.'};
writeFileSync(join(out,'opaque-native-validation.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,sourceHashes:undefined},null,2));
