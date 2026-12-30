import {cells,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {FarArtPilot} from './v31-far-art-pilot.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),pilot=new FarArtPilot(cells,data);
const {toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts'),{FarView}=await mod('src/far/far.ts'),THREE=await import('three/webgpu');
const cameras=JSON.parse(readFileSync(join(out,'pilot-cameras.json'))),active=data.cells.filter(x=>!pilot.held.some(h=>h.cell===x.cell&&h.piece===x.piece));assert.equal(active.length,3);assert.equal(pilot.held.length,2);
const result=[];const nearAbsent=b=>!showsFar(b);
const worldPos=m=>Float32Array.from(m.pos,(x,i)=>Math.fround(x+m.at[i%3]));
function independentBounds(m){
 const a=worldPos(m),b=new THREE.Box3();for(let i=0;i<a.length;i+=3)b.expandByPoint(new THREE.Vector3(a[i],a[i+1],a[i+2]));
 const c=b.getCenter(new THREE.Vector3());let r=0;for(let i=0;i<a.length;i+=3)r=Math.max(r,c.distanceTo(new THREE.Vector3(a[i],a[i+1],a[i+2])));
 return [b,new THREE.Sphere(c,r)];
}
function expected(w,m){
 const [box,ball]=independentBounds(m),got=w.mesh.getBoundingBoxAt(0,new THREE.Box3()),gb=w.mesh.getBoundingSphereAt(0,new THREE.Sphere());assert.deepEqual(got,box);assert.deepEqual(gb.center,ball.center);assert(Math.abs(gb.radius-ball.radius)<1e-8);
 return {box,ball};
}
function view(w,c,box,ball,visible=true){
 c.updateMatrixWorld();c.updateProjectionMatrix();
 const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),c.coordinateSystem,c.reversedDepth);
 const insideBox=f.intersectsBox(box),insideBall=f.intersectsSphere(ball);
 w.mesh._updateDrawParameters(c);assert.equal(w.mesh.draws,visible&&insideBox&&insideBall?1:0);
 return {insideBox,insideBall,draw:w.mesh.draws};
}
function sweeps(w,m,phase){
 const {box,ball}=expected(w,m),c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),r=[];
 const width=Math.max(.3,Math.min(4,size.x/9,size.y/9)); const shifts=[-2,-.2,-.02,0,.02,.2,2];
 for(const coord of [THREE.WebGLCoordinateSystem,THREE.WebGPUCoordinateSystem]){
  for(const axis of ['x','y'])for(const dir of [-1,1])for(const eps of shifts){
   const o=new THREE.OrthographicCamera(-width,width,width,-width,.1,1500);o.coordinateSystem=coord;
   const p=c.clone(),lim=dir===1?box.max[axis]:box.min[axis];p[axis]=lim+dir*(width+eps);o.position.copy(p).add(new THREE.Vector3(0,0,600));o.lookAt(p);
   const x=view(w,o,box,ball); // independent parametric analytic AABB overlap, except numerical boundary epsilon=0
   if(eps!==0)assert.equal(x.insideBox,eps<0,phase+' '+axis+' '+dir+' '+eps);
   r.push({coordinateSystem:coord,axis,dir,edgeOffsetM:eps,...x});
  }
  for(const pose of cameras){const p=new THREE.PerspectiveCamera(pose.fov,1.6,.1,2400);p.coordinateSystem=coord;p.position.fromArray(pose.eye);if(pose.quat)p.quaternion.fromArray(pose.quat);else p.lookAt(new THREE.Vector3(...pose.target));r.push({sourceCamera:pose.id,coordinateSystem:coord,...view(w,p,box,ball)});}
 }
 return {phase,checks:r.length,sphereOnlyRejected:r.filter(x=>x.insideBall&&!x.insideBox&&!x.draw).length,visibleDraws:r.filter(x=>x.draw).length,box:{min:box.min.toArray(),max:box.max.toArray()},sphereRadius:ball.radius,details:r};
}
const copy=m=>({pos:m.pos.slice(),nrm:m.nrm.slice(),paint:m.paint?.slice(),idx:m.idx.slice(),at:[...m.at]});
for(const s of active){
 const id=s.cell,selected=cells.solid(id).boxes.find(b=>b.nth===s.nth&&b.piece===s.pieceIndex);assert(selected);
 const cap=pilot.most(id,nearAbsent),candidate=pilot.make(id,nearAbsent),stock=cells.make(id,nearAbsent).mesh;
 const masked=pilot.make(id,b=>nearAbsent(b)||b===selected),stockMask=cells.make(id,b=>nearAbsent(b)||b===selected).mesh;assert.deepEqual(masked,stockMask);
 const material=new THREE.MeshBasicMaterial(),w=new Whole(material,new Map([[id,cap]]),'exact current native metal cell');
 w.add(id,toGeometry(copy(stock)),stock.at);const checks=[sweeps(w,stock,'stock before retirement')];
 w.add(id,toGeometry(copy(candidate)),candidate.at);checks.push(sweeps(w,candidate,'candidate before retirement'));
 const geom=w.mesh.geometry,all=[geom.index,...Object.values(geom.attributes)],writes=[];
 const there=new Set(all);
 const chip={backend:{isWebGPUBackend:true,device:{queue:{writeBuffer:(to,at,from)=>writes.push({to,at,from:from.slice()})}},get:a=>({buffer:a})},_attributes:{has:a=>there.has(a),get:a=>({version:a.version})}};
 assert.equal(w.tick(chip),true);assert(all.every(a=>a.array.length===0));
 // All real writes go through stock Whole.sends with updated bounding box/sphere.
 function update(m,phase){writes.length=0;const g=toGeometry(copy(m));w.add(id,g,m.at);assert.equal(writes.length,all.length);
  const attrs=Object.entries(g.attributes);for(const [k,a] of attrs){const x=writes.find(x=>x.to===geom.attributes[k]);assert(x);assert.equal(x.at,0);assert.deepEqual(x.from.slice(0,a.array.length),a.array);assert(x.from.slice(a.array.length).every(v=>v===0));}
  const ix=writes.find(x=>x.to===geom.index);assert(ix);assert.deepEqual(ix.from.slice(0,g.index.array.length),g.index.array);assert(ix.from.slice(g.index.array.length).every(v=>v===0));
  checks.push(sweeps(w,m,phase));}
 update(masked,'actual current masked source after retirement');update(candidate,'candidate restored after retirement');update(stock,'stock after retirement');
 // Visibility gate should not resurrect a near or removed cell even when bounds overlap.
 const {box,ball}=expected(w,stock),center=box.getCenter(new THREE.Vector3()),p=new THREE.OrthographicCamera(-500,500,500,-500,.1,1500);p.position.copy(center).add(new THREE.Vector3(0,0,600));p.lookAt(center);
 assert.equal(view(w,p,box,ball).draw,1);w.show(id,false);assert.equal(view(w,p,box,ball,false).draw,0);w.show(id,true);assert.equal(view(w,p,box,ball).draw,1);
 // Direct exact source-only diagnostic (without unrelated boxes/land suffix). The source row itself tests
 // slim long geometry at edges; no claim this is a full displayed cell.
 const iso=pilot.make(id,b=>b!==selected);const n=s.replacement.vertices,I=s.replacement.indices,isolated={pos:iso.pos.slice(0,n*3),nrm:iso.nrm.slice(0,n*4),paint:iso.paint.slice(0,n*3),idx:iso.idx.slice(0,I),at:iso.at};
 assert(isolated.idx.every(x=>x<n));update(isolated,'actual candidate source fragment isolated after retirement');update(candidate,'full cell restored after isolated diagnostic');w.dispose();material.dispose();
 result.push({piece:s.piece,cell:id,cap,stockVertices:stock.pos.length/3,artVertices:candidate.pos.length/3,maskedVertices:masked.pos.length/3,retiredAttributeArrays:all.length,writeBufferPayloadExact:true,nearHiddenNoDraw:true,checks});
}
const totals={checks:result.reduce((a,b)=>a+b.checks.reduce((c,d)=>c+d.checks,0),0),sphereOnlyRejected:result.reduce((a,b)=>a+b.checks.reduce((c,d)=>c+d.sphereOnlyRejected,0),0),sourcePieces:active.length,heldSplitFragments:pilot.held.length};assert(totals.sphereOnlyRejected>0);
writeFileSync(join(out,'culling-retirement-regression.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),totals,result,scope:'CPU current Whole actual draw parameter function, independently measured real native geometry AABB and bounding sphere; mock uploaded byte sink exercises real post-retirement write path, not actual GPU upload or game rendering. Isolated source fragment negative control explicitly omits unrelated source/land.'},null,2)+'\n');console.log(totals);
