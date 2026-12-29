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
const {joinMesh}=await mod('src/page/cells.ts');
const {runInNewContext}=await import('node:vm');
const spec={as:68,tint:224,y:[192.02,249.28],east:-152.2,south:16.9,x:[-173.015,-152.185],z:[4.285,16.915],planeEpsilon:.015};
const row=256499,id='1,3,4',records=[],batches=[];
for(const key of cells.ids) for(const b of cells.solid(key).boxes){
 if(b.paint?.as!==68||b.paint?.tint!==224)continue;
 const m=joinMesh([b],undefined,[0,0,0]);
 for(let f=0;f<6;f++){
  const v=4*f,p=Array.from({length:4},(_,a)=>Array.from(m.pos.slice(3*(v+a),3*(v+a)+3)));
  const n=Array.from(m.nrm.slice(v*4,v*4+3)), own=m.paint[v*3+2];
  const overlap=(i,lo,hi)=>Math.min(...p.map(a=>a[i]))<=hi&&Math.max(...p.map(a=>a[i]))>=lo;
  const isEast=n[0]>125&&overlap(0,spec.east-.015,spec.east+.015)&&overlap(2,...spec.z);
  const isSouth=n[2]>125&&overlap(2,spec.south-.015,spec.south+.015)&&overlap(0,...spec.x);
  if((isEast||isSouth)&&overlap(1,...spec.y))records.push({key,row:b.nth,own,n,p,side:isEast?'east':'south',far:showsFar(b)});
 }
}
const target=records.filter(r=>r.row===row&&r.key===id);
assert.equal(target.length,2); assert.ok(target.every(r=>r.far&&r.own===target[0].own));
assert.equal(records.filter(r=>r.own===target[0].own).length,2);
for(const k of [id,'1,2,4']){
 const near=cells.make(k).mesh,far=cells.make(k,b=>!showsFar(b)).mesh;
 batches.push({cell:k,nearTriangles:near.idx.length/3,farTriangles:far.idx.length/3});
}
const shots=[],MS={along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(readFileSync(join(root,'tools/media/shots/v3.js'),'utf8'),{MS,MEDIA_SECTIONS:{},MEDIA_SHOTS:shots},{timeout:1000});
const projected=[];
for(const shot of shots.filter(s=>['v3/market','v3/flight'].includes(s.id))){
 const {pos,at,o}=shot.setup(null,null),cam=new THREE.PerspectiveCamera(o.fov,1.6,.1,2400); cam.position.fromArray(pos);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
 const px=p=>new THREE.Vector3(...p).project(cam).multiply(new THREE.Vector3(720,450,0));
 for(const side of ['east','south']){
  const p=side==='east'?[-152.2,241,10.6]:[-159,241,16.9],q=[p[0],p[1]+1.1,p[2]],r=side==='east'?[p[0],p[1],p[2]+1.15]:[p[0]+1.15,p[1],p[2]];
  projected.push({shot:shot.id,side,distance:Math.hypot(...p.map((a,i)=>a-pos[i])),courseHeightPixels:px(q).distanceTo(px(p)),pierWidthPixels:px(r).distanceTo(px(p))});
 }
}
// World-point probes. A geometric hit is not proof of final rendering; district replacement and dress are absent.
const s=shots.find(s=>s.id==='v3/market'),{pos,at,o}=s.setup(null,null);
const camera=new THREE.PerspectiveCamera(o.fov,1.6,.1,2400);
camera.position.fromArray(pos);camera.lookAt(new THREE.Vector3(...at));camera.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
const hero=o.him,stream=new CellStream({}, {has:k=>cells.has(k)}),near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const opts=cells.ids.flatMap(k=>{
 const filter=near.has(k)?undefined:b=>!showsFar(b),m=cells.make(k,filter).mesh,g=toGeometry(m),mesh=new THREE.Mesh(g,mat);
 mesh.position.fromArray(m.at);mesh.updateMatrixWorld();g.computeBoundingBox();
 const bounds=g.boundingBox.clone().translate(mesh.position);
 if(!frustum.intersectsBox(bounds)){g.dispose();return [];}
 const b=cells.solid(k).boxes;
 return [{k,mesh,bounds,boxes:filter?b.filter(x=>!filter(x)):b}];
});
const bands=[];
for(const side of ['east','south']) for(const [detail,y] of [['lower course',232],['upper course',244],['parapet',248.45]]){
 let clear=0,blocked=0,offscreen=0;const blockers={};
 const start=side==='east'?4.3:-173,end=side==='east'?16.9:-152.2;
 for(let i=0;i<16;i++) for(const dy of [-.26,0,.26]){
  const a=start+(i+.5)/16*(end-start);
  const dst=new THREE.Vector3(...(side==='east'?[-152.2,y+dy,a]:[a,y+dy,16.9]));
  const screen=dst.clone().project(camera);
  if(Math.max(Math.abs(screen.x),Math.abs(screen.y))>1){offscreen++;continue;}
  const d=dst.distanceTo(camera.position),ray=new THREE.Raycaster(camera.position,dst.sub(camera.position).normalize(),0,d+.12);
  let best=null,w=null;const scratch=new THREE.Vector3();
  for(const j of opts){
   const hit=ray.ray.intersectBox(j.bounds,scratch);
   if(!hit||(!j.bounds.containsPoint(ray.ray.origin)&&hit.distanceTo(ray.ray.origin)>Math.min(best?.distance??Infinity,d+.12)))continue;
   const f=ray.intersectObject(j.mesh)[0];if(f&&(!best||f.distance<best.distance)){best=f;w=j;}
  }
  const key=best&&w.boxes[Math.floor(best.face.a/24)]?.nth;
  if(key===row&&Math.abs(best.distance-d)<.12)clear++;
  else {blocked++;blockers[String(key??'terrain/other')]=(blockers[String(key??'terrain/other')]??0)+1;}
 }
 bands.push({side,detail,y,clear,blocked,offscreen,blockers});
}
assert.ok(bands.filter(b=>b.detail==='upper course').some(b=>b.clear>0));
writeFileSync(process.argv[4],JSON.stringify({pin:'049726043ac62e634b1e81867733ae8253763554',releaseSHA256,spec,row,id,target,candidateFaces:records.length,batches,projected,bands},null,2)+'\n');
console.log(JSON.stringify({own:target[0].own,candidateFaces:records.length,projected,bands}));
