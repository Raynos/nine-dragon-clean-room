import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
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
const gitRead=p=>execFileSync('git',['-C',root,'show','HEAD:'+p],{maxBuffer:64*1024*1024});
const read=p=>JSON.parse(gitRead(p).toString('utf8'));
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
console.log('native roofs=',roofs.length);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=gitRead('src/zone/city/land/878defec.land');
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const {spread,inside}=await mod('src/zone/city/district.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');

// All native stock surfaces (unlike broad wall-only scout). Exact first hits,
// including near-cell occluders and roof / underside. No dressed meshes.
const {readFileSync:readBuf}=await import('node:fs');
const currentLenses=JSON.parse(readBuf(process.argv[4],'utf8'));
const wanted=new Set(['golden/train-bridge','golden/bridges','zone/hanging-village']);
const lens=currentLenses.filter(x=>wanted.has(x.id));assert.equal(lens.length,3);
const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const stream=new CellStream({}, {has:id=>cells.has(id)});
const distance=(p,b)=>Math.hypot(...['x','y','z'].map((k,i)=>Math.max(b.min[k]-p[i],p[i]-b.max[k],0)));
const qv=a=>new THREE.Vector3(...a); const results=[];
for (const c of lens) {
 const eye=c.eyes??c.eye,target=c.target,hero=Array.isArray(c.hero)?c.hero:c.hero?[c.hero.x,c.hero.y,c.hero.z]:c.feet?[c.feet.x,c.feet.y,c.feet.z]:eye;
 const wanting=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
 const cam=new THREE.PerspectiveCamera(c.fov,1.6,.1,1800);cam.position.copy(qv(eye));cam.lookAt(qv(target));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const all=[];
 for(const id of cells.ids){const near=wanting.has(id),bs=cells.solid(id).boxes.filter(b=>near||showsFar(b));
  const m=cells.make(id,near?undefined:b=>!showsFar(b)).mesh,g=toGeometry(m);g.computeBoundingSphere();g.computeBoundingBox();
  const mesh=new THREE.Mesh(g,mat);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);
  const bounds=g.boundingBox.clone().translate(mesh.position);if(frustum.intersectsBox(bounds))all.push({id,near,bs,mesh,bounds});else g.dispose();
 }
 const ray=new THREE.Raycaster();ray.near=.1;ray.far=1800;const p=new THREE.Vector3(),hits=new Map();
 let misses=0,terrain=0;const grid=[48,30];
 for(let j=0;j<grid[1];j++)for(let i=0;i<grid[0];i++){
  ray.setFromCamera(new THREE.Vector2((i+.5)*2/grid[0]-1,1-(j+.5)*2/grid[1]),cam);
  let closest=null,picked=null;for(const t of all){const hit=ray.ray.intersectBox(t.bounds,p);if(!hit||closest&&!t.bounds.containsPoint(ray.ray.origin)&&ray.ray.origin.distanceToSquared(hit)>closest.distance**2)continue;
   const a=ray.intersectObject(t.mesh)[0];if(a&&(!closest||a.distance<closest.distance)){closest=a;picked=t;}}
  if(!closest){misses++;continue;}const idx=Math.floor(closest.face.a/24),b=picked.bs[idx];if(!b){terrain++;continue;}
  const piece=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null,s=b.was??b;
  const key=piece?.id!=null?String(piece.id):'ownerless:'+picked.id+':'+b.nth+':'+[b.x,b.y,b.z].join(',');
  const orig=piece?{id:piece.id,group:piece.g,shape:piece.shape,kind:piece.kind,center:piece.c,size:piece.size,yaw:piece.yaw,look:piece.look}:null;
  const q=hits.get(key)??{key,piece:orig,rows:{},samples:0,nearHits:0,farHits:0,coveredMaybe:0,skylineMaybe:0,mind:Infinity,maxd:0};
  const rk=[picked.id,b.nth,b.x,b.y,b.z].join('|'),rec=q.rows[rk]??{cell:picked.id,row:b.nth,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],paint:b.paint,tone:b.tone??null,rot:b.rot??null,n:0,example:{}};
  rec.n++;if(rec.n===1)rec.example={screenGrid:[i,j],world:closest.point.toArray(),normal:closest.face.normal.toArray()};
  q.rows[rk]=rec;q.samples++;q[picked.near?'nearHits':'farHits']++;q.mind=Math.min(q.mind,closest.distance);q.maxd=Math.max(q.maxd,closest.distance);
  if(EVERY.some(card=>card.open&&card.covers?.some(r=>inside(spread(s),r))&&distance(hero,card.box)<=130))q.coveredMaybe++;
  if(skylineCard.covers.some(r=>inside(spread(s),r)))q.skylineMaybe++;
  hits.set(key,q);
 }
 const ranked=[...hits.values()].sort((a,b)=>b.samples-a.samples).map(r=>({...r,rows:Object.values(r.rows)}));
 assert.equal(ranked.reduce((s,r)=>s+r.samples,0)+terrain+misses,grid[0]*grid[1]);
 const result={id:c.id,eye,target,hero,grid,cells:all.length,misses,terrain,ranked};results.push(result);console.log(c.id,ranked.slice(0,12).map(r=>[r.key,r.piece?.group,r.piece?.shape,r.samples,r.nearHits,r.farHits,r.coveredMaybe,r.skylineMaybe,r.mind]));
 for(const t of all)t.mesh.geometry.dispose();
}
writeFileSync(process.argv[5],gzipSync(JSON.stringify({pin: 'b0ec1b3684f5fe68a23bcb1af2be871777c82794',scope:'Native stock near/far base geometry with source lens. All first-hit box surfaces; no admitted district meshes, no renderer/light occlusion. Covers overlap flagged, not subtracted.',releaseSHA256,results})));
