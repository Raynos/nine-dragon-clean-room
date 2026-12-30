import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {runInNewContext} from 'node:vm';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,gitRead,currentHashes} from './native.mjs';
const [pub,out,queuePath,lensName='whole-city']=process.argv.slice(4),prior=JSON.parse(gunzipSync(readFileSync(queuePath)));
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf,wakes,hash}=await mod('src/fronts/plain.ts');
const {CellStream}=await mod('src/core/stream.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const shots=[],MEDIA_SECTIONS={},MS={save:l=>l,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(p,facing,pitch,d=20){const f=facing*Math.PI/180,q=pitch*Math.PI/180;return[p[0]+Math.sin(f)*Math.cos(q)*d,p[1]+Math.sin(q)*d,p[2]+Math.cos(f)*Math.cos(q)*d]}};
runInNewContext(gitRead('tools/media/shots/golden.js').toString(),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:shots},{timeout:1000});
const shot=lensName==='lower-inspection'?{pos:[280,307,280],at:[120,300,140],o:{fov:40}}:await shots.find(x=>x.id==='golden/'+lensName).setup(null,null),eye=shot.pos,at=shot.at,fov=shot.o.fov;
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted({x:eye[0],y:eye[1]-3,z:eye[2]},{x:0,y:0,z:0});
const priorKeys=new Map(prior.rows.filter(r=>r.center[1]<325).map(r=>[r.key,r]));
const targets=[],matched=new Set(),bykey=new Map();
const hashMesh=m=>{const h=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])h.update(Buffer.from(t.buffer));return h.digest('hex')};
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const piece=city.city.pieces[b.piece],k=sig(cell,b); if(!priorKeys.has(k))continue;
 const old=priorKeys.get(k);assert.equal(piece.id,old.piece);assert(showsFar(b)&&showsFar(b,THIN_PHONE));assert(!matched.has(k));matched.add(k);
 const m=joinMesh([b],undefined,[0,0,0]); const wall=[0,1,4,5];const radial=[b.x-120,0,b.z-140]; const angle=Math.atan2(radial[0],radial[2]);
 // Choose the strongest outward radial face, NOT invented skyline wall. Other faces remain identical.
 const face=wall.reduce((p,f)=>{const dot=n=>m.nrm[n*16]*radial[0]+m.nrm[n*16+2]*radial[2];return dot(f)>dot(p)?f:p;});
 const ids=[0,1,2,3].map(i=>i+face*4),faceCoord=ids.map(i=>m.paint[i*3+1]),own=m.paint[face*12+2],coords=[Math.min(...faceCoord),Math.max(...faceCoord)],facePos=ids.map(i=>Array.from(m.pos.slice(3*i,3*i+3)));
 assert(coords[1]>coords[0]);const normal=Array.from(m.nrm.slice(face*16,face*16+3)).map(v=>v/127);
 const phase=(b.paint.as-64)/12,tall=3,shift=Math.floor(Math.fround(own*Math.fround(1.7))); const bays=[];
 for(let j=Math.floor((b.y-b.hy)/tall-phase);j<=Math.floor((b.y+b.hy)/tall-phase);j++)for(let i=coords[0];i<coords[1];i++){
  const y=(j+phase)*tall,H=hash(Math.floor((i+shift)/4)*13+Math.floor((j+own*3)/7)*71+own*29+1700),t=thrown(i,j,own,y);
  bays.push({i,j,...t,behind:wakes(t,99,H,j,true),base:washOf(H,y,city.palette[b.paint.tint],true)});
 }
 const r={piece:piece.id,row:b.nth,activePieceIndex:b.piece,group:piece.g,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},angle,normal,face,facePos,faceCoord,coords,own,paint:b.paint,phase,tall,meshHash:hashMesh(m),bays,priorFirstHit:false}; const id=targets.length;targets.push(r);bykey.set(k,{id,face});
}
assert.equal(matched.size,priorKeys.size,'all exact lower-owner source rows must map');
gitRead('src/zone/city/fronts/878defec.fronts');
const hashes=currentHashes();const receipt={source:nativeInfo,sourceFaces:targets.length,priorRows:priorKeys.size,matchedPriorRows:matched.size,uniquePieces:new Set(targets.map(r=>r.piece)).size,sourceBlobHashes:hashes,frontBlob:hashes['src/zone/city/fronts/878defec.fronts'],scope:'All lower New Tower exact native full far-and-phone eligible rows; strongest radial outward face only, existing stock face and window phase. Other faces and near untouched.'};
writeFileSync(join(pub,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));
writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
console.log('target faces',targets.length,'prior exact',matched.size);
const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,tagged=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b),m=cells.make(id,b=>!accepted(b)).mesh;
 const v0=new THREE.Vector3(Infinity,Infinity,Infinity),v1=new THREE.Vector3(-Infinity,-Infinity,-Infinity);for(let i=0;i<m.pos.length;i+=3){v0.x=Math.min(v0.x,m.pos[i]);v0.y=Math.min(v0.y,m.pos[i+1]);v0.z=Math.min(v0.z,m.pos[i+2]);v1.x=Math.max(v1.x,m.pos[i]);v1.y=Math.max(v1.y,m.pos[i+1]);v1.z=Math.max(v1.z,m.pos[i+2]);}const off=new THREE.Vector3(...m.at),bbox=new THREE.Box3(v0.add(off),v1.add(off));
 if(!frustum.intersectsBox(bbox))continue;
 const bs=cells.solid(id).boxes.filter(accepted),ids=new Float32Array(m.pos.length/3);ids.fill(-1);
 if(!inNear)for(let i=0;i<bs.length;i++){const q=bykey.get(sig(id,bs[i]));if(q){ids.fill(q.id,i*24+q.face*4,i*24+q.face*4+4);tagged++;}}

 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
const rec={source:lensName==='lower-inspection'?'Diagnostic inspection camera (not authored gameplay)':'golden/'+lensName,eye,at,fov,aspect:1.6,W:960,H:600,triangles,vertices,cells:ncells,tagged,scope:'Native stock frustum cells; software diagnostic only, no district dressing or live shading.'};
writeFileSync(join(pub,'route-proof.json'),JSON.stringify(rec,null,2)+'\n');writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log('source camera',rec);
