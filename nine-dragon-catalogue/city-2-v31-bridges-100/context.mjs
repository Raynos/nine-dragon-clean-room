import assert from 'node:assert/strict';
import {writeFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cells,city,showsFar,mod,nativeInfo,currentHashes,gitRead} from './native-route.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const text=gitRead('tools/media/shots/golden.js').toString();assert.match(text,/\[-55, 150, 60\], \[-40, 140, -120\], \{ fov: 54/);
const eye=[-55,150,60],targets=new Set(['376','377','378']);
const lens=[{name:'wide',eye,at:[-40,140,-120],fov:54},{name:'detail',eye,at:[-82.27,88.0,-59.79],fov:18}];
const out=process.argv[4],stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted({x:eye[0],y:eye[1]-3,z:eye[2]},{x:0,y:0,z:0});
const frustums=lens.map(s=>{const cam=new THREE.PerspectiveCamera(s.fov,1220/760,.1,2400);cam.position.fromArray(s.eye);cam.lookAt(new THREE.Vector3(...s.at));cam.updateMatrixWorld(true);return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))});
const isTarget=b=>Number.isInteger(b.piece)&&targets.has(String(city.city.pieces[b.piece]?.id))&&String(city.city.pieces[b.piece]?.g)==='100';
const all=join(out,'context.bin');writeFileSync(all,'');let excluded=[],vertices=0,triangles=0,ncells=0;
for(const id of cells.ids){
 const isNear=near.has(id),b0=cells.solid(id).boxes.filter(b=>isNear||showsFar(b));
 for(const b of b0.filter(isTarget))excluded.push({piece:city.city.pieces[b.piece].id,cell:id,row:b.nth,center:[b.x,b.y,b.z]});
 const m=cells.make(id,b=>isTarget(b)||(!isNear&&!showsFar(b))).mesh,g=toGeometry(m);g.computeBoundingBox();
 if(!frustums.some(f=>f.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at))))){g.dispose();continue}g.dispose();
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];vertices+=pos.length/3;triangles+=m.idx.length/3;ncells++;
 const h=new Uint32Array([pos.length/3,m.idx.length]);for(const arr of [h,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx)])appendFileSync(all,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
assert.equal(excluded.length,3);assert.deepEqual(excluded.map(a=>a.row).sort(),[235238,235239,235240]);
writeFileSync(join(out,'context-receipt.json'),JSON.stringify({nativeInfo,lens,excludedSourceRows:excluded,sourceNativeCells:ncells,sourceNativeContextTriangles:triangles,sourceNativeContextVertices:vertices,palette:city.palette,sourceHashes:currentHashes(),scope:'Exact current source Cells.make, union of two frustum-intersecting cells, CellStream.wanted near admission and far stock filter, original terrain and native standing roofs. Only three precise target rows omitted, reinserted separately for each arm. No dressed district, production shader, actor, occupancy or live rendering.'},null,2)+'\n');
console.log('native exact context',ncells,vertices,triangles,excluded)
