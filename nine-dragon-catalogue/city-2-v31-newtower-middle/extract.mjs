import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';import {gzipSync,gunzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs';
const [pub,out,queuePath,cameraPath]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(queuePath))),wanted=q.rows.filter(r=>r.center[1]>=325&&r.center[1]<400);
assert.equal(wanted.length,210);const byKey=new Map(wanted.map(r=>[r.key,r])),sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,hash,washOf,wakes}=await mod('src/fronts/plain.ts');
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const cam0=JSON.parse(readFileSync(cameraPath)).source;const eye=cam0.eye,at=cam0.at,hero=cam0.hero,fov=cam0.source.fov;
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0});
const targets=[],matched=new Set(),ids=new Map();
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const k=sig(cell,b),q=byKey.get(k);if(!q)continue;assert(!matched.has(k));matched.add(k);
 assert(!near.has(cell)&&showsFar(b)&&showsFar(b,THIN_PHONE));assert.equal(city.city.pieces[b.piece].id,q.piece);
 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(m.paint.length,72);
 let meshHash=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])meshHash.update(Buffer.from(t.buffer));const digest=meshHash.digest('hex');
 const phase=(b.paint.as-64)/12,tall=3,angle=Math.atan2(b.x-120,b.z-140);
 for(const face of [0,1,4,5]){
  const vi=[0,1,2,3].map(i=>i+face*4),faceCoord=vi.map(i=>m.paint[i*3+1]),own=m.paint[vi[0]*3+2],coords=[Math.min(...faceCoord),Math.max(...faceCoord)],facePos=vi.map(i=>Array.from(m.pos.slice(i*3,i*3+3))),normal=Array.from(m.nrm.slice(vi[0]*4,vi[0]*4+3)).map(v=>v/127);
  assert(coords[1]>coords[0]);const bays=[];const first=Math.floor((b.y-b.hy)/tall-phase),last=Math.floor((b.y+b.hy)/tall-phase);
  for(let j=first;j<=last;j++)for(let i=coords[0];i<coords[1];i++){
   const y=(j+phase)*tall,T=thrown(i,j,own,y),H=hash(Math.floor((i+Math.floor(Math.fround(own*Math.fround(1.7))))/4)*13+Math.floor((j+own*3)/7)*71+own*29+1700);const behind=wakes(T,99,H,j,true);
   bays.push({i,j,...T,behind,base:washOf(H,y,city.palette[b.paint.tint],true)});
  }
  const id=targets.length;ids.set(k+'|'+face,id);targets.push({...q,activePieceIndex:q.pieceIndex,face,angle,normal,facePos,faceCoord,coords,own,bays,phase,tall,meshHash:digest});
 }
}
assert.equal(matched.size,210);assert.equal(targets.length,840);
gitRead('src/zone/city/fronts/878defec.fronts');
const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b),m=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(m);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));if(!frustum.intersectsBox(bbox)){g.dispose();continue}g.dispose();
 const bs=cells.solid(id).boxes.filter(accepted),owners=new Float32Array(m.pos.length/3);owners.fill(-1);
 for(let i=0;i<bs.length;i++){const b=bs[i],k=sig(id,b);if(!byKey.has(k))continue;for(const f of [0,1,4,5]){const j=ids.get(k+'|'+f);assert(j!==undefined);owners.fill(j,i*24+f*4,i*24+f*4+4);}}
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),owners,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
const receipt={source:nativeInfo,sourceFaces:targets.length,uniquePieces:matched.size,sourceBlobHashes:currentHashes(),exactQueueSource:'prior exact owner signature all 210 reverified current',scope:'All four vertical faces on exact current middle New Tower housing block rows; all desktop and phone far eligible.'};
writeFileSync(join(pub,'native-faces-all.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
const rec={source:cam0.id,eye,at,fov,aspect:1.6,W:1280,H:800,triangles,vertices,cells:ncells,scope:'Stock source far admission and exact previously settled source lens. CPU only.'};
writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log('verified',matched.size,targets.length,rec);
