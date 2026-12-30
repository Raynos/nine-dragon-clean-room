import {cells,mod,showsFar,nativeInfo,currentHashes} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4];const data=JSON.parse(gunzipSync(readFileSync(join(out,'housing-phase-data.json.gz')))),pilot=new HousingPhasePilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts');const THREE=await import('three/webgpu');
function geom(m){const g=toGeometry(m);assert.equal(m.phase.length,g.attributes.position.count);g.setAttribute('facadePhase',new THREE.BufferAttribute(m.phase,1));return g}
const bytes=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const stockEq=(a,b)=>{assert.deepEqual(a.at,b.at);for(const k of ['pos','nrm','idx','paint'])assert(bytes(a[k],b[k]),k);};
const phaseEq=(m,s)=>{assert.equal(m.phase.length,s.pos.length/3);for(let i=0;i<m.phase.length;i++)assert.equal(m.phase[i],s.paint?.[i*3+1]??0,'stock phase');};
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex');
assert.equal(pilot.accepted,data.cells.length);const byCell=new Map();for(const s of data.cells){const rs=byCell.get(s.cell)??[];rs.push(s);byCell.set(s.cell,rs);}
const absent=b=>!showsFar(b);
let reservedStock=0,reservedPilot=0,stockV=0,pilotV=0,stockI=0,pilotI=0,untouched=0,tests=[];
for(const id of cells.ids){
 const stock=cells.most(id,absent),cap=pilot.most(id,absent);
 stockV+=stock.vertices;pilotV+=cap.vertices;stockI+=stock.indices;pilotI+=cap.indices;
 reservedStock+=stock.vertices*20+stock.indices*4;reservedPilot+=cap.vertices*24+cap.indices*4;
 if(!byCell.has(id)){assert.deepEqual(cap,stock);untouched++;continue;}
 const selected=new Map();for(const s of byCell.get(id)){const b=cells.solid(id).boxes.find(b=>b.nth===s.nth&&b.piece===s.pieceIndex);assert(b);selected.set(b,s);}
 const near=cells.make(id).mesh, far=cells.make(id,absent).mesh, candidate=pilot.make(id,absent);
 assert(candidate.idx.length>far.idx.length);assert(cap.vertices>=candidate.pos.length/3&&cap.indices>=candidate.idx.length);
 const w=new Whole(new THREE.MeshStandardNodeMaterial(),new Map([[id,cap]]),'Housing phase actual Whole');
 // Verify actual stock-first batch layout includes the optional float phase on every row.
 const allRemoved=b=>absent(b)||selected.has(b);
 const masked=pilot.make(id,allRemoved),stockMasked=cells.make(id,allRemoved).mesh;stockEq(masked,stockMasked);phaseEq(masked,stockMasked);
 w.add(id,geom(masked),masked.at);
 assert(w.has(id));assert(w.mesh.geometry.attributes.facadePhase.array instanceof Float32Array);
 w.add(id,geom(candidate),candidate.at);const info=w.mesh._geometryInfo[0];
 const phase=w.mesh.geometry.attributes.facadePhase.array;
 assert(bytes(phase.subarray(info.vertexStart,info.vertexStart+candidate.phase.length),candidate.phase));
 w.add(id,geom(masked),masked.at);assert(bytes(phase.subarray(info.vertexStart,info.vertexStart+masked.phase.length),masked.phase));
 // Restore candidate then verify after repeated update and zero padding.
 w.add(id,geom(candidate),candidate.at);assert(bytes(phase.subarray(info.vertexStart,info.vertexStart+candidate.phase.length),candidate.phase));w.dispose();
 let stockRejected=false;const undersized=new Whole(new THREE.MeshStandardNodeMaterial(),new Map([[id,cells.most(id,absent)]]),'negative capacity control');
 try{undersized.add(id,geom(candidate),candidate.at);}catch(e){assert(String(e).includes('outgrown its room'));stockRejected=true;}finally{undersized.dispose();}assert(stockRejected);
 let unaffected=0,land=0,masks=0;
 for(let seed=0;seed<7;seed++){
  const a=b=>absent(b)||(seed>0&&(Math.abs((b.nth??0)*17+seed)%11)<seed);
  const kept=cells.solid(id).boxes.filter(b=>!a(b)),before=cells.make(id,a).mesh,after=pilot.make(id,a);
  let ov=0,oi=0,nv=0,ni=0;
  function sameSlice(v,I){assert(bytes(before.pos.subarray(ov*3,(ov+v)*3),after.pos.subarray(nv*3,(nv+v)*3)));assert(bytes(before.nrm.subarray(ov*4,(ov+v)*4),after.nrm.subarray(nv*4,(nv+v)*4)));assert(bytes(before.paint.subarray(ov*3,(ov+v)*3),after.paint.subarray(nv*3,(nv+v)*3)));for(let i=0;i<v;i++)assert.equal(after.phase[nv+i],before.paint[(ov+i)*3+1]);for(let i=0;i<I;i++)assert.equal(after.idx[ni+i]-nv,before.idx[oi+i]-ov);}
  for(const b of kept){
   const s=selected.get(b);if(s){const n=s.replacement.vertices,I=s.replacement.indices;const p=new Float32Array(Uint8Array.from(atob(s.replacement.phase),c=>c.charCodeAt(0)).buffer);
    assert(bytes(after.phase.subarray(nv,nv+n),p));nv+=n;ni+=I;
   }else{sameSlice(24,36);nv+=24;ni+=36;unaffected++;}
   ov+=24;oi+=36;
  }
  const v=before.pos.length/3-ov,I=before.idx.length-oi;sameSlice(v,I);land+=v;
  assert.equal(after.phase.length,nv+v);assert.equal(after.idx.length,ni+I);masks++;
 }
 stockEq(near,cells.make(id).mesh);
 tests.push({cell:id,owners:selected.size,stockVertices:far.pos.length/3,candidateVertices:candidate.pos.length/3,stockTriangles:far.idx.length/3,candidateTriangles:candidate.idx.length/3,stockCapacityRejected:stockRejected,maskedChecks:masks+1,stockUnrelatedBoxesByteExact:unaffected,stockLandVerticesByteExact:land,floatPhaseAttributeSurvivesActualWholeUpdates:true,nearUnchanged:true});
}
const stale=structuredClone(data);stale.cells[0].stock.pos[0]+=.01;const invalid=new HousingPhasePilot(cells,stale);assert.equal(invalid.accepted,data.cells.length-1);assert(invalid.held.some(x=>x.reason==='native-cell-local-bytes'));
const wrong=structuredClone(data);wrong.cells[0].replacement.phase='A==';const bad=new HousingPhasePilot(cells,wrong);assert.equal(bad.accepted,data.cells.length-1);assert(bad.held.some(x=>x.reason==='packed-art-invalid'));
const a={nativeInfo,accepted:pilot.accepted,affectedCells:byCell.size,stockReservedVertices:stockV,pilotReservedVertices:pilotV,stockReservedTriangles:stockI/3,pilotReservedTriangles:pilotI/3,stockReservedBytes:reservedStock,geometryOnlyIncreaseBytes:pilotV*20+pilotI*4-reservedStock,floatPhaseExtraBytes:pilotV*4,pilotReservedTotalBytes:reservedPilot,totalIncreasePercent:100*(reservedPilot-reservedStock)/reservedStock,unchangedCapacityCells:untouched,tests,staleSourceHeld:true,malformedPhaseHeld:true,sourceHashes:currentHashes(),scope:'Actual native Cells.make, stock toGeometry plus a Float32 attribute, and actual Whole.add/re-add CPU buffer allocation and preservation tests. No shader compile, actual GPU, or installed game proof.'};
writeFileSync(join(out,'native-phase-validation.json'),JSON.stringify(a,null,2)+'\n');console.log(JSON.stringify({...a,sourceHashes:undefined},null,2));
