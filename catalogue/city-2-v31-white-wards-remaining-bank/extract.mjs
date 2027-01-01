import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {runInNewContext} from 'node:vm';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,gitRead,currentHashes} from './native.mjs';
const [pub,out,priorPath]=process.argv.slice(4),prior=JSON.parse(readFileSync(priorPath));
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf}=await mod('src/fronts/plain.ts');
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const shots=[],MEDIA_SECTIONS={},MS={save:l=>l,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(p,facing,pitch,d=20){const f=facing*Math.PI/180,q=pitch*Math.PI/180;return[p[0]+Math.sin(f)*Math.cos(q)*d,p[1]+Math.sin(q)*d,p[2]+Math.cos(f)*Math.cos(q)*d]}};
runInNewContext(gitRead('tools/media/shots/golden.js').toString(),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:shots},{timeout:1000});
const shot=await shots.find(x=>x.id==='golden/train-bridge').setup(null,null),eye=shot.pos,at=shot.at,fov=shot.o.fov;
assert.deepEqual(Array.from(eye),[70,290,60]);assert.deepEqual(Array.from(at),[0,270,-120]);assert.equal(fov,54);
const near=new CellStream({}, {has:id=>cells.has(id)}).wanted({x:70,y:287,z:60},{x:0,y:0,z:0});
const priorRows=prior.ranked.filter(r=>String(r.group)==='4931');
const sig=(piece,row,cell,center,half)=>JSON.stringify([piece,row,cell,...center,...half]);
const priorMap=new Map(priorRows.map(r=>[sig(r.piece,r.row,r.cell,r.center,r.half),r]));assert.equal(priorMap.size,priorRows.length);
const targets=[],matched=new Set(),seen=new Set(),held=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const piece=city.city.pieces[b.piece],k=sig(piece?.id,b.nth,cell,[b.x,b.y,b.z],[b.hx,b.hy,b.hz]),expect=priorMap.get(k);if(!expect)continue;
 assert.deepEqual([b.x,b.y,b.z],[...expect.center]);assert.deepEqual([b.hx,b.hy,b.hz],[...expect.half]);assert.equal(piece.g,'4931');assert.equal(b.paint?.as??null,expect.paint??null);
 assert(!matched.has(k));matched.add(k);
 if(![16,80].includes(b.paint?.as)||b.hull||b.inside||b.was||!showsFar(b)||!showsFar(b,THIN_PHONE)||near.has(cell)||(b.paint?.as===80&&!b.paint?.pitch)||Math.abs(b.rot?.x??0)+Math.abs(b.rot?.z??0)>1e-6){held.push({k,reason:'Native geometry/stream guard'});continue;}
 const R=Math.hypot(b.x,b.z+140),angle=Math.atan2(b.x,b.z+140);
 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(m.paint.length,72);
 const meshHash=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])meshHash.update(Buffer.from(t.buffer));const hash=meshHash.digest('hex');
 let count=0;
 for(const face of [0,1,4,5]){
  const ids=[face*4,face*4+1,face*4+2,face*4+3],faceCoord=ids.map(i=>m.paint[i*3+1]),own=m.paint[ids[0]*3+2],coords=[Math.min(...faceCoord),Math.max(...faceCoord)],facePos=ids.map(i=>Array.from(m.pos.slice(3*i,3*i+3)));
  if(coords[1]<=coords[0])continue;
  const normal=Array.from(m.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127);
  const center=facePos.reduce((a,p)=>a.map((n,i)=>n+p[i]/4),[0,0,0]);if(normal.reduce((a,n,i)=>a+n*(eye[i]-center[i]),0)<=0)continue;
  const bays=[];if(b.paint.as===80)for(let j=Math.floor((b.y-b.hy)/3.2);j<=Math.floor((b.y+b.hy)/3.2);j++)for(let i=coords[0];i<coords[1];i++)bays.push({i,j,...thrown(i,j,own,j*3.2),base:washOf(.5,j*3.2,city.palette[b.paint.tint])});
  assert(!seen.has(k+'|'+face));seen.add(k+'|'+face);count++;
  targets.push({piece:piece.id,row:b.nth,activePieceIndex:b.piece,group:piece.g,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},angle,normal,face,facePos,faceCoord,coords,own,paint:b.paint,meshHash:hash,bays,previousFirstHit:true});
 }
 if(!count)held.push({k,reason:'No camera-facing native vertical face'});
}
assert.equal(matched.size,priorMap.size,'all 124 exact queue rows must map');
gitRead('src/zone/city/fronts/878defec.fronts');gitRead('docs/media/golden/train-bridge-d.jpg');
const hashes=currentHashes();const receipt={source:nativeInfo,sourceFaces:targets.length,priorRows:priorMap.size,matchedPriorRows:matched.size,held,uniquePieces:new Set(targets.map(r=>r.piece)).size,sourceBlobHashes:hashes,frontBlob:hashes['src/zone/city/fronts/878defec.fronts'],archivedScreenshotBlob:hashes['docs/media/golden/train-bridge-d.jpg'],archivedScreenshotScope:'Unchanged historical source screenshot, actual archive shows lit city bank; not used as rendered image input. Current candidate native CPU projection only.',scope:'Exact source 124 previously uncovered visible White Wards owner queue. All camera-facing uncut vertical far-and-phone eligible source paint80 housing and paint16 concrete, exclude near cells, other paint domains held.'};
writeFileSync(join(pub,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));
writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
console.log('target faces',targets.length,'prior hit exact',matched.size);
const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const rays=[],ray=new THREE.Raycaster(),p=new THREE.Vector3(),mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const targetByKey=new Map();for(let j=0;j<targets.length;j++){const r=targets[j],k=sig(r.piece,r.row,r.cell,r.center,r.half);if(!targetByKey.has(k))targetByKey.set(k,[]);targetByKey.get(k).push(j)}
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b),m=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(m);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));
 if(!frustum.intersectsBox(bbox)){g.dispose();continue}
 const mesh=new THREE.Mesh(g,mat);mesh.position.fromArray(m.at);mesh.updateMatrixWorld();
 const bs=cells.solid(id).boxes.filter(accepted),ownerByBox=new Map();
 // Tag the actual native source target outward face index in scene vertex data.
 const ids=new Float32Array(m.pos.length/3);ids.fill(-1);
 for(let i=0;i<bs.length;i++){
  const b=bs[i],piece=city.city.pieces[b.piece],k=sig(piece?.id,b.nth,id,[b.x,b.y,b.z],[b.hx,b.hy,b.hz]);
  for(const j of targetByKey.get(k)??[]){const f=targets[j].face;ids.fill(j,i*24+f*4,i*24+f*4+4);}
 }
 for(const t of rays){ray.setFromCamera(new THREE.Vector2((t.pixel[0]+.5)*2/1280-1,1-(t.pixel[1]+.5)*2/800),cam);if(!ray.ray.intersectBox(bbox,p))continue;const hit=ray.intersectObject(mesh)[0];if(!hit||t.hit?.distance<=hit.distance)continue;const b=bs[Math.floor(hit.face.a/24)],owner=city.city.pieces[b?.piece];t.hit={distance:hit.distance,point:hit.point.toArray(),row:b?.nth??null,piece:owner?.id??null,group:owner?.g??null,cell:id,near:inNear};}
 g.dispose();
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
for(const t of rays)if(t.previous?.group==='4931'){assert.equal(t.hit?.piece,t.previous.piece);assert.equal(t.hit?.row,t.previous.row);assert.equal(t.hit?.cell,t.previous.cell);assert(Math.hypot(...t.hit.point.map((v,i)=>v-t.previous.point[i]))<.025)}
const rec={source:'golden/train-bridge',eye,at,fov,aspect:1.6,W:960,H:600,triangles,vertices,cells:ncells,currentMatchedPrior4931Rays:rays.filter(t=>t.hit?.group==='4931').length,rays,scope:'Native stock frustum cells; exact current source authored lens and first hits. CPU diagnostic only; no district dressing or live shading.'};
writeFileSync(join(pub,'route-proof.json'),JSON.stringify(rec,null,2)+'\n');
writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');
console.log('source camera',triangles,ncells,rec.currentMatchedPrior4931Rays);
