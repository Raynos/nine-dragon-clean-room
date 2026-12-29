import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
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
const fileBytes=gunzipSync(readFileSync(process.argv[3]));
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
const entries=roofs.filter(r=>['aerial','tank','tanks','awning'].includes(KINDS[r[0]].name)).map(r=>{
 const kind=KINDS[r[0]].name, parts=thing(r,()=>0), targets=kind==='aerial'?parts.slice(0,3):kind==='tank'?parts.slice(2,5):kind==='tanks'?parts.slice(1,7):parts.slice(4,8);
 const coords=targets.map(b=>[b.x,b.y,b.z]), any=coords.reduce((a,b)=>a.map((v,i)=>v+b[i]/coords.length),[0,0,0]);
 const ids=[...new Set(coords.map(p=>cellOf(...p)))];
 const samples=kind==='aerial'?[any,...coords]:[any];
 // A nominal signature dimension, not a measured output bound (poles: hypothetical 26 cm; others: broad form).
 const span={aerial:.26,tank:1.9,tanks:3.8,awning:3.6}[kind];
 return {id:index.get(r),r,kind,ids,samples,anchor:any,span};
});
const geomCache=new Map(), toMesh=(id,near)=>{
 const key=id+':'+near;if(geomCache.has(key))return geomCache.get(key);
 const m=cells.make(id,near?undefined:(b=>!showsFar(b))).mesh;
 const g=toGeometry(m);g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);
 geomCache.set(key,mesh);return mesh;
};
const report=[];
for(const shot of shots){
 const {pos,at,o}=shot.setup(null,null), hero=(o.him??[pos[0],pos[1]-3,pos[2]]).slice(0,3), eye=mv(pos), v={x:0,y:0,z:0}, wanted=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},v);
 const camera=new THREE.PerspectiveCamera(o.fov,width/height,.1,2400); camera.position.copy(eye);camera.lookAt(mv(at));camera.updateMatrixWorld();
 const view=p=>{const pt=mv(p), math=pt.clone().applyMatrix4(camera.matrixWorldInverse);const q=pt.project(camera);return [(q.x+1)*width/2,(1-q.y)*height/2,-math.z];};
 const tests=[];let inFrame=0, inNear=0;
 const all=cells.ids.map(id=>[id,toMesh(id,wanted.has(id))]);
 for(const e of entries){
  const [x,y,depth]=view(e.anchor);if(depth<1||x<0||x>=width||y<0||y>=height)continue;
  inFrame++;
  if(e.ids.some(id=>wanted.has(id))){inNear++;continue;}
  const hits=[];
  for(const p of e.samples){
   const vect=mv(p).sub(eye), distance=vect.length(), ray=new THREE.Raycaster(eye,vect.normalize(),0,distance-.35);
   let hit=null;
   for(const [id,mesh] of all){const nearest=ray.intersectObject(mesh)[0];if(nearest&&(!hit||nearest.distance<hit.distance))hit={id,distance:nearest.distance};}
   hits.push(hit?[hit.id,+hit.distance.toFixed(2)]:null);
  }
  // For large opaque parts a center ray usually strikes the item itself;
  // label hits within the source footprint as ambiguous rather than occluded.
  const range=Math.hypot(...e.anchor.map((v,i)=>v-pos[i])), clear=hits.filter(h=>!h).length;
  const cls=clear===hits.length?'clear':clear>0?'partial':(hits[0]&&range-hits[0][1]<e.span+1?'target-or-nearby':'blocked');
  tests.push({id:e.id,kind:e.kind,row:e.r,cells:e.ids,pixel:[+x.toFixed(1),+y.toFixed(1)],range:+range.toFixed(2),nominalWidthPx:+((height/2)/Math.tan(o.fov*Math.PI/360)*e.span/depth).toFixed(2),classification:cls,rays:hits});
 }
 const counts={};for(const t of tests)counts[t.classification]=(counts[t.classification]??0)+1;
 report.push({shot:shot.id,title:shot.title,pos,at,hero,fov:o.fov,nearCells:wanted.size,inFrame,inNear,counts,tests});
 console.log(shot.id, inFrame, inNear, counts);
}
writeFileSync(process.argv[4],JSON.stringify({sourcePin:'049726043ac62e634b1e81867733ae8253763554',viewport:[width,height],cells:cells.ids.length,roofs:roofs.length,cityHasBakedVisibility:!!city.seen,shots:report},null,2)+'\n');
