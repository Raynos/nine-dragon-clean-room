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
// Reconstruct a perspective-correct attribute on the exact hit primitive.
// Interpolate outside the triangle for helper lanes; do not mix neighboring faces.
const scales=[1,.8,.56,.5,.4];
const derivative=(mesh,face,cam,x,y,scale)=>{
 const pos=mesh.geometry.attributes.position,tone=mesh.geometry.attributes.tone, w=Math.floor(width*scale), h=Math.floor(height*scale), sx=w/width, sy=h/height;
 const vertices=[face.a,face.b,face.c].map(i=>{
   const world=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   const clip=new THREE.Vector4(world.x,world.y,world.z,1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
   return {x:(clip.x/clip.w+1)*w/2,y:(1-clip.y/clip.w)*h/2,w:clip.w,z:tone.getZ(i)*255,height:world.y};
 });
 const [a,b,c]=vertices,det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
 const at=(px,py)=>{
   const l=((b.y-c.y)*(px-c.x)+(c.x-b.x)*(py-c.y))/det,m=((c.y-a.y)*(px-c.x)+(a.x-c.x)*(py-c.y))/det,n=1-l-m;
   const q=[l/a.w,m/b.w,n/c.w],total=q.reduce((s,v)=>s+v,0);
   return ['z','height'].map(k=>vertices.reduce((s,v,i)=>s+v[k]*q[i],0)/total);
 };
 // Fine derivatives on the 2x2 framebuffer quad associated with the sample.
 const ix=Math.floor(x*sx),iy=Math.floor(y*sy),qx=ix-ix%2+.5,qy=iy-iy%2+.5;
 const lane=at(ix+.5,iy+.5),left=at(qx,iy+.5),right=at(qx+1,iy+.5),up=at(ix+.5,qy),down=at(ix+.5,qy+1);
 const fw=(k)=>Math.abs(right[k]-left[k])+Math.abs(down[k]-up[k]);
 const side=Math.max(.004,fw(0)), soft=Math.max(.02,fw(1)), u=Math.max(0,Math.min(1,(side-.07)/.10));
 const exact=at(x*sx,y*sy), weights=new THREE.Vector3();
 const tri=new THREE.Triangle(...[face.a,face.b,face.c].map(i=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)));
 const ray=new THREE.Raycaster();ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam);
 const hit=ray.ray.intersectTriangle(tri.a,tri.b,tri.c,false,new THREE.Vector3());
 assert.ok(hit);tri.getBarycoord(hit,weights);
 const check=[face.a,face.b,face.c].reduce((sum,i,k)=>sum+weights.getComponent(k)*tone.getZ(i)*255,0);
 assert.ok(Math.abs(check-exact[0])<1e-6);
 return {scale,w,h,side,soft,far:u*u*(3-2*u),toneZ:lane[0],windowPx:1/side};
};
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
  shot.hits.push({pixel:[x,y],cell:t.id,near:t.near,row:b?.nth??null,piece:b?.piece??null,owner:b?.of??null,paint:b?.paint?.as??null,packedPaint:t.surface.paint?Array.from(t.surface.paint.slice(idx*3,idx*3+3)):null,point:h.point.toArray().map(f),distance:f(h.distance),radius:f(radius),slice:ringAt(h.point),inRing:radius>43&&radius<48&&h.point.y>=250&&h.point.y<467,center:b?[b.x,b.y,b.z]:null,face:h.faceIndex,footprint:b?.of==="2700"?scales.map(s=>derivative(t.mesh,h.face,cam,x,y,s)):null});
 }
 shots.push(shot);
}
for(const s of shots){assert.equal(s.hits.length,58);assert.ok(s.hits.slice(0,54).every(h=>h.inRing && h.owner==="2700" && h.near===false && h.row!==null));assert.ok(s.hits.slice(54).every(h=>!h.inRing));}
const stats=shots.map(s=>({eye:s.eye,cabins:s.cabins,ring:s.hits.filter(h=>h.inRing).length,cells:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.cell))],owners:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.owner))],paint:[...new Set(s.hits.filter(h=>h.inRing).map(h=>h.paint))]}));
const allSamples=shots.flatMap(s=>s.hits.filter(h=>h.inRing));
const quant=(a,p)=>a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*p)];
const overview=scales.map((scale,i)=>{
 const rows=allSamples.map(s=>s.footprint[i]), sides=rows.map(r=>r.side), blend=rows.map(r=>r.far);
 assert.ok(rows.every(r=>Object.values(r).every(Number.isFinite)));
 return {scale,dimensions:[rows[0].w,rows[0].h],count:rows.length,sideP:[0,.1,.5,.9,1].map(p=>quant(sides,p)),softP:[0,.5,1].map(p=>quant(rows.map(r=>r.soft),p)),farP:[0,.1,.5,.9,1].map(p=>quant(blend,p)),zero:blend.filter(x=>x===0).length,mixed:blend.filter(x=>x>0&&x<1).length,full:blend.filter(x=>x===1).length};
});
console.log(JSON.stringify(overview,null,2));
writeFileSync(process.argv[4],JSON.stringify({releaseSHA256,scope:'CPU stock base geometry only, not a recovered camera or live renderer',hero,yawDeg:30,pitchDeg:-8,width,height,tower:TOWER,cabins:CABINS,stats,overview,shots},null,2)+'\n');
