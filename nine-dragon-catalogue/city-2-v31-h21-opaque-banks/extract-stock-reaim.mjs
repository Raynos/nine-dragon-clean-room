import {execFileSync} from 'node:child_process';
import {city,nativeInfo,mod,cells,showsFar} from './native.mjs';import {readFileSync,writeFileSync,appendFileSync,mkdirSync,unlinkSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const [pub,work,lensesPath]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(join(pub,'source-owner-queue.json.gz')))),shots=JSON.parse(readFileSync(lensesPath));
const {CellStream}=await mod('src/core/stream.ts');const {CARDS,settle,away}=await mod('src/zone/city/district.ts');settle(()=>true);const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));const {toGeometry}=await mod('src/page/draw.ts');
for(const s of shots){ const lensID=s.id,out=join(work,'stock-'+s.id);mkdirSync(out,{recursive:true});
const stream=new CellStream({}, {has:id=>cells.has(id)}),eye=s.eye??s.eyes,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},e={x:eye[0],y:eye[1],z:eye[2]},near=stream.wanted(h,{x:0,y:0,z:0}),risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...s.target));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const byCellRow=new Map(q.map((r,i)=>[r.cell+'|'+r.row,{...r,rankId:i}]));assert.equal(byCellRow.size,q.length);
const fn=join(out,'scene.bin');writeFileSync(fn,'');let triangles=0,vertices=0,ncells=0,taggedOwners=new Set(),gatedOwners=new Set(),sourceSeen=new Set();
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b),m=cells.make(id,b=>!accepted(b)).mesh;const g=toGeometry(m);g.computeBoundingBox();if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
 const bs=cells.solid(id).boxes.filter(accepted),labels=new Float32Array(m.pos.length/3);labels.fill(-1);
 for(let i=0;i<bs.length;i++){
  const b=bs[i],r=byCellRow.get(id+'|'+b.nth);if(!r)continue;assert.equal(String(city.city.pieces[b.piece]?.id),r.piece);sourceSeen.add(r.piece);
  if(inNear||coveredBy(b.was??b,skylineCard.covers)||risk.some(c=>coveredBy(b.was??b,c.covers))){gatedOwners.add(r.piece);continue}
  for(const f of [0,1,4,5])labels.fill(r.rankId,i*24+f*4,i*24+f*4+4);
  taggedOwners.add(r.piece);
 }
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);for(const a of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),labels,new Uint32Array(m.idx)])appendFileSync(fn,Buffer.from(a.buffer,a.byteOffset,a.byteLength));
}
const W=Number(process.env.ND2_W??960),H=Number(process.env.ND2_H??600);
writeFileSync(join(out,'camera.json'),JSON.stringify({source:nativeInfo.source,authoredSourceEye:s.authoredSourceEye,sourceOriginalTarget:s.sourceOriginalTarget,mode:s.mode,eye,hero:h,at:s.target,fov:s.fov,up:[0,1,0],W,H,triangles,vertices,cells:ncells,taggedOwners:[...taggedOwners],sourceSeenOwners:[...sourceSeen],gatedOwners:[...gatedOwners],scope:'Actual source stock base near/FAR cell projection at exact current authored source eye/hero. Same-eye reaim modifies target only. Actual source card/skyline gates suppress labels; stock CPU first-hit proof only, no live dressed district or gameplay.'},null,2)+'\n');
console.log(lensID,'tagged owners',taggedOwners.size, 'gated',gatedOwners.size, 'tris',triangles);

execFileSync(join(work,'stock-raster'),[join(out,'scene.bin'),join(out,'stock.bin'),W,H,...eye,...s.target,s.fov].map(String),{stdio:'inherit'});execFileSync('python',[join(pub,'measure-stock-reaim.py'),pub,out],{stdio:'inherit'});unlinkSync(join(out,'scene.bin'));unlinkSync(join(out,'stock.bin'));
}
