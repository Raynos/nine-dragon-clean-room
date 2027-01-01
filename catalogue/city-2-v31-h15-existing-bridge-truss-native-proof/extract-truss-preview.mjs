import {cells,city,mod,nativeInfo,currentHashes,showsFar,gitRead} from './native.mjs';
import {H15TrussPilot} from './opaque-deck-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const THREE=await import('three/webgpu');
const [dataPath,out,cameraPath]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataPath)));
const allPilot=new H15TrussPilot(cells,data);assert.equal(allPilot.accepted,38);assert.equal(allPilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const shots=JSON.parse(readFileSync(cameraPath)),shot=shots.find(x=>x.id==='golden/bridges'),inspect=shots.find(x=>x.id==='inspection/rail-x-chevron-truss'),king=shots.find(x=>x.id==='inspection/kingpost-native-truss');assert(shot&&inspect&&king);
const stream=new CellStream({}, {has:id=>cells.has(id)});
const shotGuard=s=>{const e={x:s.eye[0],y:s.eye[1],z:s.eye[2]},h=s.hero??s.feet??{x:e.x,y:e.y-3,z:e.z};return {id:s.id,near:stream.wanted(h,{x:0,y:0,z:0}),risk:CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130)}};
const guards=[shot,inspect,king].map(shotGuard);
const chosen=data.cells.filter(s=>['2778','485'].includes(s.piece));assert.equal(chosen.length,2);const held=[];
const safe=chosen.filter(s=>{
 const b=cells.solid(s.cell).boxes.find(b=>b.piece===s.pieceIndex&&b.nth===s.nth);assert(b);
 const violations=guards.flatMap(g=>{const covers=g.risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);return g.near.has(s.cell)||covers.length||skyline?[{shot:g.id,near:g.near.has(s.cell),covers,skyline}]:[]});
 if(violations.length){held.push({piece:s.piece,cell:s.cell,violations});return false}return true;
});
const pilot=new H15TrussPilot(cells,{...data,cells:safe});assert.equal(pilot.accepted,2,JSON.stringify(held));
const notNear=id=>!guards.some(g=>g.near.has(id));const absent=b=>!showsFar(b);
const frustum=s=>{const camera=new THREE.PerspectiveCamera(s.fov,1.6,.2,2400);camera.position.fromArray(s.eye);camera.up.fromArray(s.up??[0,1,0]);camera.lookAt(new THREE.Vector3(...s.target));camera.updateMatrixWorld();return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));};
const around=(c,r)=>{const xyz=c.split(',').map(Number);return cells.ids.filter(id=>id.split(',').map(Number).reduce((n,v,i)=>n+Math.abs(v-xyz[i]),0)<=r)};
const want=new Set(safe.map(s=>s.cell)),selection=[];
for(const target of safe){const s=target.piece==='485'?inspect:king,f=frustum(s);
 const context=[];for(const id of around(target.cell,2)){if(id===target.cell||!notNear(id))continue;const mesh=cells.make(id,absent).mesh;if(!mesh.idx.length)continue;const g=toGeometry(mesh);g.computeBoundingBox();const b=g.boundingBox.clone().translate(new THREE.Vector3(...mesh.at));const visible=f.intersectsBox(b);g.dispose();if(!visible)continue;const closeness=id.split(',').map(Number).reduce((n,v,i)=>n+Math.abs(v-target.cell.split(',').map(Number)[i]),0);
 context.push({id,closeness,triangles:mesh.idx.length/3});}
 // Strong, source-near context and occlusion for each target, not a new city.
 context.sort((a,b)=>a.closeness-b.closeness||b.triangles-a.triangles||a.id.localeCompare(b.id));
 const relevant=context.slice(0,8);for(const x of relevant)want.add(x.id);selection.push({piece:target.piece,camera:s.id,selectedContext:relevant,frustumCandidateCells:context.length});
}
const ids=inOrder([...want]);assert(ids.every(notNear));
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const stock=cells.make(id,absent).mesh,candidate=pilot.make(id,absent),stockRoom=cells.most(id,absent),capacity=pilot.most(id,absent);
 if(!stock.idx.length)continue;const a=toGeometry(stock),b=toGeometry(candidate);assert.equal(a.attributes.position.count,stock.pos.length/3);assert.equal(b.attributes.position.count,candidate.pos.length/3);
 assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);
 const stockHash=hash(stock),candidateHash=hash(candidate);rows.push({id,stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});a.dispose();b.dispose();
}
assert.equal(rows.filter(r=>r.changed).length,2);
for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/draw.ts','src/draw/whole.ts','src/draw/indexed.ts','src/draw/shared.ts'])gitRead(f);
const cam=(s,scope)=>({id:s.id,eye:s.eye,target:s.target,fov:s.fov,up:s.up??[0,1,0],scope});
const camera=cam(shot,'Exact authored golden/bridges fixed source eye/target/FOV; only selected FAR source cells, no full city/district dressing.');
const inspection=cam(inspect,'Exact same golden/bridges source eye held, re-aimed and narrowed toward actual rail X-chevron truss.');
const kingpost=cam(king,'Native settled Tea Hill source eye/hero held, re-aimed/narrowed toward actual existing kingpost transfer lattice.');
const hashes=currentHashes(),field={nativeInfo,sourceHashes:hashes,camera,inspection,kingpost,palette:city.palette,rows,accepted:pilot.accepted,held:[...held,...pilot.held]};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:9}));
const receipt={nativeInfo,sourceHashes:hashes,camera,inspection,kingpost,accepted:pilot.accepted,held:[...held,...pilot.held],selection,selectedNativeOwners:safe.map(s=>({piece:s.piece,cell:s.cell,sourceGroup:s.sourceGroup,design:s.design,nativeMeshHash:s.nativeHash})),rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Current pinned exact source native H15TrussPilot.most capacity and Cells.make stock/candidate, source-authorized FAR truss candidate owners and selected adjacent stock cells. Both candidates and all shown context cells are FAR for all three camera lens poses; conservative near/active-cover owner holds. No full game/district dressing.'};
writeFileSync(join(out,'whole-preview-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({...receipt,sourceHashes:undefined,rows:receipt.rows.map(r=>({id:r.id,changed:r.changed,stockTriangles:r.stockTriangles,candidateTriangles:r.candidateTriangles}))},null,2));
