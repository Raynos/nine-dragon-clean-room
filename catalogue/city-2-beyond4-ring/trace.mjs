import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {cellOf}=await mod('src/core/space.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf,KINDS,thing}=await mod('src/zone/city/roofs.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const compressed=readFileSync(process.argv[3]);
const releaseSHA256=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const fileBytes=gunzipSync(compressed);
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const raw=read('src/zone/city/roofs/878defec.json'), roofs=standing(raw,EVERY), index=new Map(raw.map((row,i)=>[row,i]));
assert.equal(roofs.length,3277);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=readFileSync(join(root,'src/zone/city/land/878defec.land'));
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const {TOWER,SILL,TOP,WIDE,face,ALL}=await mod('src/districts/new-tower/plan.ts');
const {CABINS}=await mod('src/zone/city/line-cabins.ts');
const {M}=await mod('src/metrics.ts');
const hero=[-.5,278.05,-1], yaw=Math.PI/6, pitch=-8*Math.PI/180;
const width=1440,height=900, vv=p=>new THREE.Vector3(...p), pixels=[];
for(const y of [66,120,210,292,370,413])for(const x of [344,392,445,497,549,605,659,714,748])pixels.push([x,y]);
const controls=[[120,275],[970,400],[1240,230],[920,720]]; pixels.push(...controls);
const stream=new CellStream({}, {has:id=>cells.has(id)}), desired=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const all=[];
for(const id of cells.ids){
 const near=desired.has(id);
 const surface=cells.make(id,near?undefined:b=>!showsFar(b)).mesh,g=toGeometry(surface);
 if(!g.index?.count) continue;
 g.computeBoundingSphere();
 g.computeBoundingBox();
 const mesh=new THREE.Mesh(g,material);mesh.position.fromArray(surface.at);mesh.updateMatrixWorld(true);
 all.push({id,near,mesh,box:g.boundingBox.clone().translate(mesh.position),boxes:cells.solid(id).boxes.filter(b=>near||showsFar(b)),surface});
}
const pose=(boomScale,sideDelta,heightDelta)=> {
 const cam=new THREE.PerspectiveCamera(52,width/height,.05,900);
 const forward=vv([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]);
 const right=vv([-Math.cos(yaw),0,Math.sin(yaw)]), boom=M.boomWide*(1-pitch*.28)*1.15*boomScale;
 const eye=vv(hero).add(vv([0,M.pivotWide+heightDelta,0])).addScaledVector(forward,-boom).addScaledVector(right,M.shoulderWide+sideDelta);
 cam.position.copy(eye);cam.lookAt(eye.clone().add(forward));cam.updateMatrixWorld();return cam;
};
const pixel=(cam,at)=>{const v=vv(at).project(cam);return [(v.x+1)*width/2,(1-v.y)*height/2];};
const ringAt=p=>{const a=(Math.atan2(p.z-TOWER.z,p.x-TOWER.x)+2*Math.PI)%(2*Math.PI);return Math.floor(a*TOWER.slices/(2*Math.PI));};
const f=n=>+n.toFixed(3);
const shots=[];
for(const [scale,side,rise] of [[1,0,0],[.65,-.4,-.3],[1,.45,.35],[.8,-.45,.35],[.9,.45,-.35]]){
 const cam=pose(scale,side,rise), eye=cam.position, caster=new THREE.Raycaster();
 const shot={scale,side,rise,eye:eye.toArray().map(f),cabins:CABINS.map(([at])=>pixel(cam,at).map(f)),hits:[]};
 for(const [x,y] of pixels){
  caster.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam);let top=null;
  for(const t of all){
   const p=caster.ray.intersectBox(t.box,new THREE.Vector3());
   if(!p||(top&&p.distanceTo(eye)>top.h.distance&&!t.box.containsPoint(eye)))continue;
   const h=caster.intersectObject(t.mesh)[0];
   if(h&&(!top||h.distance<top.h.distance))top={t,h};
  }
  if(!top){shot.hits.push({pixel:[x,y]});continue;}
  const {t,h}=top, idx=h.face.a, b=t.boxes[Math.floor(idx/24)], radius=Math.hypot(h.point.x-TOWER.x,h.point.z-TOWER.z);
  shot.hits.push({pixel:[x,y],cell:t.id,near:t.near,row:b?.nth??null,piece:b?.piece??null,owner:b?.of??null,paint:b?.paint?.as??null,packedPaint:t.surface.paint?Array.from(t.surface.paint.slice(idx*3,idx*3+3)):null,point:h.point.toArray().map(f),distance:f(h.distance),radius:f(radius),slice:ringAt(h.point),inRing:radius>43&&radius<48&&h.point.y>=250&&h.point.y<467,center:b?[b.x,b.y,b.z]:null});
 }
 shots.push(shot);
}
for(const s of shots){assert.equal(s.hits.length,58);assert.ok(s.hits.slice(0,54).every(h=>h.inRing && h.owner==="2700" && h.near===false && h.row!==null));assert.ok(s.hits.slice(54).every(h=>!h.inRing));}
const stats=shots.map(s=>({eye:s.eye,cabins:s.cabins,ring:s.hits.filter(h=>h.inRing).length,cells:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.cell))],owners:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.owner))],paint:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.paint))]}));
console.log(JSON.stringify({stats,sample:shots[0].hits.filter(d=>d.inRing).slice(0,12)},null,2));
writeFileSync(process.argv[4],JSON.stringify({releaseSHA256,scope:'CPU stock base geometry only, not a recovered camera or live renderer',hero,yawDeg:30,pitchDeg:-8,width,height,tower:TOWER,cabins:CABINS,stats,shots},null,2)+'\n');
