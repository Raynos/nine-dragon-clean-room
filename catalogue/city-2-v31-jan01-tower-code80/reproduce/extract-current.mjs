import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,gitRead,currentHashes} from './native-current.mjs';
const root=process.argv[2],out=process.argv[4]||'/tmp/nd2-tower-rebuild';
const {joinMesh}=await mod('src/page/cells.ts');
const {CityFronts,thrown,nameOf}=await mod('src/fronts/plain.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {CARDS,EVERY,settle,away}=await mod('src/zone/city/district.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');
const {Physics}=await mod('src/core/physics.ts');
const {SpringCamera}=await mod('src/actors/camera.ts');
const {cellsNear}=await mod('src/core/space.ts');
const THREE=await import(pathToFileURL(join(root,'node_modules/three/build/three.webgpu.js')));
settle(()=>true);
const sourceFrontPath='src/zone/city/fronts/878defec.fronts',frontBytes=gitRead(sourceFrontPath),frontFile=frontBytes[0]===31&&frontBytes[1]===139?gunzipSync(frontBytes):frontBytes;
const fronts=new CityFronts(new Uint8Array(frontFile));
const groups=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(!p)continue;const k=String(p.id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({id,b,p});}
const candidates=[],byKey=new Map(),fCache=new Map(),buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const hash=s=>createHash('sha256').update(s).digest('hex'),meshHash=m=>hash(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.idx),buf(m.paint??new Uint8Array())]));
for(const [piece,all] of groups){if(all.length!==1)continue;const {id,b,p}=all[0];
 if(p.g!=='4931'||b.paint?.as!==80||!b.paint.pitch||!showsFar(b)||!showsFar(b,THIN_PHONE)||b.near||b.inside||b.was||b.hull||b.room||b.since)continue;
 if(Math.abs(b.rot?.x??0)+Math.abs(b.rot?.z??0)>1e-6)continue;
 const r=Math.hypot(b.x,b.z+140),yaw=2*Math.atan2(b.rot?.y??0,b.rot?.w??1),radial=(b.x*Math.sin(yaw)+(b.z+140)*Math.cos(yaw))/r;
 if(r<27.9||r>30.5||radial<.97)continue;
 const m=joinMesh([b],undefined,[0,0,0]);assert(m.paint&&m.pos.length===72&&m.idx.length===36);
 const vi=[16,17,18,19],normal=Array.from(m.nrm.slice(64,67)).map(x=>x/127),facePos=vi.map(i=>Array.from(m.pos.slice(i*3,i*3+3))),faceCoord=vi.map(i=>m.paint[i*3+1]),own=m.paint[16*3+2],mincoord=Math.min(...faceCoord),maxcoord=Math.max(...faceCoord);
 assert(maxcoord>mincoord);assert(Math.abs(normal[1])<.001);
 if(!fCache.has(id))fCache.set(id,new Map(fronts.in(id).map(x=>[x.id,x])));
 const name=nameOf(b)+' z+',f=fCache.get(id).get(name);
 // Admission requires exact packed outward face relation and all original guarded source addresses.
 if(!f)continue;
 const origin=f.at,theta=f.turn*Math.PI/180, a=[Math.cos(theta),0,-Math.sin(theta)], n=[Math.sin(theta),0,Math.cos(theta)];
 const low=Math.min(...facePos.map(q=>q[1])),hi=Math.max(...facePos.map(q=>q[1]));
 const dot=(x,y)=>x.reduce((s,v,k)=>s+v*y[k],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 if(Math.abs(dot(normal,n)-1)>.015||Math.abs(f.wide-2*b.hx)>.005||Math.abs(origin[1]-low)>.08||Math.abs(f.high-(hi-low))>.08||Math.max(...facePos.map(q=>Math.abs(dot(sub(q,origin),n))))>.032)continue;
 const worker=f.bays.map(b=>({col:b.col,row:b.row,x:b.x,y:b.y,wide:b.wide,high:b.high,seed:b.seed,fill:b.fill.is,kind:b.fill.kind??b.fill.rail??null,hole:b.hole??null,hung:b.hung.map(x=>({is:x.is,x:x.x,y:x.y,wide:x.wide,high:x.high,out:x.out,seed:x.seed})),walk:!!b.walk,dice:b.dice??null,behind:b.fill.behind??null}));
 const nom=[];for(let j=Math.floor(low/3.2);j<=Math.floor(hi/3.2);j++)for(let i=mincoord;i<maxcoord;i++)nom.push({i,j,...thrown(i,j,own,j*3.2)});
 const row={tag:candidates.length,piece,sourceNth:b.nth,pieceIndex:b.piece,cell:id,group:'4931',center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],yaw,r,normal,face:4,facePos,faceCoord,coordSpan:[mincoord,maxcoord],own,tint:b.paint.tint,sourceHash:meshHash(m),front:{id:f.id,at:f.at,turn:f.turn,wide:f.wide,high:f.high,worker},nom};
 candidates.push(row);byKey.set([piece,b.nth,id].join('|'),row.tag);
}
console.log('exact packed outward source owners',candidates.length,'first',candidates[0]?.piece);
const shots=[],MS={save:x=>x,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(p,facing,pitch,d=20){const f=facing*Math.PI/180,q=pitch*Math.PI/180;return[p[0]+Math.sin(f)*Math.cos(q)*d,p[1]+Math.sin(q)*d,p[2]+Math.cos(f)*Math.cos(q)*d]}}, zones=[];
for(const path of ['tools/media/shots/golden.js','tools/media/shots/zone.js'])runInNewContext(gitRead(path).toString(),{MS,MEDIA_SECTIONS:{},MEDIA_SHOTS:shots},{timeout:2000});
function mark(m){if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/');const a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a}
const lensNames=['golden/train-bridge','zone/golden-carp','golden/tea-hill','golden/whole-city'];
const cams=[];for(const id of lensNames){const shot=shots.find(x=>x.id===id);assert(shot,id);const raw=await shot.setup(null,null),o=raw.o;let rec;
 if(raw.pos){const h=o.him?mark(o.him).at:{x:raw.pos[0],y:raw.pos[1]-3,z:raw.pos[2]};rec={id,hero:h,eye:raw.pos,at:raw.at,fov:o.fov,source:'current authored fixed lens'};}
 else {const m=mark(raw.mark),feet=m.at,phys=await Physics.create(),used=[];for(const id of cellsNear(feet.x,feet.y,feet.z,18))if(cells.has(id)){phys.addCell(id,cells.solid(id));used.push(id)}phys.step();const cam=new SpringCamera(phys);cam.shakes=0;const heading=o.look!==undefined?o.look*Math.PI/180:m.facing;cam.yaw=heading+Math.PI;cam.pitch=(o.pitch??-5.729578)*Math.PI/180;cam.shot.boom=o.d?.zoom??o.zoom??1;cam.shot.rise=o.rise??0;for(let i=0;i<120;i++)cam.update(1/60,feet,1.6);const eye=[cam.eye.x,cam.eye.y,cam.eye.z],p=cam.look.pitch,y=cam.look.yaw,at=[eye[0]-Math.sin(y)*Math.cos(p)*20,eye[1]+Math.sin(p)*20,eye[2]-Math.cos(y)*Math.cos(p)*20];rec={id,hero:feet,eye,at,fov:o.d?.fov??o.fov??cam.fov,source:'current authored mark and stock collision SpringCamera',localCells:used,arm:cam.arm};phys.world.free();}
 cams.push(rec);
}
writeFileSync(join(out,'publish','owner-register.json.gz'),gzipSync(JSON.stringify({nativeInfo,palette:city.palette,candidates,sourceFrontSHA256:hash(frontBytes)}),{level:9,mtime:0}));
mkdirSync(join(out,'work'),{recursive:true});
const receipt=[];
for(const r of cams){const e={x:r.eye[0],y:r.eye[1],z:r.eye[2]},near=new CellStream({}, {has:id=>cells.has(id)}).wanted(r.hero,{x:0,y:0,z:0}),risk=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(e,x.box),away(r.hero,x.box))<=130);
 const covered=b=>risk.some(x=>coveredBy(b.was??b,x.covers)),sky=b=>coveredBy(b.was??b,skylineCard.covers);
 const cam=new THREE.PerspectiveCamera(r.fov,1.6,.1,2400);cam.position.fromArray(r.eye);cam.lookAt(new THREE.Vector3(...r.at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const name=r.id.replace('/','-'),scene=join(out,'work',name+'.scene');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,nearCells=0,selected=0,risks=0;const bank=[];
 for(const id of cells.ids){const inNear=near.has(id),keep=b=>inNear||showsFar(b),bs=cells.solid(id).boxes.filter(keep),m=cells.make(id,b=>!keep(b)).mesh;if(!m.idx.length)continue;const stock=meshHash(m);
  const g=toGeometry(m);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));if(!frustum.intersectsBox(bbox)){g.dispose();continue}g.dispose();
  // Keep all native stock geometry (including potentially covered FAR source boxes) in the CPU visibility context to avoid counting targets through a missing foreground district cover. Exclude those target owners from edits.
  const tags=new Float32Array(m.pos.length/3);tags.fill(-1);
  const masks=[];
  if(!inNear)for(let i=0;i<bs.length;i++){const b=bs[i],p=city.city.pieces[b.piece],k=[p?.id,b.nth,id].join('|'),tag=byKey.get(k);if(tag===undefined)continue;if(covered(b)||sky(b)){risks++;continue}tags.fill(tag,i*24+16,i*24+20);selected++;masks.push({tag,vertex:i*24+16});}
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),tags,m.idx])appendFileSync(scene,buf(arr));
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;nearCells+=+inNear;assert.equal(meshHash(m),stock);bank.push({id,near:inNear,vertices:pos.length/3,triangles:m.idx.length/3,stockSHA256:stock,tags:masks});
 }
 receipt.push({...r,W:1280,H:800,triangles,vertices,cells:ncells,nearCells,selectedOwners:selected,heldCoverOwners:risks,bank});
 console.log(r.id,'tri',triangles,'cells',ncells,'near',nearCells,'selected',selected,'cover held',risks);
}
writeFileSync(join(out,'publish','native-source-receipt.json'),JSON.stringify({nativeInfo,scope:'Current exact source original native geometry and original authored desktop cameras. Stock context includes potential covered source as conservative occluders; mask excludes all such candidate owners. No actor/dressing/actual live game claim. Only candidate outward quad tags, geometry unchanged.',sourceFrontSHA256:hash(frontBytes),sourceHashes:currentHashes(),candidates:candidates.length,receipts:receipt},null,2)+'\n');
