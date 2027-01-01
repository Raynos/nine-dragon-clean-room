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
const oldHolds=new Set(Object.keys(JSON.parse(gunzipSync(readFileSync(new URL('../legacy/audit/prior-selected-owner-holds.json.gz',import.meta.url))))));
const key=b=>JSON.stringify([b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot?.x,b.rot?.y,b.rot?.z,b.rot?.w,b.paint?.as,b.paint?.tint,b.hull??null]);
const roofPartMap=new Map, duplicates=new Set;
roofRows.forEach((r,i)=>{for(const b of thingsOf([r],city.palette)){const k=key(b);if(roofPartMap.has(k))duplicates.add(k);roofPartMap.set(k,1000000+i);}});
for(const d of duplicates)roofPartMap.delete(d);
const partOwner=b=> b.of==='roofs'?(roofPartMap.get(key(b))??0):(Number.isInteger(b.piece)?Number(city.city.pieces[b.piece].id)+1:0);
const rowsByOwner=new Map, targetOwners=new Map, rejected={};
for(const id of cells.ids)for(const b of cells.solid(id).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;if(!p)continue;
 if(!showsFar(b)||!showsFar(b,THIN_PHONE)||b.since||b.near)continue;
 const rows=rowsByOwner.get(p.id)??[];rows.push({id,b,p});rowsByOwner.set(p.id,rows);
}
for(const [owner,rows] of rowsByOwner){
 const {id,b,p}=rows[0];const paint=b.paint?.as;
 if(![18,19].includes(paint))continue;
 let reason=null; if(rows.length!==1)reason='multi-row';else if(p.g===0||String(p.g)==='0')reason='ring';else if(b.was||b.hull||b.inside||b.room||(b.rot&&(Math.abs(b.rot.x)+Math.abs(b.rot.z)>1e-7)))reason='fragment or tilted';else if(p.shape!=='box'||Math.max(...p.c.map((v,i)=>Math.abs(v-[b.x,b.y,b.z][i])),...p.size.map((v,i)=>Math.abs(v-2*[b.hx,b.hy,b.hz][i])))>1e-6)reason='not-exact-whole-source';else if(b.hx*b.hz*4<25||Math.min(b.hx,b.hz)<1.8)reason='too-small';else if(oldHolds.has(String(owner)))reason='previous art selected/held';else if(!Number.isFinite(Number(owner)))reason='non-numeric owner';else if(coveredBy(b,skylineCard.covers))reason='skyline covered';
 if(reason){rejected[reason]=(rejected[reason]??0)+1;continue;}
 targetOwners.set(Number(owner),{owner:Number(owner),group:p.g,cell:id,nth:b.nth,paint,tint:b.paint.tint,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],yaw:p.yaw??0,sourceShape:p.shape??null,originalPiece:p,sourceBox:b});
}
console.log(nativeInfo,{targetOwners:targetOwners.size,rejected,roofPartMap:roofPartMap.size,dups:duplicates.size});writeFileSync(join(out,'eligible.json'),JSON.stringify([...targetOwners.values()],null,0));
const zoneShots=[],goldenShots=[],MEDIA_SECTIONS={},MS={save:level=>level,behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(readSource('tools/media/shots/golden.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:goldenShots},{timeout:1000});
runInNewContext(readSource('tools/media/shots/zone.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:zoneShots},{timeout:1000});
const mark=m=>{if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/'),a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a};
const sels=process.argv.slice(5).length?process.argv.slice(5):['golden/square-from-above','golden/whole-city','golden/tea-hill','golden/train-bridge','golden/hanging-houses','golden/carp-on-cables','golden/spiral-down','golden/mills','golden/edge-of-the-city'];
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
  boxes.forEach((b,i)=>{const owner=owners[i]-1;if(!near&&targetOwners.has(owner)){const e=targetOwners.get(owner);if(e.cell===id&&e.nth===b.nth)sel.push({owner,index:i,cell:id});}});
  selected.push(...sel);
  const world=m.pos.slice();for(let i=0;i<world.length;i++)world[i]+=m.at[i%3];
  writeSync(fd,buf(Uint32Array.from([m.pos.length/3,m.idx.length,near?1:0,boxes.length])));writeSync(fd,buf(world));writeSync(fd,buf(m.nrm));writeSync(fd,m.paint?buf(m.paint):Buffer.alloc(m.pos.length));writeSync(fd,buf(m.idx));writeSync(fd,buf(owners));
  nTri+=m.idx.length/3;src.push({id,near,boxes:boxes.length,triangles:m.idx.length/3,stockHash:sha(m),selected:sel.length});
 }
 closeSync(fd);
 const result=spawnSync(new URL('./raster',import.meta.url).pathname,[path,join(out,name+'.raw'),W,H,...eye,...target,fov].map(String),{encoding:'utf8'});
 if(result.status!==0){console.error(result.stderr);throw Error('raster fail '+cam.id)}
 const r={cam,W,H,possibleCards:possibleCards.map(c=>c.id),nearCount,farCount,triangles:nTri,selected,sourceCells:src,raster:result.stdout.trim(),omittedCoverOrCut:omitted};allReceipts.push(r);
 writeFileSync(join(out,name+'.receipt.json'),JSON.stringify(r));
 console.log(name,nTri,'target stock native source occurrence',selected.length,'cells',nearCount,farCount,'raster',result.stdout.trim());
 // Remove large transient stock bins only; exact source current Cells.make stock checksums and raw first-hit retained.
 if(!process.env.KEEP_SOURCE_BIN) (await import('node:fs')).unlinkSync(path);
}
writeFileSync(join(out,'all-receipts.json'),JSON.stringify({nativeInfo,allReceipts,sourceHashes:currentHashes()},null,0));
writeFileSync(join(out,'palette.json'),JSON.stringify(city.palette));writeFileSync(join(out,'roof-rows.json'),JSON.stringify(roofRows));
