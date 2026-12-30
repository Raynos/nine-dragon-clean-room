/** Exact native patched CityGround, FarView, Whole, Three BatchedMesh. Real renderer device replaced by queue receiving buffer bytes. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {Whole}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts'),{CityGround}=await mod('src/zone/city/stream.ts');
const out=process.argv[4], data=JSON.parse(gunzipSync(readFileSync(join(out,'source-carriers.json.gz')))), target=new Set(data.rows.map(r=>r.key));
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=a=>createHash('sha256').update(a).digest('hex');
const ph=m=>Object.fromEntries(['pos','nrm','idx','paint'].map(k=>[k,m[k]?sha(bytes(m[k])):null]));
const physical=()=>{const h=createHash('sha256');for(const id of cells.ids){const n=cells.solid(id);h.update(id);h.update(JSON.stringify(n.boxes));h.update(JSON.stringify(n.anchors));h.update(JSON.stringify(n.updrafts));if(n.tris)h.update(bytes(n.tris.idx)).update(bytes(n.tris.verts));}return h.digest('hex');};
const phys={isGone:()=>false,hasCell:()=>false,refreshQueries(){},openRoom(){throw Error('no actual physics change')},absent:()=>false};
const eye={x:-175,y:358,z:-124};
const markers=m=>{let n=0;for(let j=3;j<m.nrm.length;j+=4)if((m.nrm[j]&127)>=96&&(m.nrm[j]&127)<=111)n++;return n;};
const create=(phone,art)=>{
 let w,rooms;const current=new Map(), near=new Map(), events=[];
 const draw={whole(r){rooms=r;w=new Whole(new THREE.MeshBasicMaterial(),r,'native far art');return{
  add(id,m){current.set(id,{...ph(m),vertices:m.pos.length/3,indices:m.idx.length,markers:markers(m)});events.push(['add',id]);w.add(id,toGeometry(m),m.at);},
  show(id,on){w.show(id,on);events.push(['show',id,on]);},remove(id){w.remove(id);events.push(['remove',id]);}
 };},add(id,data){near.set(id,data)},remove(id){near.delete(id)},has(id){return near.has(id)},again(id,data){near.set(id,data)},readies(){},shows(){return false},unreadies(){}};
 const g=new CityGround(phys,cells,draw,null,phone,art);return{g,w,rooms,current,near,events};
};
const fill=r=>{let i=0;while(r.g.far.counts.missing){r.g.far.look(eye);if(++i>500)throw Error('never filled');}assert.equal(r.g.far.counts.made,cells.ids.length);return i;};
const wholeHashes=w=>Object.fromEntries([['index',w.mesh.geometry.index],...Object.entries(w.mesh.geometry.attributes)].map(([k,a])=>[k,sha(bytes(a.array))]));
const drawCounts=w=>{const cam=new THREE.PerspectiveCamera(54,1.6,.1,2400);cam.position.set(-177.402344798,360.469353489,-126.721157431);cam.lookAt(-167.499664110,357.685891470,-109.569211350);cam.updateMatrixWorld(true);w.mesh._updateDrawParameters(cam);const n=w.mesh._mergedDrawCount,counts=Array.from(w.mesh._mergedDrawCounts.slice(0,n)),starts=Array.from(w.mesh._mergedDrawStarts.slice(0,n));return{draws:n,indices:counts.reduce((a,b)=>a+b,0),spans:counts.map((v,i)=>[starts[i],v])};};
const slot=(r,id)=>r.w.mesh.slots[r.w.at.get(id)];
const chipMock=w=>{const attrs=[['index',w.mesh.geometry.index],...Object.entries(w.mesh.geometry.attributes)],map=new Map(attrs.map(([k,a])=>[a,{version:a.version,buffer:{name:k}}])),writes=[];return{writes,backend:{isWebGPUBackend:true,get(x){return map.get(x)},device:{queue:{writeBuffer(buffer,offset,data){let n=0;if(buffer.name==='tone')for(let i=0;i<data.length;i+=4)if((data[i]&127)>=96&&(data[i]&127)<=111)n++;writes.push({buffer:buffer.name,offset,bytes:data.byteLength,markers:n,hash:sha(bytes(data))});}}}},_attributes:map};};
const all=[],before=physical();
for(const phone of [false,true]){
 const stock=create(phone,false),stockTicks=fill(stock), baseRooms=[...stock.rooms], baseHashes=wholeHashes(stock.w),reserve=stock.w.bytes,draw=drawCounts(stock.w), old=new Map(stock.current);
 assert.equal([...old.values()].reduce((s,r)=>s+r.markers,0),0);stock.w.dispose();if(global.gc)global.gc();
 const on=create(phone,true),onTicks=fill(on),onHashes=wholeHashes(on.w);
 assert.deepEqual([...on.rooms],baseRooms);assert.equal(reserve,on.w.bytes);assert.deepEqual(drawCounts(on.w),draw);
 // Actual Whole stores same indices and normals except the packed unused fourth physical normal component; matching tone attribute repeats it for shader.
 for (const a of ['index','position'])assert.equal(onHashes[a],baseHashes[a]);
 let cellsChanged=0,total=0;
 for(const [id,a] of on.current){const b=old.get(id);if(a.markers){cellsChanged++;total+=a.markers;assert.equal(a.pos,b.pos);assert.equal(a.idx,b.idx);assert.equal(a.paint,b.paint);}else assert.deepEqual(a,b);}
 const expected=data.rows.filter(r=>!phone||r.phone);assert.equal(cellsChanged,new Set(expected.map(r=>r.cell)).size);assert.equal(total,expected.length*16);
 const id=[...on.current].find(([,v])=>v.markers)?.[0];assert(id);const original=on.current.get(id),s=slot(on,id),room=on.rooms.get(id);
 const chip=chipMock(on.w);assert(on.w.tick(chip));assert.equal(on.w.mesh.geometry.index.array.length,0);
 let hides=true;
 on.g.painted={takes:(b,far)=>hides&&far&&target.has(sig(id,b)),near(){},again(){}};
 const oldEvents=on.events.length;on.g.far.again(id,true);assert.equal(on.events.length,oldEvents);assert(s.on);assert.deepEqual(on.current.get(id),original);
 on.g.far.look(eye);assert(s.on);assert.equal(on.current.get(id).markers,0);assert(on.current.get(id).indices<original.indices);
 const hidden=chip.writes.splice(0);assert.equal(hidden.length,4);assert.equal(hidden.find(x=>x.buffer==='tone').markers,0);
 // Near path remains normal and hides the far slot; restoring only updates its current reserved arrays.
 const near=on.g.fresh(id);assert.equal(markers(near.mesh),0);on.g.stream.meshes.add(id,near);assert(!s.on&&on.near.has(id));assert.deepEqual(ph(on.near.get(id).mesh),ph(near.mesh));
 hides=false;on.g.far.again(id,true);on.g.far.look(eye);assert(!s.on);assert.deepEqual(on.current.get(id),original);
 const restored=chip.writes.splice(0);assert.equal(restored.length,4);assert.equal(restored.find(x=>x.buffer==='tone').markers,original.markers);
 on.g.stream.meshes.remove(id);assert(s.on&&!on.near.has(id));assert.deepEqual(on.current.get(id),original);
 const pad=room.vertices*20+room.indices*4;assert.equal(hidden.reduce((n,v)=>n+v.bytes,0),pad);assert.equal(restored.reduce((n,v)=>n+v.bytes,0),pad);assert.equal(physical(),before);
 all.push({phone,stockTicks,onTicks,stockReservedBytes:reserve,onReservedBytes:on.w.bytes,addedBytes:0,identicalDrawSpans:draw,sourceTaggedCells:cellsChanged,carrierKindBytes:total,stockWholeHashes:baseHashes,onWholeHashes:onHashes,lifecycle:{id,stockNearUntouched:true,hidesMarkerClear:true,heldOldUntilDirty:true,farHiddenDuringNear:true,reappearsOnce:true,postRetirementPaddedUploadBytes:pad,maskedToneMarkerCount:hidden.find(x=>x.buffer==='tone').markers,restoredToneMarkerCount:restored.find(x=>x.buffer==='tone').markers,physicalIdentical:true}});
 on.w.dispose();if(global.gc)global.gc();
}
writeFileSync(join(out,'whole-carrier-proof.json'),JSON.stringify({nativeInfo,scope:'native CityGround/FarView/Whole/Three 0.187 CPU BatchedMesh, mock WebGPU queue only. No GPU timing or live gameplay.',physicalBefore:before,physicalAfter:physical(),tiers:all,sourceHashes:currentHashes()},null,2)+'\n');
console.log(all.map(r=>({phone:r.phone,stockReservedBytes:r.stockReservedBytes,sourceTaggedCells:r.sourceTaggedCells,carrierKindBytes:r.carrierKindBytes,addedBytes:r.addedBytes,draws:r.identicalDrawSpans.draws,lifecycle:r.lifecycle})));
