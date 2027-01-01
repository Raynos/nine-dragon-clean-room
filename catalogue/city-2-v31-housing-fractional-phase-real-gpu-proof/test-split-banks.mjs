import {cells,mod,showsFar,nativeInfo,currentHashes} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4], data=JSON.parse(gunzipSync(readFileSync(join(out,'housing-phase-data.json.gz')))),pilot=new HousingPhasePilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole,inOrder}=await mod('src/draw/whole.ts');const THREE=await import('three/webgpu');
const geom=m=>{const g=toGeometry(m);g.setAttribute('facadePhase',new THREE.BufferAttribute(m.phase,1));return g};
const absent=b=>!showsFar(b),ids=inOrder(cells.ids),by=new Set(data.cells.map(x=>x.cell));
assert.equal(pilot.accepted,data.cells.length);
const stockRooms=new Map(ids.map(i=>[i,cells.most(i,absent)])),plainRooms=new Map(ids.filter(i=>!by.has(i)).map(i=>[i,stockRooms.get(i)])),phaseRooms=new Map(ids.filter(i=>by.has(i)).map(i=>[i,pilot.most(i,absent)]));
assert.equal(plainRooms.size+phaseRooms.size,stockRooms.size);assert([...phaseRooms.keys()].every(k=>!plainRooms.has(k)));
const sum=g=>[g.index,...Object.values(g.attributes)].reduce((z,a)=>z+(a?.array?.byteLength??0),0);
const plainId=[...plainRooms].find(([id,r])=>r.indices&&cells.make(id,absent).mesh.idx.length)[0],material=new THREE.MeshStandardNodeMaterial();
const baseline=new Whole(material,stockRooms,'all stock');let m=cells.make(plainId,absent).mesh;baseline.add(plainId,toGeometry(m),m.at);const baseActual=sum(baseline.mesh.geometry);baseline.dispose();
const plain=new Whole(material,plainRooms,'unmodified city'),phase=new Whole(material.clone(),phaseRooms,'only guarded candidate cells');
plain.add(plainId,toGeometry(m),m.at);assert(!plain.mesh.geometry.attributes.facadePhase);
for(const id of phaseRooms.keys()){
 m=pilot.make(id,absent);phase.add(id,geom(m),m.at);assert(phase.has(id)&&!plain.has(id));assert(!plainRooms.has(id));
}
const phaseActual=sum(phase.mesh.geometry),plainActual=sum(plain.mesh.geometry),slots=phase.mesh.slots.length;
assert.equal(slots,3);assert(phase.mesh.geometry.attributes.facadePhase.array instanceof Float32Array);
for(const id of phaseRooms.keys()){
 phase.show(id,false);phase.remove(id);m=pilot.make(id,absent);phase.add(id,geom(m),m.at);assert(phase.has(id));
}
assert.equal(phase.mesh.slots.filter(s=>s.on).length,slots);
const result={nativeInfo,baselineActualBufferBytes:baseActual,splitPlainActualBufferBytes:plainActual,splitCandidateActualBufferBytes:phaseActual,splitTotalActualBufferBytes:plainActual+phaseActual,splitIncreaseActualBytes:plainActual+phaseActual-baseActual,splitIncreasePercent:100*(plainActual+phaseActual-baseActual)/baseActual,phaseAttributeAllocatedBytes:phase.mesh.geometry.attributes.facadePhase.array.byteLength,plainCellRooms:plainRooms.size,phaseCellRooms:phaseRooms.size,phaseAdditionalPotentialDrawsUpperBound:phaseRooms.size,scope:'Actual allocation after first actual Whole.add and full three candidate cells. Source near/physics unchanged. Separate FAR bank would need routing and material shader integration. Actual live draw counts and GPU timing unverified; upper bound on potential dedicated candidate-bank draws excludes possible fragmentation of plain-bank draw grouping.'};writeFileSync(join(out,'split-bank-validation.json'),JSON.stringify(result,null,2)+'\n');console.log(result);plain.dispose();phase.dispose();material.dispose();
