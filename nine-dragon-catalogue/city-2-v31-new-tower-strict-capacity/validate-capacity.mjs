/** Exact native Cells, two stock CityGround constructors, candidate CityGround
 * constructor, FarView, toGeometry and Whole (actual Three 0.187 CPU BatchedMesh).
 * Renderer chip is a mock for post-retirement writes; no GPU or gameplay. */
import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{writeFileSync,readFileSync}from'node:fs';import{join}from'node:path';import{pathToFileURL}from'node:url';
import{root,commit}from'./hooks.mjs';import{cells,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes}from'./native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {Whole}=await mod('src/draw/whole.ts'), {toGeometry}=await mod('src/page/draw.ts'),{CityGround:Stock}=await mod('src/zone/city/stream.ts');
const {CityGround:Pilot}=await import(pathToFileURL(join(root,'src/zone/city/stream.ts')).href+'?strictPilot');
const {TowerFarRestore}=await import(pathToFileURL(join(root,'src/zone/city/tower-far.ts')).href);
const {strictData}=await import(pathToFileURL(join(root,'src/zone/city/strict-data.ts')).href);
const {spread}=await mod('src/zone/city/district.ts');
const {FarView}=await mod('src/far/far.ts');
const output=process.argv[4], receipt=JSON.parse(readFileSync(join(output,'strict-receipt.json'),'utf8'));
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=a=>createHash('sha256').update(a).digest('hex'),ph=mesh=>Object.fromEntries(['pos','nrm','idx','paint'].map(k=>[k,mesh[k]?sha(bytes(mesh[k])):null]));
const fullhash=g=>Object.fromEntries([['index',g.index],...Object.entries(g.attributes)].map(([k,v])=>[k,sha(bytes(v.array))]));
const physical=()=>{const h=createHash('sha256');for(const id of cells.ids){const n=cells.solid(id);h.update(id);h.update(JSON.stringify(n.boxes));h.update(JSON.stringify(n.anchors));h.update(JSON.stringify(n.updrafts));if(n.tris)h.update(bytes(n.tris.idx)).update(bytes(n.tris.verts));}return h.digest('hex')};
const phys={isGone:()=>false,hasCell:()=>false,refreshQueries:()=>{},openRoom:()=>{throw Error('no actual physics changes in harness')},absent:()=>false};
const eye={x:240.4,y:425.1,z:-17.7};
const mockNear=new Map();
function create(G,phone,tower){
 let w,rooms,g;let event=[],current=new Map(),near=[];
 const draw={
  whole(r){rooms=r;w=new Whole(new THREE.MeshBasicMaterial(),r,'native strict capacity harness');return{add(id,m){current.set(id,{...ph(m),vertices:m.pos.length/3,indices:m.idx.length,at:m.at});event.push({type:'add',id,vertices:m.pos.length/3,indices:m.idx.length});w.add(id,toGeometry(m),m.at)},show(id,on){event.push({type:'show',id,on});w.show(id,on)},remove(id){event.push({type:'remove',id});w.remove(id)}}},
  add(id,data){near.push({type:'near-add',id,meshHash:ph(data.mesh),indices:data.mesh.idx.length});mockNear.set(id,data)}, remove(id){near.push({type:'near-remove',id});mockNear.delete(id)},has(id){return mockNear.has(id)},again(id,data){mockNear.set(id,data)},readies(){},shows(){return false},unreadies(){},
 };
 g=new G(phys,cells,draw,null,phone,tower);
 assert(w&&rooms);return{g,w,rooms,event,current,near};
}
function fill(run){let i=0;while(run.g.far.counts.missing){run.g.far.look(eye);if(++i>500)throw Error('never filled')};assert.equal(run.g.far.counts.made,cells.ids.length);assert.equal(run.g.far.counts.missing,0);return i}
const totals=rooms=>[...rooms.values()].reduce((a,b)=>({vertices:a.vertices+b.vertices,indices:a.indices+b.indices,slots:a.slots+Number(b.indices>0)}),{vertices:0,indices:0,slots:0});
const snapshot=r=>({rooms:[...r.rooms],meshes:[...r.current],wholeHash:fullhash(r.w.mesh.geometry),totals:totals(r.rooms),bytes:r.w.bytes,drawSlots:r.w.mesh.slots.map(s=>({start:s.start,room:s.room,ball:s.ball.center.toArray(),r:s.ball.radius,on:s.on,bare:s.bare}))});
const sumSpan=w=>w.mesh.slots.reduce((n,s)=>n+s.room,0);
const visibleSpan=w=>w.mesh.slots.reduce((n,s)=>n+(s.on&&!s.bare?s.room:0),0);
function slot(r,id){return r.w.mesh.slots[r.w.at.get(id)];}
function mockChip(w){
 const a=[w.mesh.geometry.index,...Object.values(w.mesh.geometry.attributes)],map=new Map(a.map(x=>[x,{version:x.version,buffer:{name:a.indexOf(x)}}])),writes=[];
 return {writes,backend:{isWebGPUBackend:true,get(x){return map.get(x)},device:{queue:{writeBuffer(buffer,offset,data){writes.push({buffer:buffer.name,offset,bytes:data.byteLength,hash:sha(bytes(data))});}}}},_attributes:map};
}
function drawCounts(w){
 const c=new THREE.PerspectiveCamera(73,1.6,.1,2000);c.position.set(...[eye.x,eye.y,eye.z]);c.lookAt(120,350,140);c.updateMatrixWorld(true);w.mesh._updateDrawParameters(c);
 const n=w.mesh._mergedDrawCount,counts=Array.from(w.mesh._mergedDrawCounts.slice(0,n)),starts=Array.from(w.mesh._mergedDrawStarts.slice(0,n));
 return {draws:n,submittedReservedIndices:counts.reduce((a,b)=>a+b,0),drawSpans:counts.map((count,i)=>[starts[i],count])};
}
const physicalBefore=physical(),all=[];
for(const phone of [false,true]){
 console.log('tier',phone?'phone':'desktop','stock baseline');const baseline=create(Stock,phone,undefined);const ticks0=fill(baseline),base=snapshot(baseline);const baseDraw=drawCounts(baseline.w);baseline.w.dispose();if(global.gc)global.gc();
 console.log('tier','pilot OFF');const off=create(Pilot,phone,undefined);const ticks1=fill(off),offSnap=snapshot(off);assert.deepEqual(base,offSnap,'OFF native room/mesh/whole bytes changed');assert.deepEqual(baseDraw,drawCounts(off.w));off.w.dispose();if(global.gc)global.gc();
 console.log('tier','strict ON');const tower=new TowerFarRestore(cells,phone);const on=create(Pilot,phone,tower),ticks2=fill(on),onSnap=snapshot(on);
 const perCell=[],before=new Map(base.rooms),baseMeshes=new Map(base.meshes),thin=phone?THIN_PHONE:undefined;
 let segments=0,changed=0,emptyPromoted=0;
 for(const [id,r]of on.rooms){
  const stock=before.get(id),expected=tower.reserve(id,stock),actual=on.current.get(id);assert.deepEqual(r,expected);
  assert(actual.vertices<=r.vertices&&actual.indices<=r.indices);
  const old=baseMeshes.get(id);
  if(!tower.count(id)){assert.deepEqual(r,stock);assert.deepEqual(actual,old);continue;}
  changed++;segments+=tower.count(id);if(!stock.indices&&r.indices)emptyPromoted++;
  // Verify a newly made stock mesh is exact prefix of the native candidate.
  const m=cells.make(id,b=>!showsFar(b,thin)).mesh,x=tower.append(id,m,()=>true);
  for(const attr of ['pos','nrm','idx','paint'])if(m[attr])assert(bytes(x[attr]).subarray(0,m[attr].byteLength).equals(bytes(m[attr])));
  assert.deepEqual(ph(x),Object.fromEntries(['pos','nrm','idx','paint'].map(k=>[k,actual[k]])));
  const extraV=r.vertices-stock.vertices,extraI=r.indices-stock.indices;
  assert.equal(actual.vertices,old.vertices+extraV);assert.equal(actual.indices,old.indices+extraI);
  const s=slot(on,id);assert.equal(s.room,r.indices);
  perCell.push({cell:id,segments:tower.count(id),stockReserve:stock,optReserve:r,stockUsed:{vertices:old.vertices,indices:old.indices},optUsed:{vertices:actual.vertices,indices:actual.indices},addedVertices:extraV,addedIndices:extraI,addedTriangles:extraI/3,addedBytes:extraV*20+extraI*4,replacementPadBytes:r.vertices*20+r.indices*4,indexSpan:{start:s.start,count:s.room}});
 }
 assert.equal(segments,178);assert.equal(changed,17);
 const totalsBase=base.totals,totalsOn=onSnap.totals,draw=drawCounts(on.w);
 assert.equal(totalsOn.vertices-totalsBase.vertices,phone?receipt.phoneVertices:receipt.desktopVertices);assert.equal(totalsOn.indices-totalsBase.indices,phone?receipt.phoneIndices:receipt.desktopIndices);
 assert.equal(on.w.bytes-base.bytes,perCell.reduce((n,r)=>n+r.addedBytes,0));
 const worst=perCell.sort((a,b)=>b.addedBytes-a.addedBytes)[0],test=worst.cell,originalCount=on.current.get(test).indices;
 // Prove unexpanded stock reservation cannot hold that exact candidate mesh.
 const failure=new Whole(new THREE.MeshBasicMaterial(),new Map([[test,before.get(test)]]),'negative control');
 assert.throws(()=>failure.add(test,toGeometry(tower.append(test,cells.make(test,b=>!showsFar(b,thin)).mesh,()=>true)),cells.make(test,()=>true).mesh.at),/outgrown|no room/);failure.dispose();
 // Validate post-upload Whole native code against a chip mock; buffers are
 // deliberately retired only after ALL reserved slots are filled.
 const chip=mockChip(on.w);assert(on.w.tick(chip));assert.equal(on.w.mesh.geometry.index.array.length,0);assert(on.w.mesh.geometry.attributes.position.array.length===0);
 const initial=on.current.get(test),s=slot(on,test),events=on.event.length;
 assert(s.on&&!s.bare);
 // A late painter taking one original source row: old mesh held visible until
 // FarView's next build; source row removal never rewrites collision fields.
 const row=strictData.find(q=>q.cell===test);let hide=true;
 on.g.painted={takes:(b,far)=>hide&&b.nth===row.row,near(){},again(){}};
 on.g.far.again(test,true);assert(s.on);assert.equal(on.event.length,events);assert.deepEqual(on.current.get(test),initial);
 on.g.far.look(eye);assert(s.on);assert(on.current.get(test).indices<originalCount);
 const hidden=on.current.get(test).indices,write1=chip.writes.splice(0);
 assert.equal(write1.length,4);assert.equal(write1.reduce((n,r)=>n+r.bytes,0),worst.replacementPadBytes);
 // Near coverage: invoke current CellStream render callbacks, actual near
 // CityGround.fresh path remains unmodified and contains no candidate geometry.
 const nearExpected=on.g.fresh(test);on.g.stream.meshes.add(test,nearExpected);
 assert(!s.on&&mockNear.has(test));assert.deepEqual(ph(mockNear.get(test).mesh),ph(nearExpected.mesh));
 hide=false;on.g.far.again(test,true);on.g.far.look(eye);assert(!s.on);assert.equal(on.current.get(test).indices,originalCount);
 const write2=chip.writes.splice(0);assert.equal(write2.reduce((n,r)=>n+r.bytes,0),worst.replacementPadBytes);
 on.g.stream.meshes.remove(test);assert(s.on&&!mockNear.has(test));assert.equal(on.current.get(test).indices,originalCount);
 // Native clear/demolition: choose a real source row in affected cell and a
 // tight world AABB. Immediately hidden, then rebuilt without that row.
 const b=cells.solid(test).boxes.find(q=>q.nth===row.row);assert(b);
 const sp=spread(b),dem={min:{x:sp.x-sp.hx-.001,y:sp.y-sp.hy-.001,z:sp.z-sp.hz-.001},max:{x:sp.x+sp.hx+.001,y:sp.y+sp.hy+.001,z:sp.z+sp.hz+.001}};
 on.g.clears('strict-harness',[dem]);assert(!s.on,'demolition did not remove immediately');
 let k=0;while(on.g.far.counts.missing&&++k<500)on.g.far.look(eye);assert.equal(on.g.far.counts.missing,0);assert(s.on);assert(on.current.get(test).indices<originalCount);
 const demol=on.current.get(test).indices;const write3=chip.writes.splice(0);assert(write3.length>=4);
 on.g.clears('strict-harness',null);assert(!s.on);k=0;while(on.g.far.counts.missing&&++k<500)on.g.far.look(eye);assert.equal(on.g.far.counts.missing,0);assert(s.on);assert.equal(on.current.get(test).indices,originalCount);
 const write4=chip.writes.splice(0);assert(write4.length>=4);
 assert.equal(physical(),physicalBefore);
 // Fail-closed identity test with changed native original center. A fake
 // Cells read view removes just one strict row; the entire cell is held.
 const wrong=new TowerFarRestore({has:id=>id===test,solid:id=>({boxes:cells.solid(id).boxes.map(q=>q.nth===row.row?{...q,x:q.x+0.01}:q)})},phone);
 assert.equal(wrong.count(test),0);
 // Generic empty candidate slot pre-reservation before retirement, even if
 // none of the 17 actual slots are stock-empty. Native Whole uses room test.
 const emptyNew=new Whole(new THREE.MeshBasicMaterial(),new Map([['5,5,5',{vertices:4,indices:6}]]),'empty slot positive control');
 const em={pos:new Float32Array(0),nrm:new Int8Array(0),paint:new Uint8Array(0),idx:new Uint32Array(0),at:[0,0,0]};
 emptyNew.add('5,5,5',toGeometry(em),em.at);const ec=mockChip(emptyNew);assert(emptyNew.tick(ec));assert(emptyNew.has('5,5,5'));
 const square={pos:new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),nrm:new Int8Array(16),paint:new Uint8Array(12),idx:new Uint32Array([0,1,2,0,2,3]),at:[0,0,0]};
 emptyNew.add('5,5,5',toGeometry(square),square.at);assert.equal(ec.writes.reduce((n,v)=>n+v.bytes,0),104);assert.throws(()=>emptyNew.add('6,5,5',toGeometry(square),square.at),/no room/);emptyNew.dispose();
 const lifecycle={testCell:test,testOriginalRow:row.row,oldHeldWithoutUpload:true,dirtyMaskedIndexCount:hidden,nearStockGeometryIdentical:true,nearFarHiddenThroughDirty:true,farRestoredOnce:true,demolitionRemovedImmediately:true,demolitionIndexCount:demol,clearedReturned:true,negativeUnexpandedSlotRejected:true,wrongStableRowHeld:true,postRetirementDirtyWriteBytes:write1.reduce((n,r)=>n+r.bytes,0),postRetirementNearDirtyWriteBytes:write2.reduce((n,r)=>n+r.bytes,0),demolitionWriteBytes:write3.reduce((n,r)=>n+r.bytes,0),demolitionRestoreWriteBytes:write4.reduce((n,r)=>n+r.bytes,0),actualStockEmptyCandidateSlots:emptyPromoted,genericEmptySlotRetirementProofBytes:104,physicalListsUnchanged:true};
 all.push({tier:phone?'phone':'desktop',ticks:{stock:ticks0,off:ticks1,on:ticks2},offIdenticalCells:cells.ids.length,offWholeHashes:offSnap.wholeHash,stockReserve:totalsBase,strictReserve:totalsOn,addedBytes:on.w.bytes-base.bytes,stockBytes:base.bytes,strictBytes:on.w.bytes,stockReservedIndexSpan:totalsBase.indices,strictReservedIndexSpan:sumSpan(on.w),stockTerraceSubmission:baseDraw,strictTerraceSubmission:draw,perCell,worst,lifecycle});
 on.w.dispose();if(global.gc)global.gc(); console.log('tier passed',all.at(-1).tier,all.at(-1).addedBytes,JSON.stringify(lifecycle));
}
const result={...nativeInfo,scope:'Current exact native CityGround constructor + Cells + FarView + Whole + Three 0.187 CPU BatchedMesh test. Mock WebGPU queue only (bytes/slot offsets, retirement path), no live GPU, no full gameplay physics; true stock physical lists unchanged. Visibility is source-mask/near handoff, not proof of live picture.',strictSegments:178,conditionalHeld:640,physicalBefore,physicalAfter:physical(),tiers:all,sourceHashes:currentHashes()};
writeFileSync(join(output,'capacity-receipt.json'),JSON.stringify(result,null,2)+'\n');
console.log('ALL CAPACITY GATES PASS');
