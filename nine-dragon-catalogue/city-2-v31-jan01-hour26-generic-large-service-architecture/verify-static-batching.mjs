/*
 * CPU-only Three.js actual GLB matrix/material batching test. Textures are not
 * decoded, no GPU. Rebuild original position-only geometry directly from GLB
 * bytes, test source-equivalent instance matrices and untouched transparency.
 * Usage: node verify-static-batching.mjs /absolute/path/to/three.module.js
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
const rootdir=dirname(fileURLToPath(import.meta.url));
const module=pathToFileURL(process.argv[2]).href;
const THREE=await import(module);
const code=readFileSync(join(rootdir,'batch-opaque-static-instances.mjs'),'utf8').replace("from 'three';",`from '${module}';`);
const {batchOpaqueStaticInstances}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const rows=[];
for(const name of readdirSync(join(rootdir,'models')).filter(n=>n.endsWith('.glb')).sort()){
 const raw=readFileSync(join(rootdir,'models',name));const h=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+h));const b=raw.subarray(28+h);
 const mats=j.materials.map(m=>new THREE.MeshStandardMaterial({transparent:m.alphaMode==='BLEND',opacity:m.pbrMetallicRoughness.baseColorFactor?.[3]??1}));
 const meshes=j.meshes.map(me=>{const pr=me.primitives[0],a=j.accessors[pr.attributes.POSITION],v=j.bufferViews[a.bufferView],off=(v.byteOffset??0)+(a.byteOffset??0);
   const p=new Float32Array(a.count*3);for(let i=0;i<p.length;i++)p[i]=b.readFloatLE(off+4*i);
   const geom=new THREE.BufferGeometry();geom.name=me.name;geom.setAttribute('position',new THREE.BufferAttribute(p,3));return {geom,mat:mats[pr.material]};});
 const r=new THREE.Group();r.position.set(3,-1,2);r.rotation.set(.2,.3,-.1);r.scale.set(1,1,1);
 const expected=new Map(),transparent=[];
 for(const node of j.nodes){const {geom,mat}=meshes[node.mesh];const ob=new THREE.Mesh(geom,mat);ob.matrixAutoUpdate=false;ob.matrix.fromArray(node.matrix);r.add(ob);
   if(mat.transparent)transparent.push({ob,m:ob.matrix.clone()});
   const key=geom.uuid+'|'+mat.uuid;let a=expected.get(key);if(!a)expected.set(key,a=[]);a.push(ob.matrix.clone());}
 const stats=batchOpaqueStaticInstances(r);
 for(const {ob,m} of transparent){assert.equal(ob.parent,r);assert.deepEqual(ob.matrix.elements,m.elements);}
 let maxElementDelta=0,count=0,actualObjects=0;
 const observed=new Map();
 for(const ob of r.children){if(!ob.isMesh)continue;actualObjects++;const key=ob.geometry.uuid+'|'+ob.material.uuid;let a=observed.get(key);if(!a)observed.set(key,a=[]);
  if(ob.isInstancedMesh){for(let i=0;i<ob.count;i++){const m=new THREE.Matrix4();ob.getMatrixAt(i,m);a.push(m);count++;}}
  else{a.push(ob.matrix.clone());count++;}}
 assert.equal(count,j.nodes.length);assert.equal(expected.size,observed.size);
 // Within-group original traversal/instance order is preserved by the helper.
 for(const [key,es]of expected){const os=observed.get(key);assert.equal(os.length,es.length);for(let i=0;i<es.length;i++)for(let z=0;z<16;z++)maxElementDelta=Math.max(maxElementDelta,Math.abs(es[i].elements[z]-os[i].elements[z]));}
 assert(maxElementDelta<2e-6,`Matrix float32 mismatch ${name} ${maxElementDelta}`);
 assert(actualObjects===j.nodes.length-stats.removedMeshObjects+stats.newInstancedMeshes);
 rows.push({model:name,originalActualGLBNodes:j.nodes.length,actualSceneMeshObjectsAfterCPUHelper:actualObjects,originalTransparentObjectsPreservedExact:transparent.length,actualTransformCountPreserved:count,maxLocalMatrixElementDifferenceFromOriginal:maxElementDelta,stats});
}
const receipt={scope:'Actual GLB position buffers and node matrices loaded into Three.js CPU objects; generic opaque static instance helper executed, per-mesh ordering and all original matrix instances checked, original transparent objects preserved exactly. Textures not decoded and no GPU/render/gameplay/performance claim.',threeRevision:THREE.REVISION,models:rows};
writeFileSync(join(rootdir,'generic-static-batching-feasibility.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
