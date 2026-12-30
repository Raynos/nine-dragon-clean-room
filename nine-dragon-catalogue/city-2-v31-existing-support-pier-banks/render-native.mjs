import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {spawn} from 'node:child_process';import {once} from 'node:events';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,city,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{joinMesh}=await mod('src/page/cells.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)});
const {CARDS,settle,away}=await mod('src/zone/city/district.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const [pub,out,routeFile]=process.argv.slice(4),shots=JSON.parse(readFileSync(routeFile)),fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz')))),candidates=JSON.parse(gunzipSync(readFileSync(join(pub,'candidate-scene.json.gz'))));
const targets=new Map(fit.map((x,i)=>[[x.cell,x.row,x.piece].join('|'),{fit:x,mesh:candidates[i]}]));
const key=(id,b)=>[id,b.nth,city.city.pieces[b.piece]?.id].join('|');
const col=city.palette.map(v=>[16,8,0].map(k=>(((v>>k)&255)/255)**2));const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const rows=[];const boundary=new Map();
for(const t of targets.values()){
 const r=t.fit,box=cells.solid(r.cell).boxes.find(b=>key(r.cell,b)===[r.cell,r.row,r.piece].join('|'));
 assert.ok(box); const cs=[];
 for(const [tier,pred] of [['desktop',b=>showsFar(b)],['phone',b=>showsFar(b,THIN_PHONE)]]){
  const m=cells.make(r.cell,b=>!pred(b)).mesh,bs=cells.solid(r.cell).boxes.filter(pred),i=bs.indexOf(box);assert.ok(i>=0);
  const raw=joinMesh([box],undefined,m.at),slice=m.pos.slice(i*72,i*72+72),nrm=m.nrm.slice(i*96,i*96+96),paint=m.paint.slice(i*72,i*72+72);
  assert.deepEqual(slice,raw.pos);assert.deepEqual(nrm,raw.nrm);assert.deepEqual(paint,raw.paint);
  cs.push({tier,rawAndEmittedCornerBytesExact:true,normalBytesExact:true,paintBytesExact:true});
 }
 boundary.set(r.piece,{row:r.row,cell:r.cell,piece:r.piece,checks:cs});
}
writeFileSync(join(pub,'boundary-receipt.json'),JSON.stringify({source:nativeInfo.source,rows:[...boundary.values()],cellCornerChecks:[...boundary.values()].length*2,allExact:true},null,2)+'\n');
for(const s of shots){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]};const near=stream.wanted(h,{x:0,y:0,z:0});
 const e={x:eye[0],y:eye[1],z:eye[2]},risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);const held=[],eligible=new Set();
 for(const [k,t] of targets){
  const r=t.fit,b=cells.solid(r.cell).boxes.find(b=>key(r.cell,b)===k),cover=risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);
  if(near.has(r.cell)||!showsFar(b)||cover.length||skyline)held.push({key:k,near:near.has(r.cell),cover,skyline});
  else eligible.add(k);
 }
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);if(s.quat)cam.quaternion.fromArray(s.quat);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const id=s.id.replace('/','-'),W=1600,H=1000,proc=spawn(join(out,'raster-stream'),[out,id,W,H,...eye,...at,s.fov,...(s.up??[0,1,0])].map(String),{stdio:['pipe','inherit','inherit']});const closed=once(proc,'close');
 const write=async a=>{if(!proc.stdin.write(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))await once(proc.stdin,'drain')};
 const emit=async(mode,arr)=>{if(!arr.length)return;await write(new Uint32Array([mode,arr.length/13]));await write(new Float32Array(arr));};
 let sceneTris=0,stockTris=0,candTris=0,ncells=0,used=[];
 for(const c of cells.ids){
  const accept=b=>near.has(c)||showsFar(b),m=cells.make(c,b=>!accept(b)).mesh,geom=toGeometry(m);geom.computeBoundingBox();
  if(!fr.intersectsBox(geom.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){geom.dispose();continue;}geom.dispose();ncells++;
  const bs=cells.solid(c).boxes.filter(accept),context=[],old=[],fresh=[];
  for(let j=0;j<m.idx.length;j+=3){
   const ii=[m.idx[j],m.idx[j+1],m.idx[j+2]],i=ii[0],owner=i<bs.length*24?targets.get(key(c,bs[Math.floor(i/24)])):null,tag=owner&&eligible.has(key(c,bs[Math.floor(i/24)]))?Number(owner.fit.design.slice(0,2)):0;
   const v=ii.flatMap(k=>[m.pos[k*3]+m.at[0],m.pos[k*3+1]+m.at[1],m.pos[k*3+2]+m.at[2]]);
   const kind=(m.nrm[i*4+3]&255)&127,rgb=kind<5?tone[kind]:(col[m.paint?.[i*3]??0]??tone[1]);
   (tag?old:context).push(...v,...rgb,tag);
  }
  for(const b of bs){
   const k=key(c,b),o=targets.get(k);if(!o||!eligible.has(k))continue;
   const {fit:r,mesh:a}=o,tag=Number(r.design.slice(0,2));used.push(k);
   for(let ti=0;ti<a.T.length;ti++)fresh.push(...a.T[ti].flatMap(i=>a.V[i]),...a.colors[a.M[ti]],tag)
  }
  sceneTris+=context.length/13;stockTris+=old.length/13;candTris+=fresh.length/13;
  await emit(0,context);await emit(1,old);await emit(2,fresh);
 }
 proc.stdin.end(); const [code]=await closed;assert.equal(code,0);
 rows.push({id,s,dimensions:[W,H],sceneTris,stockTris,candTris,ncells,eligible:[...eligible],used,held});
 writeFileSync(join(pub,'route-proof.json'),JSON.stringify({nativeInfo,routes:rows,scope:'Native current stock triangles, actual prior recorded camera pose, desktop FAR admission, conservative current cover/skyline holds; comparative CPU stock palette render. Not gameplay, no game shader/district dressing.'},null,2)+'\n');
}
