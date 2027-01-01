import {cells,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {FarArtPilot} from './v31-far-art-pilot.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),pilot=new FarArtPilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole,inOrder}=await mod('src/draw/whole.ts'),{FarView}=await mod('src/far/far.ts'),THREE=await import('three/webgpu');
const active=data.cells.filter(x=>!pilot.held.some(h=>h.cell===x.cell&&h.piece===x.piece)),ids=inOrder(active.map(s=>s.cell));
const by=new Map(active.map(x=>[x.cell,cells.solid(x.cell).boxes.find(b=>b.nth===x.nth&&b.piece===x.pieceIndex)]));assert(by.size===3&&[...by.values()].every(Boolean));
const hidden=new Set(),absent=b=>!showsFar(b)||hidden.has(b),w=new Whole(new THREE.MeshBasicMaterial(),new Map(ids.map(id=>[id,pilot.most(id,b=>!showsFar(b))])),'current real metal cells actual FarView');
const made=[],calls=[],masks=[];const logs=[],view=new FarView({ids,all:true,make:id=>{const m=pilot.make(id,absent);if(hidden.has(by.get(id)))assert.deepEqual(m,cells.make(id,absent).mesh);made.push({id,verts:m.pos.length/3,idx:m.idx.length});return m;}},{add:(id,m)=>{w.add(id,toGeometry(m),m.at);calls.push(['add',id,m.idx.length]);},remove:id=>{w.remove(id);calls.push(['remove',id]);},show:(id,on)=>{w.show(id,on);calls.push(['show',id,on]);}});
const eye={x:0,y:250,z:100};
const camera=new THREE.OrthographicCamera(-1000,1000,1000,-1000,.1,3000);camera.position.set(0,250,1500);camera.lookAt(0,250,0);camera.updateMatrixWorld();camera.updateProjectionMatrix();
function snapshot(name){w.mesh._updateDrawParameters(camera);const m=w.mesh,drawn=new Set();for(let n=0;n<m.draws;n++){const from=m._mergedDrawStarts[n]/4,to=from+m._mergedDrawCounts[n];for(let i=0;i<m.slots.length;i++){const s=m.slots[i];if(s.start>=from&&s.start+s.room<=to)drawn.add(i);}}const on=m.slots.map(s=>s.on&&!s.bare);assert.deepEqual([...drawn].sort(),on.flatMap((b,i)=>b?[i]:[]));logs.push({name,draws:m.draws,on,drawnSlots:[...drawn],farCounts:view.counts,currentBounds:m._geometryInfo.map(g=>({min:g.boundingBox?.min.toArray(),max:g.boundingBox?.max.toArray()}))});}
const mid=ids[1];view.isNear(mid,true);view.look(eye);view.look(eye);assert.equal(view.counts.made,3);assert.equal(view.counts.shown,2);snapshot('initial all loaded, middle actual cell near');
view.isNear(mid,false);assert.equal(view.counts.shown,3);snapshot('near exits, all visible');
const geom=w.mesh.geometry,all=[geom.index,...Object.values(geom.attributes)],writes=[];
const have=new Set(all),chip={backend:{isWebGPUBackend:true,device:{queue:{writeBuffer:(to,at,from)=>writes.push({to,at,length:from.length,bytes:from.byteLength})}},get:a=>({buffer:a})},_attributes:{has:a=>have.has(a),get:a=>({version:a.version})}};
assert(w.tick(chip));assert(all.every(a=>a.array.length===0));
for(const id of ids){
 const b=by.get(id),at=ids.indexOf(id);assert(b);
 // Actual runtime gone/painted/card predicate test through FarView.again(false).
 hidden.add(b);view.again(id);snapshot('immediate demolition hide '+id);assert(!w.mesh.slots[at].on);writes.length=0;
 view.look(eye);assert(w.mesh.slots[at].on);assert(writes.length===all.length);snapshot('actual mask rebuilt after retirement '+id);
 hidden.delete(b);view.again(id,true);snapshot('dirty retain prior until fill '+id);writes.length=0;
 view.look(eye);assert(writes.length===all.length);snapshot('candidate restored via dirty fill '+id);
 view.isNear(id,true);assert(!w.mesh.slots[at].on);snapshot('near cell hidden '+id);
 view.isNear(id,false);assert(w.mesh.slots[at].on);snapshot('near exit restores far '+id);
}
assert.equal(view.counts.missing,0);assert.equal(view.counts.shown,3);
writeFileSync(join(out,'farview-lifecycle-regression.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),ids,sourceOwners:active.map(x=>x.piece),snapshots:logs,meshUpdates:made,farCalls:calls,scope:'Actual FarView source lifecycle plus actual current Whole CPU cull/merged draw ranges. Mock WebGPU queue captures actual post-retirement writes, no hardware GPU/actual gameplay. masks reproduce source-gone semantics only, not live physics.'},null,2)+'\n');console.log(logs.length,'actual lifecycle snapshots',made.length,'source rebuilds');w.dispose();
