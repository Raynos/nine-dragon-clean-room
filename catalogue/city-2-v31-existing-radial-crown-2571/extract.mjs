import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs';
const [pub,out,queueFile,lensesPath,mode='faces',lensName='golden/mills']=process.argv.slice(4);
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf,wakes}=await mod('src/fronts/plain.ts');
const q=JSON.parse(gunzipSync(readFileSync(queueFile))),targets=[];const matched=new Set();
const source=new Map(q.map(r=>[JSON.stringify([r.cell,r.row,r.pieceIndex,...r.center,...r.half,r.rot??null,r.paint??null,r.was??null]),r]));
assert.equal(source.size,q.length);
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const byKeys=new Map(), stockCells=new Map(); const {cellMid}=await mod('src/core/space.ts');
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece],key=sig(cell,b),r=source.get(key);
 if(!r)continue;
 assert.equal(p.id,r.piece);assert(['2571'].includes(String(p.g)));assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.was&&!b.hull&&!b.inside&&!b.near&&!b.since);
 matched.add(key);
 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(m.pos.length,72);
 const mid=cellMid(cell),origin=[mid.x,mid.y,mid.z],mc=joinMesh([b],undefined,origin),world=mc.pos.slice();for(let i=0;i<world.length;i++)world[i]+=origin[i%3];
 if(!stockCells.has(cell)){const accepted=cells.solid(cell).boxes.filter(b=>showsFar(b));stockCells.set(cell,{mesh:cells.make(cell,b=>!showsFar(b)).mesh,index:new Map(accepted.map((b,i)=>[sig(cell,b),i]))});}
 const cm=stockCells.get(cell),ix=cm.index.get(key);assert(Number.isInteger(ix));assert.deepEqual(Array.from(mc.pos),Array.from(cm.mesh.pos.slice(ix*72,ix*72+72)));assert.deepEqual(Array.from(mc.nrm),Array.from(cm.mesh.nrm.slice(ix*96,ix*96+96)));assert.deepEqual(Array.from(mc.paint),Array.from(cm.mesh.paint.slice(ix*72,ix*72+72)));
 const hc=createHash('sha256');for(const t of [mc.pos,mc.nrm,mc.idx,mc.paint])hc.update(Buffer.from(t.buffer));const cellMeshHash=hc.digest('hex');
 const hash=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])hash.update(Buffer.from(t.buffer));const meshHash=hash.digest('hex');
 const eye=[-2.85676,256.35975,119.03657],R=Math.hypot(b.x-eye[0],b.z-eye[2]),radial=[(eye[0]-b.x)/R,0,(eye[2]-b.z)/R];
 // Include outward front and all side faces with possible side exposure; inward face is intentionally never modified.
 for(const face of [0,1,4,5]){
 const ids=[0,1,2,3].map(i=>i+face*4),faceCoord=ids.map(i=>m.paint[i*3+1]),coords=[Math.min(...faceCoord),Math.max(...faceCoord)],own=m.paint[ids[0]*3+2],facePos=ids.map(i=>Array.from(world.slice(3*i,3*i+3))),faceLocalPos=ids.map(i=>Array.from(mc.pos.slice(3*i,3*i+3))),normal=Array.from(m.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127);
 const rd=normal.reduce((a,x,i)=>a+x*radial[i],0);
 const radialTower=[b.x-149.2,0,b.z+123.769];const mag=Math.hypot(radialTower[0],radialTower[2]);const outward=mag>1?normal.reduce((a,x,i)=>a+x*radialTower[i]/mag,0):1;
 if(coords[1]<=coords[0]||((r.family==='radial'||r.family==='metal')&&outward<.50))continue;
 const housing=b.paint.as>=64,tall=b.paint.as===80?3.2:3,phase=b.paint.as===80?0:housing?(b.paint.as-64)/12:0,bays=[];
 if(housing)for(let j=Math.floor((b.y-b.hy)/tall-phase);j<=Math.floor((b.y+b.hy)/tall-phase);j++)for(let i=coords[0];i<coords[1];i++){
   let t=thrown(i,j,own,(j+phase)*tall); t.behind=wakes(t,99,0,j,b.paint.as!==80);
   bays.push({i,j,...t,base:washOf(.5,(j+phase)*tall,city.palette[b.paint.tint],b.paint.as!==80)});
 }
 const id=targets.length;targets.push({id,piece:p.id,row:b.nth,activePieceIndex:b.piece,group:p.g,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},kind:r.kind,family:r.family,angle:Math.atan2(radial[0],radial[2]),normal,face,facePos,faceLocalPos,origin,faceCoord,coords,own,paint:b.paint,meshHash,cellMeshHash,bays,radialDot:rd,phase,tall});
 byKeys.set([key,face].join('|'),id);
 }
}
assert.equal(matched.size,q.length);
if(mode==='faces'){
 const hashes=currentHashes();
 const receipt={source:nativeInfo,queueOwners:q.length,uniquePieces:new Set(targets.map(r=>r.piece)).size,sourceFaces:targets.length,actualCellCornerExact:targets.length,sourceCellsVerified:stockCells.size,sourceBlobHashes:hashes,scope:'Exact selected source group 2571 OBB signatures, radial outward ring edges and solid pillar/core upright faces. Exact current far+phone eligible, no cuts/hulls.'};
 writeFileSync(join(pub,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 console.log(receipt.sourceFaces,receipt.uniquePieces);process.exit(0);
}
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const shots=JSON.parse(readFileSync(lensesPath)),shot=shots.find(s=>s.id===lensName);assert(shot);
const eye=shot.eye??shot.eyes,at=shot.target,hero=shot.hero??shot.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},fov=shot.fov;
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0});const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);if(shot.quat)cam.quaternion.fromArray(shot.quat);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const {CARDS,settle,away}=await mod('src/zone/city/district.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const e={x:eye[0],y:eye[1],z:eye[2]};const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(hero,c.box))<=130);
const bad=new Map(),admission=[];for(const id of cells.ids)for(const b of cells.solid(id).boxes){const key=sig(id,b);const r=source.get(key);if(!r)continue;const covers=risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers),hold=near.has(id)||!showsFar(b)||!showsFar(b,THIN_PHONE)||covers.length||skyline;admission.push({cell:id,row:b.nth,piece:r.piece,near:near.has(id),covers,skyline,held:!!hold});if(hold)bad.set(String(r.piece),true);}
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,nearTarget=0,farTarget=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>mode==='bank'?String(city.city.pieces[b.piece]?.g)===lensName.split('-').at(-1)&&showsFar(b):inNear||showsFar(b);
 const bankBoxes=mode==='bank'?cells.solid(id).boxes.filter(accepted):null;
 if(bankBoxes&&!bankBoxes.length)continue;
 const mid=cellMid(id),m=bankBoxes?joinMesh(bankBoxes,undefined,[mid.x,mid.y,mid.z]):cells.make(id,b=>!accepted(b)).mesh;const g=toGeometry(m);g.computeBoundingBox();
 if(mode!=='bank'&&!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
 const bs=cells.solid(id).boxes.filter(accepted),ids=new Float32Array(m.pos.length/3);ids.fill(-1);
 for(let i=0;i<bs.length;i++){
   const key=sig(id,bs[i]);
   if(!source.has(key))continue;
   for(const face of [0,1,4,5]){
      const j=byKeys.get([key,face].join('|'));if(j===undefined)continue;
      if(bad.has(String(source.get(key).piece))){nearTarget++;continue}farTarget++;ids.fill(j,i*24+face*4,i*24+face*4+4);
   }
 }
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
const rec={source:shot.id,author:shot,eye,at,fov,aspect:Number(process.env.ND2_W??960)/Number(process.env.ND2_H??600),W:Number(process.env.ND2_W??960),H:Number(process.env.ND2_H??600),triangles,vertices,cells:ncells,nearTarget,farTarget,admission,wholePiecesHeld:[...bad.keys()],nativeInfo,scope:mode==='bank'?'Entire exact current desktop-FAR source-group geometry including all held owners, all original position/paint; prior archive eye re-aimed, unrelated city omitted. Isolated model QA, not full scene or gameplay.':(shot.id.startsWith('archive/')?'Prior recorded actual camera quaternion/eye':'Previous camera eye re-aimed for inspection')+' + current native far/near cell admission; isolated CPU base mesh projection, not live gameplay/dynamic dressing.'};writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log(rec);
