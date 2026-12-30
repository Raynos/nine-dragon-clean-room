import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs';
const [pub,out,queueFile,lensesPath,mode='faces',lensName='golden/mills']=process.argv.slice(4);
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf,wakes}=await mod('src/fronts/plain.ts');
const q=JSON.parse(gunzipSync(readFileSync(queueFile))).filter(r=>['2643','2674','2692','2682'].includes(String(r.group))),keyOf=r=>JSON.stringify([r.cell,r.row,r.pieceIndex,...r.center,...r.half,r.rot??null,r.paint??null,r.was??null]),source=new Map(q.map(r=>[keyOf(r),r])),targets=[];const matched=new Set();
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const byKeys=new Map(), stockCells=new Map(); const {cellMid}=await mod('src/core/space.ts');
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece],key=sig(cell,b),r=source.get(key);
 if(!r)continue;
 assert.equal(p.id,r.piece);assert.equal(String(p.g),r.group);
 matched.add(key);
 if(!showsFar(b)||!showsFar(b,THIN_PHONE)||b.was||b.hull||b.inside||b.near||b.since)continue;
 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(m.pos.length,72);
 const mid=cellMid(cell),origin=[mid.x,mid.y,mid.z],mc=joinMesh([b],undefined,origin),world=mc.pos.slice();for(let i=0;i<world.length;i++)world[i]+=origin[i%3];
 if(!stockCells.has(cell)){const accepted=cells.solid(cell).boxes.filter(b=>showsFar(b));stockCells.set(cell,{mesh:cells.make(cell,b=>!showsFar(b)).mesh,index:new Map(accepted.map((b,i)=>[sig(cell,b),i]))});}
 const cm=stockCells.get(cell),ix=cm.index.get(key);assert(Number.isInteger(ix));assert.deepEqual(Array.from(mc.pos),Array.from(cm.mesh.pos.slice(ix*72,ix*72+72)));assert.deepEqual(Array.from(mc.nrm),Array.from(cm.mesh.nrm.slice(ix*96,ix*96+96)));assert.deepEqual(Array.from(mc.paint),Array.from(cm.mesh.paint.slice(ix*72,ix*72+72)));
 const hc=createHash('sha256');for(const t of [mc.pos,mc.nrm,mc.idx,mc.paint])hc.update(Buffer.from(t.buffer));const cellMeshHash=hc.digest('hex');
 const hash=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])hash.update(Buffer.from(t.buffer));const meshHash=hash.digest('hex');
 const yaw=2*Math.atan2(b.rot?.y??0,b.rot?.w??1),R=Math.hypot(b.x-235,b.z-174),radial=[(b.x-235)/Math.max(R,.1),0,(b.z-174)/Math.max(R,.1)];
 // Include outward front and all side faces with possible side exposure; inward face is intentionally never modified.
 for(const face of [0,1,4,5]){
 const ids=[0,1,2,3].map(i=>i+face*4),faceCoord=ids.map(i=>m.paint[i*3+1]),coords=[Math.min(...faceCoord),Math.max(...faceCoord)],own=m.paint[ids[0]*3+2],facePos=ids.map(i=>Array.from(world.slice(3*i,3*i+3))),faceLocalPos=ids.map(i=>Array.from(mc.pos.slice(3*i,3*i+3))),normal=Array.from(m.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127);
 const ob=city.city.pieces[b.piece];const a0=ob.yaw*Math.PI/180, co0=Math.cos(a0),si0=Math.sin(a0);
 const ll=[(facePos[0][0]-ob.c[0])*co0-(facePos[0][2]-ob.c[2])*si0,0,(facePos[0][0]-ob.c[0])*si0+(facePos[0][2]-ob.c[2])*co0];
 const n0=[normal[0]*co0-normal[2]*si0,0,normal[0]*si0+normal[2]*co0],ax=Math.abs(n0[0])>.5?0:2;
 const actualEnd=Math.sign(n0[ax])*ob.size[ax]/2;
 if(Math.abs(ll[ax]-actualEnd)>.015)continue;
 const rd=normal.reduce((a,x,i)=>a+x*radial[i],0);
 if(coords[1]<=coords[0]&&b.paint.as>=64)continue;
 if(false)continue;
 const tall=b.paint.as>=80?3.2:3,phase=b.paint.as>=80?0:(b.paint.as-64)/12,bays=[];
 if(b.paint.as>=64)for(let j=Math.floor((b.y-b.hy)/tall-phase);j<=Math.floor((b.y+b.hy)/tall-phase);j++)for(let i=coords[0];i<coords[1];i++){
   let t=thrown(i,j,own,(j+phase)*tall); t.behind=wakes(t,99,0,j,true);
   bays.push({i,j,...t,base:washOf(.5,(j+phase)*tall,city.palette[b.paint.tint],b.paint.as<80)});
 }
 const id=targets.length;targets.push({id,piece:p.id,row:b.nth,activePieceIndex:b.piece,group:p.g,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},shape:r.shape,kind:r.kind,angle:Math.atan2(radial[0],radial[2]),normal,face,facePos,faceLocalPos,origin,faceCoord,coords,own,paint:b.paint,meshHash,cellMeshHash,bays,radialDot:rd,phase,tall});
 byKeys.set([key,face].join('|'),id);
 }
}
assert.equal(matched.size,source.size);
if(mode==='faces'){
 const hashes=currentHashes();
 const receipt={source:nativeInfo,queueOwners:source.size,uniquePieces:new Set(targets.map(r=>r.piece)).size,sourceFaces:targets.length,actualCellCornerExact:targets.length,sourceCellsVerified:stockCells.size,sourceBlobHashes:hashes,scope:'Four current native groups 2643 2674 2692 2682 exact prior raw row queue reconciled against current native Cells; stock FAR+phone faces extracted, existing near/cut and hull surfaces unchanged.'};
 writeFileSync(join(pub,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 console.log(receipt.sourceFaces,receipt.uniquePieces);process.exit(0);
}
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const shots=JSON.parse(readFileSync(lensesPath)),shot=shots.find(s=>s.id===lensName);assert(shot);
const eye=shot.eye??shot.eyes,at=shot.target,hero=shot.hero??shot.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},fov=shot.fov;
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0});
const {CARDS,settle,away}=await mod('src/zone/city/district.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const eyeVec={x:eye[0],y:eye[1],z:eye[2]};const risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(eyeVec,c.box),away(hero,c.box))<=130);const held=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){const key=sig(id,b),q=source.get(key);if(!q)continue;const why=[];if(near.has(id))why.push('whole-owner-near');if(!showsFar(b)||!showsFar(b,THIN_PHONE))why.push('stock-far-admission');if(b.was||b.inside||b.hull||b.near||b.since)why.push('cut-or-admission-owner');const cover=risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id);if(cover.length)why.push(...cover.map(c=>'possible-cover:'+c));if(coveredBy(b.was??b,skylineCard.covers))why.push('skyline');if(why.length){const all=held.get(q.piece)||new Set();for(const v of why)all.add(v);held.set(q.piece,all)}}
if(mode==='admission'){writeFileSync(join(out,'admission.json'),JSON.stringify({source:shot.id,pin:nativeInfo.source,heldOwners:[...held].map(([piece,reasons])=>({piece,reasons:[...reasons]})),eligibleOwners:[...new Set(q.map(r=>r.piece))].filter(p=>!held.has(p)),scope:'Current conservative whole stable owner guard; possible card cover 130m, native source near CellStream and FAR+phone; stock otherwise'},null,2));process.exit(0)}
const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);if(shot.up)cam.up.fromArray(shot.up);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,nearTarget=0,farTarget=0;const admitted=new Set();
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>(inNear||showsFar(b))&&(mode!=='isolated'||(source.has(sig(id,b))&&(!shot.group||source.get(sig(id,b)).group===String(shot.group))));
 const bs=cells.solid(id).boxes.filter(accepted);
 if(mode==='isolated'&&!bs.length)continue;
 const ctr=cellMid(id), m=mode==='isolated'?joinMesh(bs,undefined,[ctr.x,ctr.y,ctr.z]):cells.make(id,b=>!accepted(b)).mesh;const g=toGeometry(m);g.computeBoundingBox();
 if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
 const ids=new Float32Array(m.pos.length/3);ids.fill(-1);
 for(let i=0;i<bs.length;i++){
   const key=sig(id,bs[i]);
   if(!source.has(key))continue;
   for(const face of [0,1,4,5]){
      const j=byKeys.get([key,face].join('|'));if(j===undefined)continue;
      if(inNear||held.has(source.get(key).piece)){nearTarget++;continue}farTarget++;admitted.add(j);ids.fill(j,i*24+face*4,i*24+face*4+4);
   }
 }
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
writeFileSync(join(out,'admitted-ids.json'),JSON.stringify([...admitted]));const rec={source:shot.id,author:shot,eye,at,fov,up:shot.up??[0,1,0],aspect:1.6,W:Number(process.env.ND2_W??960),H:Number(process.env.ND2_H??600),triangles,vertices,cells:ncells,nearTarget,farTarget,heldOwners:[...held].map(([piece,reasons])=>({piece,reasons:[...reasons]})),nativeInfo,scope:mode==='isolated'?'Original source Four tower groups native cells only; same archived flight eye reaimed and zoomed at real bank for model inspection. Context removed; no new buildings or live gameplay.':'Exact authored camera + current native far/near cell admission; CPU base mesh projection, not live gameplay/dynamic dressing.'};writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log(rec);
