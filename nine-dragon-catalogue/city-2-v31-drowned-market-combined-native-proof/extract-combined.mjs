import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from './native.mjs';
const [pub,out,WP,OP,lensesPath,mode,lensName]=process.argv.slice(4);
const gz=p=>JSON.parse(gunzipSync(readFileSync(p)));
const WQ=gz(join(WP,'source-owner-queue.json.gz')),WF=gz(join(WP,'native-faces.json.gz')).targets,OPL=gz(join(OP,'placements.json.gz'));
assert.equal(WQ.length,119);assert.equal(OPL.length,91);
const key=(cell,row,piece)=>[cell,row,String(piece)].join('|');
const wKeys=new Map(WQ.map(r=>[key(r.cell,r.row,r.piece),r])),oKeys=new Map(OPL.map((r,i)=>[key(r.cell,r.row,r.piece),{...r,id:1000+i}]));
assert.equal(wKeys.size,WQ.length);assert.equal(oKeys.size,OPL.length);assert(![...wKeys.keys()].some(k=>oKeys.has(k)));
assert(!WQ.some(r=>OPL.some(o=>String(r.piece)===String(o.piece))));
const wFace=new Map(WF.map(r=>[key(r.cell,r.row,r.piece)+'|'+r.face,r.id]));assert.equal(wFace.size,476);
const {joinMesh}=await mod('src/page/cells.ts'),{cellMid}=await mod('src/core/space.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js'))),{toGeometry}=await mod('src/page/draw.ts');
const {CellStream}=await mod('src/core/stream.ts'),stream=new CellStream({}, {has:id=>cells.has(id)});
const shots=JSON.parse(readFileSync(lensesPath)),shot=shots.find(s=>s.id===lensName);assert(shot);
const eye=shot.eye??shot.eyes,at=shot.target,hero=shot.hero??shot.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},fov=shot.fov;
const near=stream.wanted(hero,{x:0,y:0,z:0}),e={x:eye[0],y:eye[1],z:eye[2]},risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(hero,c.box))<=130);
const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);if(shot.quat)cam.quaternion.fromArray(shot.quat);else {if(shot.up)cam.up.fromArray(shot.up);cam.lookAt(new THREE.Vector3(...at));}cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
// Verify every selected owner exact current source. Hold all pieces with any unselected active far fragment
// or source near/card/skyline risk, across both separately assigned sets, before raster face replacement.
const selectedPiece=new Set([...WQ,...OPL].map(r=>String(r.piece))),blocked=new Map(),matched=new Set(),cellChecks=[];
const block=(piece,reason)=>{const id=String(piece),arr=blocked.get(id)??[];arr.push(reason);blocked.set(id,arr)};
function sourceKey(c,b){return key(c,b.nth,city.city.pieces[b.piece]?.id)}
for(const c of cells.ids)for(const b of cells.solid(c).boxes){
 const p=city.city.pieces[b.piece];if(!p||!selectedPiece.has(String(p.id)))continue;
 const k=sourceKey(c,b),r=wKeys.get(k)??oKeys.get(k),far=showsFar(b),phone=showsFar(b,THIN_PHONE),active=!b.was&&!b.hull&&!b.inside&&!b.near&&!b.since;
 if(!r){
  if(active&&far)block(p.id,{why:'additional active native FAR fragment not independently fit',key:k,cell:c});
  continue;
 }
 assert.equal(String(p.g),'627');assert.deepEqual(r.center,[b.x,b.y,b.z]);assert.deepEqual(r.half,[b.hx,b.hy,b.hz]);assert.deepEqual(r.rot,b.rot??null);assert.deepEqual(r.paint,b.paint);
 assert.equal(r.pieceIndex,b.piece);assert(active&&far&&phone);
 const m=joinMesh([b],undefined,[0,0,0]);const h=createHash('sha256');
 for(const t of [m.pos,m.nrm,m.idx,m.paint])h.update(Buffer.from(t.buffer,t.byteOffset,t.byteLength));
 assert.equal(h.digest('hex'),r.nativeMeshHash??r.nativeHash);
 const covers=risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);
 if(near.has(c)||covers.length||skyline)block(p.id,{why:'whole-owner dynamic conservative near/card/skyline gate',key:k,cell:c,near:near.has(c),covers,skyline});
 matched.add(k);
}
assert.equal(matched.size,WQ.length+OPL.length);
const hold=JSON.parse(readFileSync(join(pub,'combined-holds.json'))),heldIDs=new Set(hold.ids);
const scene=join(out,'scene.bin');writeFileSync(scene,'');
let tri=0,vertices=0,ncells=0,markedWorker=new Set(),markedOpaque=new Set(),opaqueSourceNativeRows=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>mode==='bank'?String(city.city.pieces[b.piece]?.g)==='627'&&showsFar(b):inNear||showsFar(b);
 const bankBoxes=mode==='bank'?cells.solid(id).boxes.filter(accepted):null;
 if(bankBoxes&&!bankBoxes.length)continue;
 const mid=cellMid(id),m=bankBoxes?joinMesh(bankBoxes,undefined,[mid.x,mid.y,mid.z]):cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(m);g.computeBoundingBox();
 if(mode!=='bank'&&!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
 const bs=cells.solid(id).boxes.filter(accepted),ids=new Float32Array(m.pos.length/3);ids.fill(-1);
 for(let i=0;i<bs.length;i++){
  const k=sourceKey(id,bs[i]),wk=wKeys.get(k),op=oKeys.get(k);if(!wk&&!op)continue;
  const b=bs[i],r=wk??op;if(blocked.has(String(r.piece)))continue;
  const local=joinMesh([b],undefined,[mid.x,mid.y,mid.z]);
  for(const [arr,j,l] of [[m.pos,72,72],[m.nrm,96,96],[m.paint,72,72]]){
   const want=j===96?local.nrm:arr===m.pos?local.pos:local.paint;
   assert.deepEqual(Buffer.from(arr.slice(i*j,i*j+l).buffer),Buffer.from(want.buffer));
  }
  const ix=m.idx.slice(i*36,i*36+36).map(x=>x-i*24);
  assert.deepEqual(Buffer.from(ix.buffer),Buffer.from(local.idx.buffer));
  if(wk){
   for(const face of [0,1,4,5]){
    const j=wFace.get(k+'|'+face);if(j===undefined)continue;
    ids.fill(j,i*24+face*4,i*24+face*4+4);markedWorker.add(j);
   }
  }else{ids.fill(op.id,i*24,i*24+24);markedOpaque.add(op.id);opaqueSourceNativeRows++;}
 }
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];tri+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
const rec={source:shot.id,up:shot.up??[0,1,0],author:shot,eye,at,fov,aspect:Number(process.env.ND2_W??960)/Number(process.env.ND2_H??600),W:Number(process.env.ND2_W??960),H:Number(process.env.ND2_H??600),triangles:tri,vertices,cells:ncells,matchedSourceOwners:matched.size,markedWorkerFaces:[...markedWorker],markedOpaqueOwners:[...markedOpaque],opaqueSourceNativeRows,wholePieceBlocked:Object.fromEntries(blocked),explicitHeldIDs:[...heldIDs],nativeInfo,sourceBlobHashes:currentHashes(),scope:mode==='bank'?'Native source bank627 geometry only with original source eye re-aimed. Whole-owner gates retained; unrelated city omitted; no live gameplay.':'Native source context and authored eye; exact whole-owner near/card/skyline gates. Offline CPU proof; not GPU or live game.'};
writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log({lens:lensName,tri,vertices,ncells,worker:markedWorker.size,opaque:markedOpaque.size,wholeHeld:blocked.size});
