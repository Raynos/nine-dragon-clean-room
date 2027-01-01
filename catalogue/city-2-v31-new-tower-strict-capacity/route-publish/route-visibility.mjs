import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {root} from '../publish/hooks.mjs';
import {cells,mod,showsFar,nativeInfo} from '../publish/native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {TowerFarRestore}=await import(pathToFileURL(join(root,'src/zone/city/tower-far.ts')).href);
const {strictData}=await import(pathToFileURL(join(root,'src/zone/city/strict-data.ts')).href);
const {EVERY,spread,inside}=await mod('src/zone/city/district.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)}), material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), tower=new TowerFarRestore(cells,false);
const vec=x=>new THREE.Vector3(...x), distance=(p,b)=>Math.hypot(...['x','y','z'].map((k,i)=>Math.max(b.min[k]-p[i],p[i]-b.max[k],0)));
const route=JSON.parse(readFileSync(process.argv[4])).filter(x=>['zone/hanging-village','zone/mill-roofs','golden/mills'].includes(x.id)), results=[];
const qmap=new Map();for(const r of strictData){const q=qmap.get(r.cell)??[];q.push(r);qmap.set(r.cell,q);}
for(const s of route){
 const pos=s.eyes,at=s.target,hero=[s.feet.x,s.feet.y,s.feet.z],near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.copy(vec(pos));cam.lookAt(vec(at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const covered=s=>skylineCard.covers.some(b=>inside(spread(s),b))||EVERY.filter(c=>c.id!=='skyline'&&c.covers&&c.open&&!c.story&&distance(hero,c.box)<=130).some(c=>c.covers.some(b=>inside(spread(s),b)));
 const all=[],ranges=new Map();
 for(const id of cells.ids){
  const isNear=near.has(id),stock=cells.make(id,isNear?undefined:b=>!showsFar(b)).mesh,m=isNear?stock:tower.append(id,stock,b=>!covered(b));
  const g=toGeometry(m);g.computeBoundingBox();g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material);
  mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);const bounds=g.boundingBox.clone().translate(mesh.position);
  if(frustum.intersectsBox(bounds)) {
    all.push({id,mesh,bounds,isNear,stockTris:stock.idx.length/3,totalTris:m.idx.length/3});
    let start=stock.idx.length/3;
    if(!isNear)for(const r of qmap.get(id)??[]){
      const b=cells.solid(id).boxes.find(b=>b.nth===r.row&&b.near&&Math.abs(b.x-r.center[0])<1e-6&&Math.abs(b.y-r.center[1])<1e-6&&Math.abs(b.z-r.center[2])<1e-6);
      if(b&&!covered(b)){ranges.set(r,[start,start+r.far.indices/3]);start+=r.far.indices/3;}
    }
    if(start!==m.idx.length/3)throw Error('candidate exact face range mismatch '+id);
  }
 }
 const ray=new THREE.Raycaster(),pt=new THREE.Vector3(),origin=vec(pos);let tested=0,hitSamples=0,visibleSegments=0,outOfFrame=0,occludedSegments=0,nearSegments=0,coverHeld=0;
 const details=[];
 for(const r of strictData){
  if(near.has(r.cell)){nearSegments++;continue;}
  const row=cells.solid(r.cell).boxes.find(b=>b.nth===r.row&&b.near&&Math.abs(b.x-r.center[0])<1e-6&&Math.abs(b.y-r.center[1])<1e-6&&Math.abs(b.z-r.center[2])<1e-6);
  if(!row||covered(row)){coverHeld++;continue;}
  const d=r.far,p=new Float32Array(Uint8Array.from(atob(d.pos),c=>c.charCodeAt(0)).buffer),ix=new Uint32Array(Uint8Array.from(atob(d.idx),c=>c.charCodeAt(0)).buffer);
  const atv=vec(r.at);const arr=[];
  for(let j=0;j<ix.length;j+=3){
   const v=ix.subarray(j,j+3),a=vec(Array.from(p.subarray(3*v[0],3*v[0]+3))).add(atv),b=vec(Array.from(p.subarray(3*v[1],3*v[1]+3))).add(atv),c=vec(Array.from(p.subarray(3*v[2],3*v[2]+3))).add(atv);
   const center=a.clone().add(b).add(c).multiplyScalar(1/3),proj=center.clone().project(cam);
   if(Math.abs(proj.x)>1||Math.abs(proj.y)>1||Math.abs(proj.z)>1)continue;
   const n=b.clone().sub(a).cross(c.clone().sub(a));const front=n.dot(origin.clone().sub(center));if(front<=0)continue;
   const aa=a.clone().project(cam),bb=b.clone().project(cam),cc=c.clone().project(cam);
   const area=Math.abs((bb.x-aa.x)*(cc.y-aa.y)-(bb.y-aa.y)*(cc.x-aa.x))/2;
   arr.push({center,proj,area});
  }
  if(!arr.length){outOfFrame++;continue;}
  arr.sort((a,b)=>b.area-a.area);
  let success=0;
  for(const q of arr.slice(0,4)){
   tested++;const dist=origin.distanceTo(q.center);ray.set(origin,q.center.clone().sub(origin).normalize());ray.near=.1;ray.far=dist+.05;
   let first=null,picked=null;
   for(const t of all){const hit=ray.ray.intersectBox(t.bounds,pt);if(!hit||(!t.bounds.containsPoint(origin)&&origin.distanceTo(hit)>(first?.distance??ray.far)))continue;
    const a=ray.intersectObject(t.mesh)[0];if(a&&(!first||a.distance<first.distance)){first=a;picked=t;}}
   if(first&&picked?.id===r.cell&&!picked.isNear&&ranges.has(r)&&first.faceIndex>=ranges.get(r)[0]&&first.faceIndex<ranges.get(r)[1]&&Math.abs(first.distance-dist)<.05){success++;hitSamples++;}
  }
  if(success)visibleSegments++;else occludedSegments++;
  details.push({row:r.row,cell:r.cell,samples:Math.min(4,arr.length),positive:success,largestProjectedArea:arr[0].area});
 }
 const rec={id:s.id,eyes:pos,target:at,hero,fov:s.fov,sourceFrustumCells:all.length,tested,hitSamples,visibleSegments,outOfFrame,occludedSegments,nearSegments,coverHeld,details};
 results.push(rec);console.log(s.id,JSON.stringify({...rec,details:undefined}));for(const t of all)t.mesh.geometry.dispose();
}
writeFileSync(process.argv[5],JSON.stringify({...nativeInfo,scope:'Desktop emitted strict triangle centroid rays, up to four largest front-facing projected triangles per segment; actual native Cells stock near/far geometry + emitted strict arrays, stock local route SpringCamera. Covers conservatively held. No dressed props, shader, gameplay, or live GPU.',results},null,2)+'\n');
