import {cells,city,mod,nativeInfo,currentHashes,showsFar,THIN_PHONE,gitRead} from './native.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const [queueDir,out,register]=process.argv.slice(4);
const queue=JSON.parse(gunzipSync(readFileSync(join(queueDir,'h21-current-crop-queue.json.gz'))));
assert.equal(queue.sourcePin,nativeInfo.source,'H21 exact current source pin');
const selected=queue.alternatives[process.env.H21_ALTERNATE==='1'?1:0],oldMask=new Set();
const registerFaces=selected.closedAddressRecords;
const expectedRegister=new Map();for(const x of registerFaces){if(!expectedRegister.has(x.piece))expectedRegister.set(x.piece,[]);expectedRegister.get(x.piece).push(x);}
const registered=new Map();for(const name of readdirSync(register).filter(n=>/^view-addresses-.*\.json\.gz$/.test(n))){const part=JSON.parse(gunzipSync(readFileSync(join(register,name))));for(const cell of part)for(const row of cell.rows)if(row.o.length===1){const owner=String(row.o[0][1]);if(!expectedRegister.has(owner))continue;if(!registered.has(owner))registered.set(owner,[]);registered.get(owner).push({piece:owner,group:String(row.o[0][0]),cell:cell.cell,faceID:row.f[0],ordinal:row.f[1],closedViews:row.v.filter(v=>!v[13]).map(v=>[[cell.cell,row.f[0],row.f[1],v[0],v[1],v[2]],v[3],v.slice(9,13)])});}}
const canonical=rows=>JSON.stringify([...rows].sort((a,b)=>JSON.stringify([a.cell,a.faceID,a.ordinal]).localeCompare(JSON.stringify([b.cell,b.faceID,b.ordinal]))));
const verifiedRegister=new Set();
for(const [owner,rows] of expectedRegister){const cur=registered.get(owner)??[];if(canonical(rows)===canonical(cur))verifiedRegister.add(owner);}
console.log('H20 current register owner faces and exact closed address keys',verifiedRegister.size,'/',expectedRegister.size);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts'),{joinMesh}=await mod('src/page/cells.ts');
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));settle(()=>true);
const wanted=[{name:selected.label,lens:selected.lens,topCells:selected.targetCells,owners:selected.ownerRows,camera:selected.camera,compactContext:false,offset:selected.renderViewOffset,virtualSize:selected.renderVirtualSize,expected:new Map(selected.stockContextRows.map(r=>[r.id,r]))}];
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64');
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const nativeHash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new Uint8Array())])).digest('hex');
const encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at});
const eq=(a,b)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
const owners=new Map();for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(p?.id!==undefined){const k=String(p.id);if(!owners.has(k))owners.set(k,[]);owners.get(k).push({id,b,p});}}
const currentRoot=nativeInfo.source, result=[];
const painterFiles=['district-stairs','fronts','lift-cars','side-rails','signs','surfaces','things'];
const painterReceipts=painterFiles.map(n=>{let path='src/zone/city/painters/'+n+'.ts';let src=gitRead(path).toString('utf8');let def=src.slice(src.lastIndexOf('export default paints('));assert(!/\bfar\s*:\s*true\b/.test(def),'FAR painter override admission needs review '+n);return {path,defaultHasFarTrue:false,sha256:createHash('sha256').update(src).digest('hex')}});gitRead('src/zone/city/painted.ts');gitRead('src/zone/city/stream.ts');
for(const cfg of wanted){
 if(global.gc)global.gc();
 const shot=cfg.camera,original=shot.camera,h=original.hero??original.feet,e={x:shot.eye[0],y:shot.eye[1],z:shot.eye[2]};assert(h);
 const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0}),risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const covered=b=>risk.some(c=>coveredBy(b.was??b,c.covers)),sky=b=>coveredBy(b.was??b,skylineCard.covers);
 const held=[],admitted=[], byCell=new Map(), top=new Set(cfg.topCells);
 const candidates=cfg.owners;
 for(const r of candidates){
  assert(selected.owners.includes(r.piece),'wrong H21 exact candidate owner');
  const rows=owners.get(r.piece)??[];
  if(rows.length!==1){held.push([r.piece,'whole-owner-count',rows.length]);continue;}
  const {id,b,p}=rows[0],rot=b.rot??{};
  if(r.paint.as>=64&&!verifiedRegister.has(r.piece)){held.push([r.piece,'current-worker-register-face/address-drift']);continue;}
  if(id!==r.cell||String(p.g)!==r.group||String(p.kind??'')!==String(r.kind??'')||String(p.shape)!==String(r.shape)||!eq([b.x,b.y,b.z],r.center)||!eq([b.hx,b.hy,b.hz],r.half)||b.paint?.as!==r.paint.as||b.paint?.tint!==r.paint.tint||nativeHash(joinMesh([b],undefined,[0,0,0]))!==r.currentNativeHash){held.push([r.piece,'exact-current-source-row-hash']);continue;}
  if(near.has(id)||!showsFar(b)||b.inside||b.room||b.near||b.hull||b.was||b.since||b.paint.board||Math.abs(rot.x??0)>1e-4||Math.abs(rot.z??0)>1e-4||covered(b)||sky(b)){held.push([r.piece,'current-FAR/cover/shape-hold']);continue;}
  const entry={piece:r.piece,pieceIndex:b.piece,nth:b.nth,group:r.group,cell:id,paint:r.paint.as,center:r.center,half:r.half,sourceHash:r.currentNativeHash,wallPixelsArchived:r.sourceRankedWallSamples,family:1+(Number(r.group)%4),area:8*b.hy*(b.hx+b.hz),desktopFar:true,phoneFar:showsFar(b,THIN_PHONE),top100ExactOwnerRank:r.top100ExactOwnerRank,registerClosedAddresses:r.registeredClosedAddresses};
  if(!byCell.has(id))byCell.set(id,new Map());if(byCell.get(id).has(b))continue;byCell.get(id).set(b,entry);
  admitted.push(entry);
 }
 const sourceCamera=original, camera={eye:shot.eye,target:shot.target,fov:sourceCamera.fov,...(sourceCamera.quat?{quat:sourceCamera.quat}:{}),...(sourceCamera.up?{up:sourceCamera.up}:{}),near:sourceCamera.near??.1,scope:cfg.lens+' exact authored source eye, viewport crop; all conservative native supported FAR crop context, no gameplay'};
 const cam=new THREE.PerspectiveCamera(camera.fov,cfg.virtualSize[0]/cfg.virtualSize[1],camera.near,2400);cam.position.fromArray(camera.eye);if(camera.quat)cam.quaternion.fromArray(camera.quat);else cam.lookAt(new THREE.Vector3(...camera.target));cam.setViewOffset(cfg.virtualSize[0],cfg.virtualSize[1],...cfg.offset);cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const rows=[],excluded={nearCells:0,coverRows:0,skylineRows:0,notFarRows:0,emptyCells:0,offFrustumCells:0};
 // Context is all supported conservative original FAR cells intersecting the real source camera.
 // Queue-only whole-city keeps exact owner list but avoids large unrelated full GPU context data.
 const ids=inOrder(cells.ids);
 for(const id of ids){
  if(near.has(id)){excluded.nearCells++;continue;}
  const keep=[],absent=b=>{let reason=!showsFar(b)?'notFarRows':covered(b)?'coverRows':sky(b)?'skylineRows':null;if(reason){excluded[reason]++;return true;}keep.push(b);return false};
  const s=cells.make(id,absent).mesh;if(!s.idx.length){excluded.emptyCells++;continue;}
  const g=toGeometry(s);g.computeBoundingBox();const bounds=g.boundingBox.clone().translate(new THREE.Vector3(...s.at));
  if(!frustum.intersectsBox(bounds)){g.dispose();excluded.offFrustumCells++;continue;}
  const bank=byCell.get(id),mask=bank?new Float32Array(s.pos.length/3):null,stockHash=hash(s);const planned=cfg.expected.get(id);assert(planned&&planned.sourceHash===stockHash&&planned.vertices===s.pos.length/3&&planned.triangles===s.idx.length/3,'H21 crop current source context exact '+id);assert(eq(bounds.min.toArray(),planned.bounds[0])&&eq(bounds.max.toArray(),planned.bounds[1]),'H21 exact source bounds '+id);
  let faces=0,vertices=0,area=0;
  for(const [b,entry] of bank??[]){
   const i=keep.indexOf(b);assert(i>=0);
   const isolated=joinMesh([b],undefined,s.at);
   assert(eq(s.pos.subarray(i*72,(i+1)*72),isolated.pos));
   assert(eq(s.nrm.subarray(i*96,(i+1)*96),isolated.nrm));
   assert(eq(s.paint.subarray(i*72,(i+1)*72),isolated.paint));
   assert(eq(s.idx.subarray(i*36,(i+1)*36).map(x=>x-i*24),isolated.idx));
   let marked=0;
   for(let f=0;f<6;f++){
     const v=i*24+f*4;if(Math.abs(s.nrm[v*4+1])>2)continue;
     assert(Array.from({length:4},(_,j)=>s.nrm[(v+j)*4+3]&127).every(k=>k===entry.paint));
     mask.fill(entry.family,v,v+4);marked++;
   }
   assert(marked===4);faces+=marked;vertices+=marked*4;area+=entry.area;entry.marked=marked;entry.vertexOffset=i*24;
  }
  let taggedTriangles=0;if(mask)for(let i=0;i<s.idx.length;i+=3){const a=mask[s.idx[i]],b=mask[s.idx[i+1]],c=mask[s.idx[i+2]];assert(a===b&&b===c);if(a)taggedTriangles++;}
  assert(taggedTriangles===faces*2&&(!mask||vertices===mask.filter(x=>x>0).length)&&hash(s)===stockHash);
  const room={vertices:s.pos.length/3,indices:s.idx.length};assert(g.attributes.position.count===room.vertices&&g.index.count===room.indices);
  const r={id,target:!!bank,stockHash,stockRoom:room,triangles:room.indices/3,faces,vertices,area,taggedTriangles};
  // Whole-city context is kept as exact source per-cell hash/capacity only;
  // the large raw stock arrays are unneeded for CPU scope and cannot fit the
  // bounded executor alongside all source cells. Actual render-ready Square/
  // Carp include full stock context arrays. Whole target rows still serialized.
  Object.assign(r,{stock:cfg.compactContext&&!bank?null:encode(s),mask:mask?b64(mask):null,maskHash:mask?createHash('sha256').update(Buffer.from(mask.buffer)).digest('hex'):null,compactContext:!!cfg.compactContext&&!bank});
  rows.push(r);g.dispose();if(cfg.compactContext&&rows.length%16===0&&global.gc)global.gc();
 }
 assert(admitted.every(x=>x.marked===4)&&admitted.length===selected.ownerCount&&held.length===0&&rows.length===cfg.expected.size,'exact all H21 crop owners/context/guards');
 const data={nativeInfo,camera,viewOffset:{virtualWidth:cfg.virtualSize[0],virtualHeight:cfg.virtualSize[1],x:cfg.offset[0],y:cfg.offset[1],width:cfg.offset[2],height:cfg.offset[3]},palette:city.palette,compactContext:false,rows,admitted,held,excluded};
 const bytes=JSON.stringify(data);writeFileSync(join(out,cfg.name+'.json.gz'),gzipSync(bytes,{level:6}));
 const summary={name:cfg.name,camera,archivedRankPin:shot.rankScenePin,sourcePin:currentRoot,queueOnly:false,compactContext:!!cfg.compactContext,admitted,heldCount:held.length,held,excluded,sourceRankedWallSamples:admitted.reduce((a,x)=>a+x.wallPixelsArchived,0),workerRegisterGuard:true,exactRegisterAddressKeys:true,sourceUprightM2:admitted.reduce((a,x)=>a+x.area,0),rows:rows.map(({stock,mask,...r})=>r),dataSHA256:createHash('sha256').update(bytes).digest('hex')};
 result.push(summary);
 console.log(cfg.name,'admitted',admitted.length,'target cells',rows.filter(x=>x.target).length,'context cells',rows.filter(x=>!x.target).length,'tagged faces',rows.reduce((a,x)=>a+x.faces,0),'rank',summary.sourceRankedWallSamples,'area',Math.round(summary.sourceUprightM2),'held',held.length,'exclusions',excluded);
}
for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/draw.ts','src/draw/whole.ts'])gitRead(f);
writeFileSync(join(out,'macro-extraction-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),painterReceipts,verifiedRegisterOwners:verifiedRegister.size,plannedRegisterOwners:expectedRegister.size,lenses:result},null,2)+'\n');
