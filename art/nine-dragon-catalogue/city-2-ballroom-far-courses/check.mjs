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
import {runInNewContext} from 'node:vm';
const shots=[];
const MS={along(pos,facing,pitch,far=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*far,pos[1]+Math.sin(p)*far,pos[2]+Math.cos(f)*Math.cos(p)*far];},lens(_m,_a,pos,at,o){return {pos,at,o}}};
runInNewContext(readFileSync(join(root,'tools/media/shots/v3.js'),'utf8'),{MS,MEDIA_SHOTS:shots,MEDIA_SECTIONS:{}},{timeout:1000});
assert.equal(shots.length,9);
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), stream=new CellStream({}, {has:k=>cells.has(k)});
const width=1440,height=900, mv=p=>new THREE.Vector3(...p);
const {A,B,C,D,moved}=await mod('src/districts/four-towers/plan.ts');
const {card}=await mod('src/districts/four-towers/card.ts');
const west=(id,a,b,x,z,w,t=null)=>({id,y:[a,b],points:[.16,.5,.84].flatMap(h=>[-.6,0,.6].map(q=>{const p=t?moved(t,x,z+w*q):{x,z:z+w*q};return [p.x,a+(b-a)*h,p.z]}))});
const sections=[
 west('ballroom-lower',340,368,A.x-13,A.z,13),west('ballroom-upper',373.2,400,A.x-12,A.z,12),
 ...B.bodies.map(([x,d,w,a,b],i)=>west('garden-'+(i+1),a,b,x-d,B.z,w)),
 ...C.slabs.map(([off,top],i)=>west('twin-slab-'+(i+1),C.podium,top,A.x+off-C.deep,A.z,13,C)),
 ...D.bodies.map(([q,a,b],i)=>west('gold-cross-'+(i+1),a,b,A.x-q,A.z,q,D))
];
const bench=new Map();const meshFor=(id,near)=>{
 const key=id+':'+near;if(bench.has(key))return bench.get(key);
 const m=cells.make(id,near?undefined:b=>!showsFar(b)).mesh,g=toGeometry(m);
 g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);
 const boxes=cells.solid(id).boxes.filter(b=>near||showsFar(b));
 const item={id,mesh,raw:m,near,boxes};bench.set(key,item);return item;
};
function ray(all,eye,d,max){
 const r=new THREE.Raycaster(eye,d,0,max);let hit=null;
 for(const t of all){const h=r.intersectObject(t.mesh)[0];if(h&&(!hit||h.distance<hit.h.distance))hit={h,t};}
 if(!hit)return null;
 const {h,t}=hit, vi=h.face.a;
 return {cell:t.id,near:t.near,range:+h.distance.toFixed(2),world:h.point.toArray().map(x=>+x.toFixed(2)),normal:h.face.normal.toArray().map(x=>+x.toFixed(4)), solid:(()=>{const b=t.boxes[Math.floor(vi/24)];return b?{nth:b.nth??null,mid:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],paint:b.paint}:null;})(),kind:t.raw.nrm[vi*4+3]&127,paint:t.raw.paint?[...t.raw.paint.slice(vi*3,vi*3+3)]:null};
}
const dist=(k,min,max)=>Math.max(min-k,k-max,0), distanceToCard=p=>Math.hypot(...['x','y','z'].map((k,i)=>dist(p[i],card.box.min[k],card.box.max[k])));
const testShots=shots.map(s=>({...s,...s.setup(null,null),source:'game-authored v3 camera'}));
testShots.push({id:'diagnostic-west',source:'synthetic alignment; not a playable camera',pos:[-56,373,-138],at:[147,388,-176],o:{fov:46}});
const result=[], courseSamples=[348,360].flatMap(y=>[-131.6,-123.769,-116].map(z=>[136.2+(z+123.769)*.00317,y,z]));
const matchesScope=h=>!!(h?.solid?.nth===259702&&h.normal[0]<-.99&&h.kind===25&&h.paint?.[0]===140&&h.paint?.[2]===221);

for(const s of testShots){
 const eye=mv(s.pos), hero=(s.o.him??[s.pos[0],s.pos[1]-3,s.pos[2]]).slice(0,3);
 const wanted=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
 const cam=new THREE.PerspectiveCamera(s.o.fov,width/height,.1,2400);
 cam.position.copy(eye);cam.lookAt(mv(s.at));cam.updateMatrixWorld();
 const dist=distanceToCard(hero), all=cells.ids.map(id=>meshFor(id,wanted.has(id)));
 const courses=courseSamples.map(p=>{const point=mv(p),q=point.clone().project(cam),delta=point.sub(eye),range=delta.length();if(q.x < -1||q.x > 1||q.y < -1||q.y > 1||q.z < -1||q.z > 1)return {p,class:'out-of-frame'};const h=ray(all,eye,delta.normalize(),range+1), shifted=mv([p[0],p[1]+1.1,p[2]]).project(cam);return {p,class:matchesScope(h)?'matched-original-face':'blocked-or-other',range:+range.toFixed(2),widthPx:+(Math.abs(shifted.y-q.y)*height/2).toFixed(2),hit:h};});
 const results=sections.map(sec=>{
  const samples=sec.points.map(p=>{
   const v=mv(p),q=v.clone().project(cam),d=v.sub(eye),range=d.length();
   if(q.x < -1||q.x > 1||q.y < -1||q.y > 1||q.z < -1||q.z > 1)return {p,class:'out-of-frame'};
   const hit=ray(all,eye,d.normalize(),range+3);
   const classification=hit?Math.abs(hit.range-range)<=2.2?'target-band':hit.range<range?'occluded':'behind-target':'no-base-hit';
   return {p,class:classification,hit,range:+range.toFixed(2),pixel:[+((1+q.x)*width/2).toFixed(1),+((1-q.y)*height/2).toFixed(1)]};
  });
  const classes={};for(const r of samples)classes[r.class]=(classes[r.class]??0)+1;
  return {section:sec.id,classes,samples};
 });
 result.push({id:s.id,source:s.source,pos:s.pos,at:s.at,hero,fov:s.o.fov,boxDistance:+dist.toFixed(2),districtBand:dist<90?'fetch':dist>130?'outside-retain':'hysteresis',courses,results});
}
assert.equal(result.length,10);
assert.ok(result.find(s=>s.id==='v3/canyon').courses.some(t=>t.class==='matched-original-face'));
const matched=result.flatMap(s=>s.results.flatMap(r=>r.samples.filter(t=>t.class==='target-band').map(t=>({shot:s.id,section:r.section,...t}))));
assert.ok(matched.length>0,'ensure positive control of native first hit');
console.log(JSON.stringify({matches:matched.length,shots:result.map(s=>[s.id,s.districtBand,s.results.map(r=>[r.section,r.classes]).filter(([_,c])=>c['target-band'])])},null,2));
writeFileSync(process.argv[4], JSON.stringify({releaseSHA256,sections,viewport:[width,height],cells:cells.ids.length,result},null,2)+'\n');
