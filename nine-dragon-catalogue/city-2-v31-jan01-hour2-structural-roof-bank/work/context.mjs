import {city,cells,nativeInfo,mod,roofRows,showsFar,THIN_PHONE,EVERY,currentHashes,readSource} from './native.mjs';
import {mkdirSync,writeFileSync,readFileSync,createWriteStream,openSync,writeSync,closeSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';import {join} from 'node:path';import {gunzipSync,gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const out=process.argv[4];mkdirSync(out,{recursive:true});
const {M}=await mod('src/metrics.ts'),{cellMid,cellsNear}=await mod('src/core/space.ts');
const {CARDS,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts'),{thingsOf}=await mod('src/zone/city/roofs.ts');
const boxDistance=(id,p)=>{const c=cellMid(id),r=M.cellSize/2;return Math.hypot(Math.max(0,Math.abs(c.x-p.x)-r),Math.max(0,Math.abs(c.y-p.y)-r),Math.max(0,Math.abs(c.z-p.z)-r))};readSource('src/core/stream.ts');
const {Physics}=await mod('src/core/physics.ts'),{SpringCamera}=await mod('src/actors/camera.ts');
const base=new URL('..',import.meta.url).pathname,plan=JSON.parse(readFileSync(join(base,'source/selection.json'))),{joinMesh}=await mod('src/page/cells.ts'),THREE=await import('three/webgpu');
const holds=new Set(JSON.parse(readFileSync(join(base,'source/held-owners.json'))).held.map(x=>String(x.owner)));
const targetOwners=new Map();for(const g of plan.rows)for(const x of g.targets){const r=x.nativeRow;if(holds.has(String(r.piece)))continue;targetOwners.set(Number(r.piece),{...r,model:g.name,owner:Number(r.piece)});}
const partOwner=b=> Number.isInteger(b.piece)?Number(city.city.pieces[b.piece].id)+1:0;
const oldHolds=new Set();
const meshAssets=new Map();
for(const g of plan.rows){
 const bytes=readFileSync(join(base,'models',g.name+'.glb')),jl=bytes.readUInt32LE(12),d=JSON.parse(bytes.subarray(20,20+jl).toString()),raw=bytes.subarray(28+jl);
 // Buffer.subarray may share a pooled underlying buffer; create aligned owned byte copy explicitly.
 const arr=i=>{const ar=d.accessors[i],vi=d.bufferViews[ar.bufferView],off=(vi.byteOffset??0)+(ar.byteOffset??0),n={SCALAR:1,VEC3:3,VEC4:4}[ar.type],T=ar.componentType===5126?Float32Array:Uint32Array;const data=new Uint8Array(vi.byteLength);data.set(raw.subarray(off,off+vi.byteLength));return new T(data.buffer,0,ar.count*n)};
 const q=d.meshes[0].primitives[0];meshAssets.set(g.name,{p:arr(q.attributes.POSITION),n:arr(q.attributes.NORMAL),c:arr(q.attributes.COLOR_0),idx:arr(q.indices)});
}
const zoneShots=[],goldenShots=[],MEDIA_SECTIONS={},MS={save:level=>level,behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(readSource('tools/media/shots/golden.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:goldenShots},{timeout:1000});
runInNewContext(readSource('tools/media/shots/zone.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:zoneShots},{timeout:1000});
const mark=m=>{if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/'),a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a};
const sels=process.argv.slice(5).length?process.argv.slice(5):['golden/square-from-above','zone/tea-terraces','zone/low-bridge','zone/foundry','golden/train-bridge'];
const cameraRows=[];
for(const wanted of sels){
 const rawShot=[...zoneShots,...goldenShots].find(x=>x.id===wanted);if(!rawShot)throw Error(wanted);
 const raw=await rawShot.setup(null,null),o=raw.o;
 let rec;
 if(raw.pos){const h=o.him?mark(o.him).at:{x:raw.pos[0],y:raw.pos[1]-3,z:raw.pos[2]};rec={id:wanted,kind:'authored fixed current source lens; no supplied hero uses eye-3m diagnostic stream anchor',hero:h,eye:raw.pos,target:raw.at,fov:o.fov};}
 else{
  const m=mark(raw.mark),feet=m.at,phys=await Physics.create(),used=[];
  for(const id of cellsNear(feet.x,feet.y,feet.z,18)){if(cells.has(id)){phys.addCell(id,cells.solid(id));used.push(id)}}phys.step();
  const cam=new SpringCamera(phys);cam.shakes=0;const heading=o.look!==undefined?o.look*Math.PI/180:m.facing;cam.yaw=heading+Math.PI;cam.pitch=(o.pitch??-5.729578)*Math.PI/180;cam.shot.boom=o.d?.zoom??o.zoom??1;cam.shot.rise=o.rise??0;
  for(let i=0;i<120;i++)cam.update(1/60,feet,1.6);
  const eye=[cam.eye.x,cam.eye.y,cam.eye.z],p=cam.look.pitch,y=cam.look.yaw,target=[eye[0]-Math.sin(y)*Math.cos(p)*20,eye[1]+Math.sin(p)*20,eye[2]-Math.cos(y)*Math.cos(p)*20],fov=o.d?.fov??o.fov??cam.fov;
  rec={id:wanted,kind:'authored route mark and current source stock collision SpringCamera',mark:raw.mark,hero:feet,eye,target,fov,near:cam.near,localCells:used};phys.world.free();
 }
 cameraRows.push(rec);
}
writeFileSync(join(out,'camera-receipt.json'),JSON.stringify({nativeInfo,cameraRows,sourceHashes:currentHashes(),oldHoldCount:oldHolds.size},null,2));
const W=960,H=600;
const cv=v=>[v.x,v.y,v.z];const sub=(a,b)=>a.map((x,i)=>x-b[i]);const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);const unit=a=>a.map(x=>x/Math.hypot(...a));const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const sha=m=>createHash('sha256').update(buf(m.pos)).update(buf(m.nrm)).update(buf(m.idx)).update(m.paint?buf(m.paint):Buffer.alloc(0)).digest('hex');
const allReceipts=[];
for(const cam of cameraRows){
 const {eye,target,fov}=cam;const h=cam.hero, forward=unit(sub(target,eye)),right=unit(cross(forward,[0,1,0])),up=unit(cross(right,forward));
 const tangent=Math.tan(fov*Math.PI/360);const R=56;
 const frustum=id=>{const p=sub(cv(cellMid(id)),eye),z=dot(p,forward);return z>=-R&&Math.abs(dot(p,right))<=Math.max(0,z)*tangent*W/H+R*Math.sqrt(1+tangent*tangent*W*W/H/H)&&Math.abs(dot(p,up))<=Math.max(0,z)*tangent+R*Math.sqrt(1+tangent*tangent)};
 const possibleCards=CARDS.filter(c=>away(h,c.box)<=130);
 // Keep undressed source context conservative: any possible card-held cover is removed, and all stock native near cells are untagged.
 const coverBoxes=[...skylineCard.covers,...possibleCards.flatMap(c=>c.covers??[])];
 const name=cam.id.replaceAll('/','-'), path=join(out,name+'.bin'), fd=openSync(path,'w'), selected=[],src=[];
 let nearCount=0, farCount=0, nTri=0, omitted=0;
 for(const id of cells.ids){
  // Keep every original source cell for conservative context; no frustum omission.
  const near=boxDistance(id,h)<=M.streamNear; // actual stock standing near source gate
  if(near)nearCount++;else farCount++;
  const center=cellMid(id),localBoxes=coverBoxes.filter(({min,max})=>center.x-32<=max.x&&center.x+32>=min.x&&center.y-32<=max.y&&center.y+32>=min.y&&center.z-32<=max.z&&center.z+32>=min.z);
  const absent=b=>{if(near&&b.since)return true;if(!near&&!showsFar(b))return true;if(coveredBy(b.was??b,localBoxes)){return true;}return false};
  const d=cells.solid(id), boxes=d.boxes.filter(b=>!absent(b));omitted+=d.boxes.length-boxes.length;const m=cells.make(id,absent).mesh;
  if(!m.idx.length)continue;
  // candidate tags from source whole-original IDs; separate actual stock occurrence and face.
  const owners=Uint32Array.from(boxes.map(partOwner)), sel=[];
  boxes.forEach((b,i)=>{const owner=owners[i]-1;if(!near&&targetOwners.has(owner)){const e=targetOwners.get(owner);if(e.cell===id&&e.row===b.nth){const stock=joinMesh([b],undefined,[0,0,0]);assert.equal(sha(stock),e.nativeMeshHash);sel.push({owner,index:i,cell:id,row:b.nth,model:e.model,sourceHash:e.nativeMeshHash});}}});
  selected.push(...sel);
  const world=m.pos.slice();for(let i=0;i<world.length;i++)world[i]+=m.at[i%3];
  writeSync(fd,buf(Uint32Array.from([m.pos.length/3,m.idx.length,near?1:0,boxes.length])));writeSync(fd,buf(world));writeSync(fd,buf(m.nrm));writeSync(fd,m.paint?buf(m.paint):Buffer.alloc(m.pos.length));writeSync(fd,buf(m.idx));writeSync(fd,buf(owners));
  nTri+=m.idx.length/3;src.push({id,near,boxes:boxes.length,triangles:m.idx.length/3,stockHash:sha(m),selected:sel.length});
 }
 let candidateTris=0;
 for(const sel of selected){const z=targetOwners.get(sel.owner),q=z.rot?new THREE.Quaternion(z.rot.x,z.rot.y,z.rot.z,z.rot.w):new THREE.Quaternion(),P=meshAssets.get(z.model),p=new Float32Array(P.p.length),n=new Int8Array(P.p.length/3*4),colors=new Uint8Array(P.p.length);const center=new THREE.Vector3(...z.center);
 for(let i=0;i<P.p.length/3;i++){
  const local=new THREE.Vector3(P.p[i*3],P.p[i*3+1],P.p[i*3+2]);
  assert(local.toArray().every((v,j)=>Math.abs(v)<=z.half[j]+1e-5));const world=local.applyQuaternion(q).add(center),nn=new THREE.Vector3(P.n[i*3],P.n[i*3+1],P.n[i*3+2]).applyQuaternion(q).normalize();
  for(let a=0;a<3;a++){p[i*3+a]=world.getComponent(a);n[i*4+a]=Math.round(nn.getComponent(a)*127);colors[i*3+a]=Math.round(Math.pow(Math.max(0,Math.min(1,P.c[i*4+a])),1/2.2)*255)}n[i*4+3]=127;
 }
 writeSync(fd,buf(Uint32Array.from([p.length/3,P.idx.length,sel.owner+2,0])));writeSync(fd,buf(p));writeSync(fd,buf(n));writeSync(fd,buf(colors));writeSync(fd,buf(P.idx));candidateTris+=P.idx.length/3;
 }
 closeSync(fd);
 const result=spawnSync(new URL('./raster',import.meta.url).pathname,[path,join(out,name+'-stock.raw'),W,H,...eye,...target,fov].map(String),{encoding:'utf8',env:{...process.env,ND2_REPLACE_OWNERS:''}});
 if(result.status!==0){console.error(result.stderr);throw Error('stock raster fail '+cam.id)}
 const candidate=spawnSync(new URL('./raster',import.meta.url).pathname,[path,join(out,name+'-candidate.raw'),W,H,...eye,...target,fov].map(String),{encoding:'utf8',env:{...process.env,ND2_REPLACE_OWNERS:selected.map(x=>x.owner+1).join(',')}});
 if(candidate.status!==0){console.error(candidate.stderr);throw Error('candidate raster fail '+cam.id)}
 const r={cam,W,H,possibleCards:possibleCards.map(c=>c.id),nearCount,farCount,triangles:nTri,selected,sourceCells:src,stockRaster:result.stdout.trim(),candidateRaster:candidate.stdout.trim(),candidateTriangles:candidateTris,omittedCoverOrCut:omitted};allReceipts.push(r);
 writeFileSync(join(out,name+'.receipt.json'),JSON.stringify(r));
 console.log(name,nTri,'target stock native source occurrence',selected.length,'cells',nearCount,farCount,'raster',result.stdout.trim());
 // Remove large transient stock bins only; exact source current Cells.make stock checksums and raw first-hit retained.
 if(!process.env.KEEP_SOURCE_BIN) (await import('node:fs')).unlinkSync(path);
}
writeFileSync(join(out,'all-receipts.json'),JSON.stringify({nativeInfo,allReceipts,sourceHashes:currentHashes()},null,0));
writeFileSync(join(out,'palette.json'),JSON.stringify(city.palette));writeFileSync(join(out,'roof-rows.json'),JSON.stringify(roofRows));
