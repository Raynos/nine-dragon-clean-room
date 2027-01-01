import {cells,mod,nativeInfo,showsFar} from './native.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const [dataFile,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataFile)));assert(data.compactContext&&data.nativeInfo.source===nativeInfo.source);
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const c=data.camera,eye=c.eye,hero={x:eye[0],y:eye[1]-3,z:eye[2]},e={x:eye[0],y:eye[1],z:eye[2]},near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0});
const risks=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(e,x.box),away(hero,x.box))<=130);
const cam=new THREE.PerspectiveCamera(c.fov,1.6,c.near,2400);cam.position.fromArray(eye);if(c.quat)cam.quaternion.fromArray(c.quat);else cam.lookAt(new THREE.Vector3(...c.target));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const planned=new Map(data.rows.map(r=>[r.id,r])),seen=[],absent=b=>!showsFar(b)||risks.some(x=>coveredBy(b.was??b,x.covers))||coveredBy(b.was??b,skylineCard.covers);
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
let targetVertices=0,contextVertices=0,targetTriangles=0,contextTriangles=0,targetBytes=0,contextBytes=0;
for(const id of cells.ids){if(near.has(id))continue;const m=cells.make(id,absent).mesh;if(!m.idx.length)continue;const g=toGeometry(m);g.computeBoundingBox();const bounds=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));if(!frustum.intersectsBox(bounds)){g.dispose();continue;}g.dispose();
 const r=planned.get(id);assert(r,'unexpected current visible admitted FAR cell '+id);const h=hash(m);
 assert(h===r.stockHash&&m.pos.length/3===r.stockRoom.vertices&&m.idx.length===r.stockRoom.indices,'current independent stock shape hash mismatch '+id);
 const bytes=m.pos.byteLength+m.nrm.byteLength+(m.paint?.byteLength??0)+m.idx.byteLength;
 if(r.target){targetVertices+=m.pos.length/3;targetTriangles+=m.idx.length/3;targetBytes+=bytes;assert(r.stock&&!r.compactContext)}
 else{contextVertices+=m.pos.length/3;contextTriangles+=m.idx.length/3;contextBytes+=bytes;assert(r.compactContext&&r.stock===null&&r.mask===null)}
 seen.push({id,sourceHash:h,vertices:m.pos.length/3,triangles:m.idx.length/3,sourceBytes:bytes,target:r.target});
 if(global.gc&&seen.length%16===0)global.gc();
}
assert(planned.size===seen.length);const rec={scope:'Independent current native exact Whole City full conservative visible FAR stock context re-extraction; all 327 (or current actual) visible cells checked against compact per-cell current source stock hash/capacity and original data. No GPU/whole-city render or full context raw array package; target-only serialized masks plus compact context source receipt.',source:nativeInfo.source,camera:c,exactCells:seen.length,targetCells:seen.filter(x=>x.target).length,contextCells:seen.filter(x=>!x.target).length,targetVertices,contextVertices,targetTriangles,contextTriangles,targetBytes,contextBytes,estimatedActualGPUBytes:Math.max(targetVertices,65540)*24+targetTriangles*12+Math.max(contextVertices,65540)*20+contextTriangles*12,rows:seen};
writeFileSync(join(out,'whole-city-full-context-cpu-revalidation.json'),JSON.stringify(rec,null,2)+'\n');console.log({...rec,rows:undefined});
