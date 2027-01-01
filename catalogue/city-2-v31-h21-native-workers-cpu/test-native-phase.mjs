import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(join(out,'housing-phase-data.json.gz')))),pilot=new HousingPhasePilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole,inOrder}=await mod('src/draw/whole.ts');const THREE=await import('three/webgpu');
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),eq=(a,b)=>{if(a===undefined||b===undefined){assert.equal(a,b);return}assert(bytes(a).equals(bytes(b)))},hash=a=>createHash('sha256').update(bytes(a)).digest('hex');
const deco=(s,k,C)=>new C(Uint8Array.from(atob(s.replacement[k]),c=>c.charCodeAt(0)).buffer);
const attr=(m)=>{const g=toGeometry({...m,pos:m.pos.slice()});g.setAttribute('facadePhase',new THREE.BufferAttribute(m.phase,1));g.setAttribute('facadeReliefKind',new THREE.BufferAttribute(m.relief,1));g.setAttribute('facadeParentNormal',new THREE.BufferAttribute(m.parentNormal,4,true));g.setAttribute('facadeReliefDepth',new THREE.BufferAttribute(m.reliefDepth,1));return g};
const stockPhase=m=>({...m,phase:Float32Array.from({length:m.pos.length/3},(_,i)=>m.paint?.[i*3+1]??0),relief:new Float32Array(m.pos.length/3),parentNormal:new Int8Array(m.pos.length/3*4),reliefDepth:new Float32Array(m.pos.length/3)});
const stockEq=(a,b)=>{assert.deepEqual(a.at,b.at);for(const k of ['pos','nrm','idx','paint'])eq(a[k],b[k])};
const absent=b=>!showsFar(b);const phoneAbsent=b=>!showsFar(b,THIN_PHONE);assert.equal(pilot.accepted,data.cells.length);assert.equal(pilot.held.length,0);
const ids=inOrder(cells.ids),byCell=new Map();for(const s of data.cells){const rs=byCell.get(s.cell)??[];rs.push(s);byCell.set(s.cell,rs)}
const stockRooms=new Map(ids.map(i=>[i,cells.most(i,absent)])),plainRooms=new Map(ids.filter(i=>!byCell.has(i)).map(i=>[i,stockRooms.get(i)])),phaseRooms=new Map(ids.filter(i=>byCell.has(i)).map(i=>[i,pilot.most(i,absent)]));
assert.equal(plainRooms.size+phaseRooms.size,stockRooms.size);
const sum=g=>[g.index,...Object.values(g.attributes)].reduce((z,a)=>z+(a?.array?.byteLength??0),0);
const plainId=[...plainRooms].find(([id,r])=>r.indices&&cells.make(id,absent).mesh.idx.length)[0],material=new THREE.MeshStandardNodeMaterial();
let m=cells.make(plainId,absent).mesh;
const baseline=new Whole(material,stockRooms,'all stock');baseline.add(plainId,toGeometry({...m,pos:m.pos.slice()}),m.at);const baseActual=sum(baseline.mesh.geometry);baseline.dispose();
const plain=new Whole(material,plainRooms,'unmodified city'),phase=new Whole(material.clone(),phaseRooms,'only guarded phase-candidate cells');
plain.add(plainId,toGeometry({...m,pos:m.pos.slice()}),m.at);assert(!plain.mesh.geometry.attributes.facadePhase&&!plain.mesh.geometry.attributes.facadeReliefKind&&!plain.mesh.geometry.attributes.facadeParentNormal&&!plain.mesh.geometry.attributes.facadeReliefDepth);
const plainHashes=Object.fromEntries(Object.entries(plain.mesh.geometry.attributes).map(([k,v])=>[k,hash(v.array)]));plainHashes.index=hash(plain.mesh.geometry.index.array);
const indexFor=new Map();let next=0;for(const id of phaseRooms.keys()){m=stockPhase(cells.make(id,absent).mesh);phase.add(id,attr(m),m.at);indexFor.set(id,next++);assert(phase.has(id)&&!plain.has(id));}
const phaseActual=sum(phase.mesh.geometry),plainActual=sum(plain.mesh.geometry),slots=phase.mesh.slots.length;
assert.equal(slots,phaseRooms.size);assert(phase.mesh.geometry.attributes.facadePhase.array instanceof Float32Array);assert(phase.mesh.geometry.attributes.facadeReliefKind.array instanceof Float32Array);assert(phase.mesh.geometry.attributes.facadeParentNormal.array instanceof Int8Array);assert(phase.mesh.geometry.attributes.facadeReliefDepth.array instanceof Float32Array);
const attrs=()=>({index:phase.mesh.geometry.index,...phase.mesh.geometry.attributes});
const slotArrays=id=>{const k=indexFor.get(id),r=phase.mesh._geometryInfo[k];return Object.fromEntries(Object.entries(attrs()).map(([n,a])=>{const begin=n==='index'?r.indexStart:r.vertexStart*a.itemSize,len=n==='index'?r.reservedIndexCount:r.reservedVertexCount*a.itemSize;return[n,a.array.subarray(begin,begin+len)]}))}
const allSlotHashes=()=>Object.fromEntries([...phaseRooms.keys()].map(id=>[id,Object.fromEntries(Object.entries(slotArrays(id)).map(([n,a])=>[n,hash(a)]))]));
const expected=(id,m)=>{const r=phase.mesh._geometryInfo[indexFor.get(id)],g=attr(m);const p=g.attributes.position.array;for(let i=0;i<p.length;i+=3){p[i]+=m.at[0];p[i+1]+=m.at[1];p[i+2]+=m.at[2];}
 const b=slotArrays(id);for(const [k,a] of Object.entries(g.attributes)){eq(b[k].subarray(0,a.array.length),a.array);assert(b[k].subarray(a.array.length).every(x=>x===0),k+' padding')}
 const ix=Uint32Array.from(g.index.array,x=>x+r.vertexStart);eq(b.index.subarray(0,ix.length),ix);assert(b.index.subarray(ix.length).every(x=>x===r.vertexStart));g.dispose();
};
const original=allSlotHashes(),tests=[];
for(const id of phaseRooms.keys()){
 const selected=new Map();for(const s of byCell.get(id)){const b=cells.solid(id).boxes.find(b=>b.nth===s.nth&&b.piece===s.pieceIndex);assert(b);assert.equal(String(city.city.pieces[b.piece].id),s.piece);selected.set(b,s)}
 const near=cells.make(id).mesh,stock=stockPhase(cells.make(id,absent).mesh),candidate=pilot.make(id,absent),cap=phaseRooms.get(id);
 assert(candidate.idx.length>stock.idx.length&&cap.vertices>=candidate.pos.length/3&&cap.indices>=candidate.idx.length);
 expected(id,stock);phase.add(id,attr(candidate),candidate.at);expected(id,candidate);
 const change=allSlotHashes();for(const [c,v] of Object.entries(original))if(c!==id)assert.deepEqual(change[c],v);assert.notDeepEqual(change[id],original[id]);
 phase.show(id,false);phase.remove(id);phase.add(id,attr(candidate),candidate.at);expected(id,candidate);assert.deepEqual(allSlotHashes(),change);
 phase.add(id,attr(stock),stock.at);expected(id,stock);assert.deepEqual(allSlotHashes(),original);
 const masked=b=>absent(b)||selected.has(b),m0=pilot.make(id,masked),m1=cells.make(id,masked).mesh;stockEq(m0,m1);eq(m0.phase,stockPhase(m1).phase);assert(m0.relief.every(x=>x===0));assert(m0.parentNormal.every(x=>x===0));assert(m0.reliefDepth.every(x=>x===0));
 let unaffected=0,land=0,masks=0,replacementRows=0;
 for(const predicate of [absent,phoneAbsent,...[1,2,3,4,5,6].map(seed=>b=>absent(b)||(Math.abs((b.nth??0)*17+seed)%11)<seed)]){
  const kept=cells.solid(id).boxes.filter(b=>!predicate(b)),before=cells.make(id,predicate).mesh,after=pilot.make(id,predicate);let ov=0,oi=0,nv=0,ni=0;
  function sameSlice(v,I){eq(before.pos.subarray(ov*3,(ov+v)*3),after.pos.subarray(nv*3,(nv+v)*3));eq(before.nrm.subarray(ov*4,(ov+v)*4),after.nrm.subarray(nv*4,(nv+v)*4));eq(before.paint?.subarray(ov*3,(ov+v)*3),after.paint?.subarray(nv*3,(nv+v)*3));for(let j=0;j<v;j++){assert.equal(after.phase[nv+j],before.paint?.[(ov+j)*3+1]??0);assert.equal(after.relief[nv+j],0);assert.equal(after.reliefDepth[nv+j],0);assert(after.parentNormal.subarray((nv+j)*4,(nv+j+1)*4).every(x=>x===0))}for(let j=0;j<I;j++)assert.equal(after.idx[ni+j]-nv,before.idx[oi+j]-ov)}
  for(const b of kept){const s=selected.get(b);if(s){const n=s.replacement.vertices,I=s.replacement.indices;for(const [key,C,k] of [['pos',Float32Array,3],['nrm',Int8Array,4],['paint',Uint8Array,3],['phase',Float32Array,1],['parentNormal',Int8Array,4],['reliefDepth',Float32Array,1]])eq(after[key].subarray(nv*k,(nv+n)*k),deco(s,key,C));const ar=deco(s,'idx',Uint32Array);for(let j=0;j<I;j++)assert.equal(after.idx[ni+j]-nv,ar[j]);for(let j=0;j<n;j++){const kind=(after.nrm[(nv+j)*4+3]+256)%128;assert.equal(after.relief[nv+j],kind===16?s.paint.as:0)}nv+=n;ni+=I;replacementRows++}else{sameSlice(24,36);nv+=24;ni+=36;unaffected++}ov+=24;oi+=36}
  const v=before.pos.length/3-ov,I=before.idx.length-oi;sameSlice(v,I);land+=v;assert.equal(after.phase.length,nv+v);assert.equal(after.idx.length,ni+I);masks++;
 }
 stockEq(near,cells.make(id).mesh);
 let stockRejected=false;const undersized=new Whole(new THREE.MeshStandardNodeMaterial(),new Map([[id,stockRooms.get(id)]]),'negative capacity');
 try{undersized.add(id,attr(candidate),candidate.at)}catch(e){assert(String(e).includes('outgrown its room'));stockRejected=true}finally{undersized.dispose()}
 assert.equal(stockRejected, candidate.pos.length/3>stockRooms.get(id).vertices||candidate.idx.length>stockRooms.get(id).indices);
 tests.push({cell:id,owners:selected.size,stockVertices:stock.pos.length/3,candidateVertices:candidate.pos.length/3,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockCapacityRejected:stockRejected,maskedChecks:masks+1,stockUnrelatedBoxesByteExact:unaffected,stockLandVerticesByteExact:land,replacementRowsAllArrayExact:replacementRows,phaseReliefActualWholeAllAttributes:true,unrelatedWholeSlotsByteExact:true,restoreWholeAllAttributes:true,nearUnchanged:true});
}
for(const [k,h] of Object.entries(plainHashes)){assert.equal(hash(k==='index'?plain.mesh.geometry.index.array:plain.mesh.geometry.attributes[k].array),h)}
assert.deepEqual(allSlotHashes(),original);
const stale=structuredClone(data);stale.cells[0].stock.pos[0]+=.01;const invalid=new HousingPhasePilot(cells,stale);assert.equal(invalid.accepted,data.cells.length-1);assert(invalid.held.some(x=>x.reason==='native-cell-local-bytes'));
const badDepth=structuredClone(data);badDepth.cells[0].replacement.reliefDepth='A==';const heldDepth=new HousingPhasePilot(cells,badDepth);assert.equal(heldDepth.accepted,data.cells.length-1);assert(heldDepth.held.some(x=>x.reason==='packed-art-invalid'));
const wrong=structuredClone(data);wrong.cells[0].replacement.phase='A==';const bad=new HousingPhasePilot(cells,wrong);assert.equal(bad.accepted,data.cells.length-1);assert(bad.held.some(x=>x.reason==='packed-art-invalid'));
let wrongPinHeld=false;try{new HousingPhasePilot(cells,{...data,sourcePin:'stale'})}catch{wrongPinHeld=true}assert(wrongPinHeld);
const result={nativeInfo,accepted:pilot.accepted,affectedCells:byCell.size,baselineActualBufferBytes:baseActual,splitPlainActualBufferBytes:plainActual,splitCandidateActualBufferBytes:phaseActual,splitTotalActualBufferBytes:plainActual+phaseActual,splitIncreaseActualBytes:plainActual+phaseActual-baseActual,splitIncreasePercent:100*(plainActual+phaseActual-baseActual)/baseActual,reliefDepthAllocatedBytes:phase.mesh.geometry.attributes.facadeReliefDepth.array.byteLength,parentNormalAllocatedBytes:phase.mesh.geometry.attributes.facadeParentNormal.array.byteLength,phaseAttributeAllocatedBytes:phase.mesh.geometry.attributes.facadePhase.array.byteLength,reliefAttributeAllocatedBytes:phase.mesh.geometry.attributes.facadeReliefKind.array.byteLength,plainCellRooms:plainRooms.size,phaseCellRooms:phaseRooms.size,phaseAdditionalPotentialDrawsUpperBound:phaseRooms.size,tests,wrongPinHeld,staleSourceHeld:true,malformedPhaseHeld:true,malformedDepthHeld:true,allPlainAndOtherCandidateSlotsUntouched:true,sourceHashes:currentHashes(),scope:'Actual native Cells.make/toGeometry/Whole.add/re-add/restore all CPU arrays (world Float32 pos, Int8 normal, UInt8 tone, UInt32 index, Float32 phase+relief+physical depth and Int8 parent normal); no live GPU, shader or game changes.'};writeFileSync(join(out,'native-phase-validation.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,sourceHashes:undefined},null,2));phase.dispose();plain.dispose();material.dispose();
