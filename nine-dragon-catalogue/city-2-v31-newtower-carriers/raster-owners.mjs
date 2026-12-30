import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {execFileSync} from 'node:child_process';
import {cells,mod,showsFar,nativeInfo,city,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)});
const shots=JSON.parse(readFileSync(process.argv[4])),out=process.argv[5];const result=[];
for(const s of shots.filter(x=>['zone/hanging-village','zone/mill-roofs','golden/mills'].includes(x.id))){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]};
 const near=stream.wanted(h,{x:0,y:0,z:0});
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const scene=join(out,'scene.bin'),id0=s.id.replace('/','-');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0; const ownerRows=[null];
 for(const id of cells.ids){
  const isNear=near.has(id),m=cells.make(id,isNear?undefined:b=>!showsFar(b),!isNear).mesh,g=toGeometry(m);g.computeBoundingBox();
  if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
  const boxes=cells.solid(id).boxes.filter(b=>isNear||showsFar(b));const ids=[];for(const b of boxes){const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;ids.push(ownerRows.length);ownerRows.push([id,b.nth??null,p?.id??null,p?.g??null,p?.kind??null,b.of??null,b.paint?.as??null,b.paint?.tint??null,b.x,b.y,b.z,b.hx,b.hy,b.hz,!!b.inside,!!b.hull,!!isNear]);}const head=new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,boxes.length]);
  for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx),new Uint32Array(ids)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
 }
 const W=960,H=600,rec={id:s.id,source:s,eye,at,hero:h,W,H,triangles,vertices,cells:ncells};console.log(rec);
 const raster=execFileSync(join(out,'raster-owners'),[scene,join(out,id0+'.bin'),W,H,...eye,...at,s.fov].map(String),{encoding:'utf8'}).trim();
 unlinkSync(scene);writeFileSync(join(out,id0+'-owners.json.gz'),gzipSync(JSON.stringify(ownerRows)));result.push({...rec,raster});console.log(raster);
}
writeFileSync(join(out,'lens-manifest.json'),JSON.stringify({nativeInfo,result,sourceHashes:currentHashes()},null,2));
