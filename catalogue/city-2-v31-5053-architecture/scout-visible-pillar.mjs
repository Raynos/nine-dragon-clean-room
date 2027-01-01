import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cells,mod,showsFar,nativeInfo,city} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted({x:70,y:287,z:60},{x:0,y:0,z:0}),cam=new THREE.PerspectiveCamera(54,1.6,.1,2400);cam.position.fromArray([70,290,60]);cam.lookAt(new THREE.Vector3(0,270,-120));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),ray=new THREE.Raycaster(),p=new THREE.Vector3(),tests=[];
// Match actual full source render frame. Center pillar dominating the bridge vista.
for(let i=552;i<755;i+=24)for(let j=170;j<442;j+=24)tests.push({pixel:[i,j],hit:null});
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b), stock=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(stock);g.computeBoundingBox(); const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...stock.at));if(!frustum.intersectsBox(bbox)){g.dispose();continue;}
 const mesh=new THREE.Mesh(g,mat);mesh.position.fromArray(stock.at);mesh.updateMatrixWorld(); const bs=cells.solid(id).boxes.filter(accepted);
 for(const t of tests){
  ray.setFromCamera(new THREE.Vector2((t.pixel[0]+.5)*2/1280-1,1-(t.pixel[1]+.5)*2/800),cam);
  if(!ray.ray.intersectBox(bbox,p))continue;const hit=ray.intersectObject(mesh)[0];if(!hit||t.hit?.distance<=hit.distance)continue;const b=bs[Math.floor(hit.face.a/24)],owner=city.city.pieces[b?.piece];
  t.hit={distance:hit.distance,point:hit.point.toArray(),normal:hit.face.normal.toArray(),row:b?.nth??null,piece:owner?.id??null,group:owner?.g??null,kind:owner?.kind??null,paint:b?.paint??null,center:b?[b.x,b.y,b.z]:null,half:b?[b.hx,b.hy,b.hz]:null,cell:id,near:inNear};
 }
 g.dispose();
}
const m=new Map();for(const t of tests)if(t.hit){const h=t.hit,k=[h.cell,h.row,h.piece].join('|'),r=m.get(k)??{count:0,...h};r.count++;m.set(k,r)}
const ranked=[...m.values()].sort((a,b)=>b.count-a.count),rec={source:nativeInfo,scope:'Source-native first-hit on 108 source-lens samples deliberately focused on the huge visible center pillar in golden/train-bridge. This is an exact source ray measurement, not live game admission/rendering. Source packed geometry may omit district dress/cover meshes.',totalSamples:tests.length,positiveSamples:tests.filter(t=>t.hit).length,ranked,tests};
writeFileSync(join(process.argv[4],'next-pillar-target.json'),JSON.stringify(rec,null,2)+'\n');console.log(ranked.slice(0,10))
