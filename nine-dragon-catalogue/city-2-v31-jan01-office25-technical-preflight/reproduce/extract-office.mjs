import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo,gitRead,currentHashes} from './native-current.mjs';
const root=process.argv[2],out=process.argv[4]||'/tmp/nd2-tower-rebuild/office';
const {joinMesh}=await mod('src/page/cells.ts'),{CityFronts,nameOf,hash:sourceHash}=await mod('src/fronts/plain.ts'),{CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{CARDS,EVERY,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts'),{Physics}=await mod('src/core/physics.ts'),{SpringCamera}=await mod('src/actors/camera.ts'),{cellsNear}=await mod('src/core/space.ts');const THREE=await import(pathToFileURL(join(root,'node_modules/three/build/three.webgpu.js')));
settle(()=>true);
const sourceFrontPath='src/zone/city/fronts/878defec.fronts',frontBytes=gitRead(sourceFrontPath),frontFile=frontBytes[0]===31&&frontBytes[1]===139?gunzipSync(frontBytes):frontBytes;
const fronts=new CityFronts(new Uint8Array(frontFile)),fCache=new Map();
const groups=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(!p)continue;const k=String(p.id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({id,b,p});}
const rows=[],byKey=new Map(),stats={allCode25NativeRows:0,allCode25UniqueOwners:0,nonWhole:0,gate:0,small:0,worker:0,selected:0},buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),hash=b=>createHash('sha256').update(b).digest('hex'),meshHash=m=>hash(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.idx),buf(m.paint??new Uint8Array())]));
for(const [piece,all] of groups){const paintRows=all.filter(r=>r.b.paint?.as===25);if(!paintRows.length)continue;stats.allCode25NativeRows+=paintRows.length;stats.allCode25UniqueOwners++;
 if(all.length!==1){stats.nonWhole++;continue}const {id,b,p}=all[0];
 if(b.paint?.as!==25||b.paint.pitch||!showsFar(b)||!showsFar(b,THIN_PHONE)||b.near||b.inside||b.was||b.hull||b.room||b.since||Math.abs(b.rot?.x??0)+Math.abs(b.rot?.z??0)>.00001){stats.gate++;continue}
 if(b.hy*2<6||Math.max(b.hx,b.hz)*2<4){stats.small++;continue}
 if(!fCache.has(id))fCache.set(id,new Set(fronts.in(id).map(f=>f.id.slice(0,f.id.lastIndexOf(' ')))));
 if(fCache.get(id).has(nameOf(b))){stats.worker++;continue}
 const m=joinMesh([b],undefined,[0,0,0]);assert(m.paint&&m.pos.length===72&&m.idx.length===36);const faces=[];
 for(const face of [0,1,4,5]){const vi=Array.from({length:4},(_,i)=>face*4+i),N=Array.from(m.nrm.slice(face*16,face*16+3)).map(v=>v/127),pos=vi.map(i=>Array.from(m.pos.slice(i*3,i*3+3))),own=m.paint[vi[0]*3+2];assert(Math.abs(N[1])<.001);
   const alongAxis=Math.abs(N[0])>Math.abs(N[2])?2:0,lo=Math.min(...pos.map(v=>v[alongAxis])),hi=Math.max(...pos.map(v=>v[alongAxis])),yl=Math.min(...pos.map(v=>v[1])),yh=Math.max(...pos.map(v=>v[1]));
   const panes=[];for(let row=Math.floor(yl/3.8);row<Math.ceil(yh/3.8);row++)for(let col=Math.floor(lo/1.6);col<Math.ceil(hi/1.6);col++){const deskCol=Math.floor(col/2),toneSeed=col+row*131+own*17+500,deskSeed=deskCol+9000+row*37+own*13;
    panes.push({col,row,deskCol,toneSeed,deskSeed,originalPaneTone:sourceHash(toneSeed),originalDesk:sourceHash(deskSeed),lit:sourceHash(deskSeed)>=.88});
   }
   faces.push({face,normal:N,pos,own,alongAxis,alongRange:[lo,hi],heightRange:[yl,yh],area:Math.hypot(pos[1][0]-pos[0][0],pos[1][1]-pos[0][1],pos[1][2]-pos[0][2])*Math.hypot(pos[3][0]-pos[0][0],pos[3][1]-pos[0][1],pos[3][2]-pos[0][2]),panes})
 }
 const r={tag:rows.length,piece,sourceNth:b.nth,pieceIndex:b.piece,group:p.g,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint,sourceHash:meshHash(m),workerFrontMatches:0,faces};rows.push(r);byKey.set([piece,b.nth,id].join('|'),r.tag);stats.selected++;
}
console.log(stats,'source groups',new Set(rows.map(r=>r.group)).size);
const shots=[],MS={save:x=>x,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(p,facing,pitch,d=20){const f=facing*Math.PI/180,q=pitch*Math.PI/180;return[p[0]+Math.sin(f)*Math.cos(q)*d,p[1]+Math.sin(q)*d,p[2]+Math.cos(f)*Math.cos(q)*d]}};
for(const path of ['tools/media/shots/golden.js','tools/media/shots/zone.js'])runInNewContext(gitRead(path).toString(),{MS,MEDIA_SECTIONS:{},MEDIA_SHOTS:shots},{timeout:2000});
function mark(m){if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/'),a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a}
const lensNames=['zone/golden-carp','zone/goodnight-bridge','golden/tea-hill','golden/train-bridge'];
const cams=[];for(const id of lensNames){const shot=shots.find(x=>x.id===id);assert(shot,id);const raw=await shot.setup(null,null),o=raw.o;let rec;
 if(raw.pos){const h=o.him?mark(o.him).at:{x:raw.pos[0],y:raw.pos[1]-3,z:raw.pos[2]};rec={id,hero:h,eye:raw.pos,at:raw.at,fov:o.fov,source:'current authored fixed lens'};}
 else {const m=mark(raw.mark),feet=m.at,phys=await Physics.create(),used=[];for(const id of cellsNear(feet.x,feet.y,feet.z,18))if(cells.has(id)){phys.addCell(id,cells.solid(id));used.push(id)}phys.step();const cam=new SpringCamera(phys);cam.shakes=0;const heading=o.look!==undefined?o.look*Math.PI/180:m.facing;cam.yaw=heading+Math.PI;cam.pitch=(o.pitch??-5.729578)*Math.PI/180;cam.shot.boom=o.d?.zoom??o.zoom??1;cam.shot.rise=o.rise??0;for(let i=0;i<120;i++)cam.update(1/60,feet,1.6);const eye=[cam.eye.x,cam.eye.y,cam.eye.z],p=cam.look.pitch,y=cam.look.yaw,at=[eye[0]-Math.sin(y)*Math.cos(p)*20,eye[1]+Math.sin(p)*20,eye[2]-Math.cos(y)*Math.cos(p)*20];rec={id,hero:feet,eye,at,fov:o.d?.fov??o.fov??cam.fov,source:'current authored mark and stock collision SpringCamera',localCells:used,arm:cam.arm};phys.world.free();}
 cams.push(rec);
}
writeFileSync(join(out,'publish','office-owner-and-pane-register.json.gz'),gzipSync(JSON.stringify({nativeInfo,palette:city.palette,stats,rows,sourceFrontSHA256:hash(frontBytes)}),{level:9,mtime:0}));
const receipt=[];
for(const r of cams){const e={x:r.eye[0],y:r.eye[1],z:r.eye[2]},near=new CellStream({}, {has:id=>cells.has(id)}).wanted(r.hero,{x:0,y:0,z:0}),risk=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(e,x.box),away(r.hero,x.box))<=130);
 const covered=b=>risk.some(x=>coveredBy(b.was??b,x.covers)),sky=b=>coveredBy(b.was??b,skylineCard.covers);
 const cam=new THREE.PerspectiveCamera(r.fov,1.6,.1,2400);cam.position.fromArray(r.eye);cam.lookAt(new THREE.Vector3(...r.at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const name=r.id.replace('/','-'),scene=join(out,'work',name+'.scene');writeFileSync(scene,'');let triangles=0,vertices=0,ncells=0,nearCells=0,selected=0,risks=0;const bank=[];
 for(const id of cells.ids){const inNear=near.has(id),keep=b=>inNear||showsFar(b),bs=cells.solid(id).boxes.filter(keep),m=cells.make(id,b=>!keep(b)).mesh;if(!m.idx.length)continue;const stock=meshHash(m);
  const g=toGeometry(m);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));if(!frustum.intersectsBox(bbox)){g.dispose();continue}g.dispose();
  const tags=new Float32Array(m.pos.length/3);tags.fill(-1);const masks=[];
  if(!inNear)for(let i=0;i<bs.length;i++){const b=bs[i],p=city.city.pieces[b.piece],k=[p?.id,b.nth,id].join('|'),tag=byKey.get(k);if(tag===undefined)continue;if(covered(b)||sky(b)){risks++;continue}for(const face of rows[tag].faces){tags.fill(tag,i*24+face.face*4,i*24+face.face*4+4)}selected++;masks.push({tag,vertex:i*24});}
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];const head=new Uint32Array([pos.length/3,m.idx.length,inNear?1:0]);for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),tags,m.idx])appendFileSync(scene,buf(arr));
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;nearCells+=+inNear;assert.equal(meshHash(m),stock);bank.push({id,near:inNear,vertices:pos.length/3,triangles:m.idx.length/3,stockSHA256:stock,tags:masks});
 }
 receipt.push({...r,W:1280,H:800,triangles,vertices,cells:ncells,nearCells,selectedOwners:selected,heldCoverOwners:risks,bank});
 console.log(r.id,'tri',triangles,'cells',ncells,'near',nearCells,'selected',selected,'cover held',risks);
}
writeFileSync(join(out,'publish','office-native-source-receipt.json'),JSON.stringify({nativeInfo,scope:'Current exact source original native geometry and original authored desktop cameras. Stock context includes potential covered source as conservative occluders; mask excludes all such candidate owners. No actor/dressing/actual live game claim. Only candidate upright source quad tags, geometry unchanged.',sourceFrontSHA256:hash(frontBytes),sourceHashes:currentHashes(),stats,receipts:receipt},null,2)+'\n');
