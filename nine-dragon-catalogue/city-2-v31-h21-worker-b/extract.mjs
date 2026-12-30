import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes,gitRead} from './native.mjs';
const [pub,out,queueFile,lensesPath,mode='faces',lensName='golden/mills']=process.argv.slice(4);
const {joinMesh}=await mod('src/page/cells.ts'),{thrown,washOf,wakes}=await mod('src/fronts/plain.ts');
const q=JSON.parse(gunzipSync(readFileSync(queueFile))),targets=[];const matched=new Set();
const canonical=(x)=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x; const stable=(x)=>JSON.stringify(canonical(x));
const source=new Map(q.map(r=>[stable([r.cell,r.row,r.pieceIndex,...r.center,...r.half,r.rot??null,r.paint??null,r.was??null]),r]));
assert.equal(source.size,q.length);
const sig=(cell,b)=>stable([cell,b.nth,b.piece,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const byKeys=new Map(), stockCells=new Map(), held=[], ownerMeta=[]; 
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const shots0=JSON.parse(readFileSync(lensesPath));const probes=shots0.filter(s=>!s.id.startsWith('inspection/'));
const {CellStream}=await mod('src/core/stream.ts'),stream=new CellStream({}, {has:id=>cells.has(id)});
const masks=probes.map(s=>{const eye=s.eye??s.eyes,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},e={x:eye[0],y:eye[1],z:eye[2]}; const risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);return {id:s.id,near:stream.wanted(h,{x:0,y:0,z:0}),risks};});
 const {cellMid}=await mod('src/core/space.ts');
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece],key=sig(cell,b),r=source.get(key);
 if(!r)continue;
 assert.equal(p.id,r.piece);assert(['1063', '1065', '1070', '1087', '1090', '1096', '1098', '1099', '1101', '1112', '1147', '1179', '1187', '1228', '1229', '1230', '1231', '1232', '1238', '1245', '1246', '1250', '1255', '1258', '1266', '1295', '1296', '1316', '1428', '1429', '1702', '1720', '1721', '1722', '1723', '2060', '2098', '2101', '250', '2605', '2606', '2659', '2667', '3132', '3134', '3135', '3144', '3578', '3746', '3782', '3783', '3794', '3795', '3797', '3798', '497', '5051', '896', '903', '905', '906', '907', '938', '941', '942'].includes(String(p.g)));
 matched.add(key);
 const gate=masks.map(v=>({lens:v.id,near:v.near.has(cell),possibleCover:v.risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline:coveredBy(b.was??b,skylineCard.covers)}));
 const heldRisk=gate.every(x=>x.near||x.possibleCover.length||x.skyline);
 const shapeSafe=['homes','box'].includes(r.shape)&&[16,18,80].includes(r.paint?.as)||r.shape==='homes'&&r.paint?.as>=64&&r.paint?.as<80;
 const qualified=shapeSafe&&showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.was&&!b.hull&&!b.inside&&!b.near&&!b.since&&Math.abs(b.rot?.x??0)+Math.abs(b.rot?.z??0)<1e-7;
 ownerMeta.push({...r,currentGate:gate,heldRisk,qualified,admitted:qualified&&!heldRisk});
 if(heldRisk||!qualified){held.push({...r,currentGate:gate,reason:heldRisk?'All 68 source-camera near/card/skyline cover gates block this owner':'Hold all bars, phone-rejected thin shapes, non-upright or unqualified source domains'});continue}

 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(m.pos.length,72);
 const mid=cellMid(cell),origin=[mid.x,mid.y,mid.z],mc=joinMesh([b],undefined,origin),world=mc.pos.slice();for(let i=0;i<world.length;i++)world[i]+=origin[i%3];
 if(!stockCells.has(cell)){const accepted=cells.solid(cell).boxes.filter(b=>showsFar(b));stockCells.set(cell,{mesh:cells.make(cell,b=>!showsFar(b)).mesh,index:new Map(accepted.map((b,i)=>[sig(cell,b),i]))});}
 const cm=stockCells.get(cell),ix=cm.index.get(key);assert(Number.isInteger(ix));if(!Buffer.from(mc.pos.buffer).equals(Buffer.from(cm.mesh.pos.slice(ix*72,ix*72+72).buffer))||!Buffer.from(mc.nrm.buffer).equals(Buffer.from(cm.mesh.nrm.slice(ix*96,ix*96+96).buffer))||!Buffer.from(mc.paint.buffer).equals(Buffer.from(cm.mesh.paint.slice(ix*72,ix*72+72).buffer))){ownerMeta.at(-1).admitted=false;held.push({...r,reason:'Full stock Cells.make corner/normal/paint differs from per-row mesh, hold entire row'});continue}
 const hc=createHash('sha256');for(const t of [mc.pos,mc.nrm,mc.idx,mc.paint])hc.update(Buffer.from(t.buffer));const cellMeshHash=hc.digest('hex');
 const hash=createHash('sha256');for(const t of [m.pos,m.nrm,m.idx,m.paint])hash.update(Buffer.from(t.buffer));const meshHash=hash.digest('hex');
 const eye=[136.5361320222333, 194.439484998911, -7.053847938896615],R=Math.hypot(b.x-eye[0],b.z-eye[2]),radial=[(eye[0]-b.x)/R,0,(eye[2]-b.z)/R];
 // Fit all upright stock faces only; top/bottom geometry and all held owners remain stock.
 for(const face of [0,1,4,5]){
 const ids=[0,1,2,3].map(i=>i+face*4),faceCoord=ids.map(i=>m.paint[i*3+1]),coords=[Math.min(...faceCoord),Math.max(...faceCoord)],own=m.paint[ids[0]*3+2],facePos=ids.map(i=>Array.from(world.slice(3*i,3*i+3))),faceLocalPos=ids.map(i=>Array.from(mc.pos.slice(3*i,3*i+3))),normal=Array.from(m.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127);
 const rd=normal.reduce((a,x,i)=>a+x*radial[i],0);
 if(coords[1]<=coords[0]&&b.paint.as>=64)continue;
 const housing=b.paint.as>=64,tall=b.paint.as===80?3.2:3,phase=b.paint.as===80?0:housing?(b.paint.as-64)/12:0,bays=[];
 if(housing)for(let j=Math.floor((b.y-b.hy)/tall-phase);j<=Math.floor((b.y+b.hy)/tall-phase);j++)for(let i=coords[0];i<coords[1];i++){
   let t=thrown(i,j,own,(j+phase)*tall); t.behind=wakes(t,99,0,j,b.paint.as!==80);
   bays.push({i,j,...t,base:washOf(.5,(j+phase)*tall,city.palette[b.paint.tint],b.paint.as!==80)});
 }
 const id=targets.length;targets.push({id,piece:p.id,row:b.nth,activePieceIndex:b.piece,group:p.g,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},kind:r.kind,angle:Math.atan2(radial[0],radial[2]),normal,face,facePos,faceLocalPos,origin,faceCoord,coords,own,paint:b.paint,meshHash,cellMeshHash,bays,radialDot:rd,phase,tall});
 byKeys.set([key,face].join('|'),id);
 }
}
assert.equal(matched.size,q.length);
if(mode==='faces'){
 const hashes=currentHashes();
 const receipt={source:nativeInfo,queueOwners:q.length,heldOwners:held.length,admittedOwners:ownerMeta.filter(r=>r.admitted).length,uniquePieces:new Set(targets.map(r=>r.piece)).size,sourceFaces:targets.length,actualCellCornerExact:targets.length,sourceCellsVerified:stockCells.size,sourceBlobHashes:hashes,scope:'Exact secondary ranked groups source signatures at current pin; all upright faces of admitted owners; per-view near/card/skyline gates; owners entirely blocked across selected recorded lenses are held. No cuts/hulls; held original stock faces.'};
 writeFileSync(join(pub,'held-owners.json.gz'),gzipSync(JSON.stringify(held),{level:9}));writeFileSync(join(pub,'native-owner-admission.json.gz'),gzipSync(JSON.stringify(ownerMeta),{level:9}));writeFileSync(join(pub,'native-faces.json.gz'),gzipSync(JSON.stringify({receipt,targets,palette:city.palette}),{level:9}));writeFileSync(join(pub,'source-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 console.log(receipt.sourceFaces,receipt.uniquePieces);process.exit(0);
}
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));const {toGeometry}=await mod('src/page/draw.ts');
const shots=JSON.parse(readFileSync(lensesPath)),shot=shots.find(s=>s.id===lensName);assert(shot);
const eye=shot.eye??shot.eyes,at=shot.target,hero=shot.hero??shot.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},fov=shot.fov;
const near=stream.wanted(hero,{x:0,y:0,z:0});const e={x:eye[0],y:eye[1],z:eye[2]},risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(hero,c.box))<=130);const cam=new THREE.PerspectiveCamera(fov,1.6,.1,2400);cam.position.fromArray(eye);if(shot.quat)cam.quaternion.fromArray(shot.quat);else {if(shot.up)cam.up.fromArray(shot.up);cam.lookAt(new THREE.Vector3(...at));}cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const scene=join(out,'scene.bin');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,nearTarget=0,farTarget=0;
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>mode==='bank'?lensName.split('-').at(-1).split('+').includes(String(city.city.pieces[b.piece]?.g))&&showsFar(b):inNear||showsFar(b);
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
      if(inNear||coveredBy(bs[i].was??bs[i],skylineCard.covers)||risks.some(c=>coveredBy(bs[i].was??bs[i],c.covers))){nearTarget++;continue}farTarget++;ids.fill(j,i*24+face*4,i*24+face*4+4);
   }
 }
 const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);
 for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),ids,new Uint32Array(m.idx)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
}
const rec={source:shot.id,up:shot.up??[0,1,0],author:shot,eye,at,fov,aspect:Number(process.env.ND2_W??960)/Number(process.env.ND2_H??600),W:Number(process.env.ND2_W??960),H:Number(process.env.ND2_H??600),triangles,vertices,cells:ncells,nearTarget,farTarget,nativeInfo,scope:mode==='bank'?'Entire exact current desktop-FAR source-group geometry including all held owners, all original position/paint; actual authored '+'golden/tea-hill'+' source eye re-aimed, unrelated city omitted. Isolated model QA, not full scene or gameplay.':(shot.id.startsWith('archive/')?'Prior recorded actual camera quaternion/eye':'Exact authored fixed source camera')+' + current native far/near cell admission; isolated CPU base mesh projection, not live gameplay/dynamic dressing.'};writeFileSync(join(out,'camera.json'),JSON.stringify(rec,null,2)+'\n');console.log(rec);
