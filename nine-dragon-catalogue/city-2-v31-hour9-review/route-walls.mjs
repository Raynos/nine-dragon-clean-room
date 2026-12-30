import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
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
const family=(code)=>code===25?'glass':code===80?'blind-back':code>=64&&code<=79?'homes':null;
const horizontal=new Set(['0','1','4','5']);
const map=new Map();let eligible=0;
for(const id of cells.ids){for(const [i,b] of cells.solid(id).boxes.entries()){
 const f=family(b.paint?.as), size=Math.max(b.hx,b.hz);
 if(!f||!showsFar(b)||b.inside||b.hull||b.hy<2||4*b.hy*size<60||size<2.5||b.nth===undefined)continue;
 if(b.rot&&(Math.abs(b.rot.x)>1e-5||Math.abs(b.rot.z)>1e-5))continue;
 const k=[id,i].join('/');map.set(k,{id,i,b,f,k});eligible++;
}}
console.log('eligible fragments',eligible,'source rows',new Set([...map.values()].map(v=>v.b.nth)).size,
 Object.fromEntries([...new Set([...map.values()].map(x=>x.f))].map(f=>[f,[...map.values()].filter(x=>x.f===f).length])));
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
const zoneShots=[],goldenShots=[], MEDIA_SECTIONS={};
const MS={save:level=>level,behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(gitRead('tools/media/shots/zone.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:zoneShots},{timeout:1000});
runInNewContext(gitRead('tools/media/shots/golden.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:goldenShots},{timeout:1000});
const selected=['zone/hanging-village','zone/mill-roofs','zone/lantern-terrace','zone/station-road','zone/kitchen-line','zone/west-market','zone/white-wards','zone/spiral','golden/mills','golden/hanging-houses','golden/carp-on-cables','golden/bridges','golden/train-bridge','golden/spiral-down'];
const {Physics}=await mod('src/core/physics.ts'),{SpringCamera}=await mod('src/actors/camera.ts'),{cellsNear}=await mod('src/core/space.ts');
const mark=m=>{if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/'),a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a};
const shots=[],routeReceipts=[];
for(const id of selected){
 const rawShot=[...zoneShots,...goldenShots].find(x=>x.id===id);assert(rawShot,id);
 const raw=await rawShot.setup(null,null), o=raw.o;
 if(raw.pos){const him=o.him?mark(o.him):null;shots.push({id,setup:()=>({pos:raw.pos,at:raw.at,o:{...o,him:him?[him.at.x,him.at.y,him.at.z]:undefined}})});routeReceipts.push({id,kind:'authored fixed source lens',hero:him?.at??null,eye:raw.pos,target:raw.at,fov:o.fov});continue}
 const m=mark(raw.mark),feet=m.at, phys=await Physics.create(),used=[];
 for(const id of cellsNear(feet.x,feet.y,feet.z,18)){if(cells.has(id)){phys.addCell(id,cells.solid(id));used.push(id)}}
 phys.step();
 const cam=new SpringCamera(phys);cam.shakes=0;
 const heading=o.look!==undefined?o.look*Math.PI/180:m.facing;cam.yaw=heading+Math.PI;cam.pitch=(o.pitch??-5.729578)*Math.PI/180;cam.shot.boom=o.d?.zoom??o.zoom??1;cam.shot.rise=o.rise??0;
 for(let i=0;i<120;i++)cam.update(1/60,feet,1.6);
 const pos=[cam.eye.x,cam.eye.y,cam.eye.z], p=cam.look.pitch,y=cam.look.yaw,at=[pos[0]-Math.sin(y)*Math.cos(p)*20,pos[1]+Math.sin(p)*20,pos[2]-Math.cos(y)*Math.cos(p)*20];const fov=o.d?.fov??o.fov??cam.fov;
 const rec={id,kind:'authored route mark and hold; current native SpringCamera settled in local stock source collision only',mark:raw.mark,feet,headingDegrees:heading*180/Math.PI,requestedPitch:o.pitch,zoom:cam.shot.boom,actualPitch:p,actualYaw:y,eyes:pos,target:at,arm:cam.arm,heroShown:cam.heroShown,near:cam.near,localCells:used,stockSolids:phys.counts.solids,fov};
 routeReceipts.push(rec);shots.push({id,setup:()=>({pos,at,o:{fov,him:[feet.x,feet.y,feet.z]}})});console.log(JSON.stringify(rec));phys.world.free();
}
writeFileSync(join(process.argv[4],'route-lenses.json'),JSON.stringify(routeReceipts,null,2)+'\n');
assert.equal(shots.length,selected.length);
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
const stream=new CellStream({}, {has:id=>cells.has(id)}), cache=new Map();
const candidate=new Map();
for(const item of map.values()){
 const xs=candidate.get(item.id)??new Map();xs.set(item.b,item);candidate.set(item.id,xs);
}
function getMesh(id,near){
 const key=id+':'+near;if(cache.has(key))return cache.get(key);
 const filtered=cells.solid(id).boxes.filter(b=>near||showsFar(b)), m=cells.make(id,near?undefined:b=>!showsFar(b)).mesh;
 const g=toGeometry(m);g.computeBoundingSphere();g.computeBoundingBox();
 const mesh=new THREE.Mesh(g,material);mesh.position.fromArray(m.at);mesh.updateMatrixWorld(true);
 const bounds=g.boundingBox.clone().translate(mesh.position), kind=candidate.get(id);
 const out={id,near,mesh,bounds,targets:new Map(kind?filtered.flatMap((b,i)=>kind.has(b)?[[i,kind.get(b)]]:[]):[])};
 cache.set(key,out);return out;
}
const distance=(p,b)=>Math.hypot(...['x','y','z'].map((k,i)=>Math.max(b.min[k]-p[i],p[i]-b.max[k],0)));
const pointIn=(p,b)=>p.every((x,i)=>x>=b.min[['x','y','z'][i]]&&x<=b.max[['x','y','z'][i]]);
const cardVolume=c=>['x','y','z'].reduce((a,k)=>a*(c.box.max[k]-c.box.min[k]),1);
const cards=EVERY.filter(c=>c.id!=='skyline'&&!c.story&&c.open).sort((a,b)=>cardVolume(a)-cardVolume(b)||a.id.localeCompare(b.id));
const coverLists=cards.filter(c=>c.covers?.length);
const byRow=new Map();
for(const k of map.values()){
 const group=byRow.get(k.b.nth)??[];group.push(k);byRow.set(k.b.nth,group);
}
const classified=[];
for(const [row,fragments] of byRow) {
 const f=fragments[0], b=f.b, src=b.was??b, srcPt=[src.x,src.y,src.z];
 const area=4*src.hy*Math.max(src.hx,src.hz);
 const cands=cards.filter(c=>pointIn(srcPt,c.box));
 for(const q of fragments){const src=q.b.was??q.b;q.covers=coverLists.filter(c=>c.covers.some(r=>inside(spread(src),r))).map(c=>c.id);}
 const piece=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const rec={row,piece:piece?.id??null,group:piece?.g??null,family:f.f,paint:src.paint??b.paint,at:srcPt,dimensions:[2*src.hx,2*src.hy,2*src.hz],
   widthArea:area,parts:fragments.length,cells:[...new Set(fragments.map(x=>x.id))].sort(),smallestCard:cands[0]?.id??null,coverCards:[...new Set(fragments.flatMap(q=>q.covers))],placementFragments:fragments.map(q=>({cell:q.id,at:[q.b.x,q.b.y,q.b.z],size:[2*q.b.hx,2*q.b.hy,2*q.b.hz],covers:q.covers})),alwaysCovered:fragments.every(({b})=>{const src=b.was??b,s=spread(src);return skylineCard.covers.some(box=>['x','y','z'].every(k=>src[k]>=box.min[k]&&src[k]<=box.max[k])&&inside(s,box));}),samples:{}};
 for(const part of fragments)part.rec=rec;
 classified.push(rec);
}
const countWidth=36,countHeight=22;
const report=[];
const v=(x)=>new THREE.Vector3(...x);
for(const s of shots){
 const {pos,at,o}=s.setup(null,null);
 const hero=(o.him??[pos[0],pos[1]-3,pos[2]]).slice(0,3), near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
 const cam=new THREE.PerspectiveCamera(o.fov,1.6,.1,2400);cam.position.copy(v(pos));cam.lookAt(v(at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const all=cells.ids.map(id=>getMesh(id,near.has(id))).filter(t=>frustum.intersectsBox(t.bounds));
 const ray=new THREE.Raycaster();ray.near=0;ray.far=1800;
 const p=new THREE.Vector3(), hits=new Map();
 let misses=0,coveredMaybe=0,nearFirst=0;
 for(let j=0;j<countHeight;j++)for(let i=0;i<countWidth;i++){
  ray.setFromCamera(new THREE.Vector2((i+.5)*2/countWidth-1,1-(j+.5)*2/countHeight),cam);
  let closest=null,picked=null;
  for(const t of all){
   const hit=ray.ray.intersectBox(t.bounds,p);
   if(!hit||closest&& !t.bounds.containsPoint(ray.ray.origin)&&ray.ray.origin.distanceToSquared(hit)>closest.distance**2)continue;
   const a=ray.intersectObject(t.mesh)[0];if(a&&(!closest||a.distance<closest.distance)){closest=a;picked=t;}
  }
  if(!closest){misses++;continue;}
  if(picked.near){nearFirst++;continue;}
  const found=picked.targets.get(Math.floor(closest.face.a/24));if(!found||Math.abs(closest.face.normal.y)>.1)continue;
  const rec=found.rec,count=hits.get(rec.row)??{n:0,visibleCoverRisk:0,minRange:Infinity,pts:[]};
  count.n++;count.minRange=Math.min(count.minRange,closest.distance);
  if(found.covers.some(id=>distance(hero,EVERY.find(c=>c.id===id).box)<=130)){count.visibleCoverRisk++;coveredMaybe++;}
  if(count.pts.length<5)count.pts.push([i,j,...closest.point.toArray().map(x=>+x.toFixed(2)),...closest.face.normal.toArray().map(x=>+x.toFixed(3)),picked.id,found.i]);
  hits.set(rec.row,count);
 }
 for(const r of classified)if(hits.has(r.row))r.samples[s.id]=hits.get(r.row);
 report.push({id:s.id,pos,at,hero,fov:o.fov,rays:countWidth*countHeight,nearFirst,misses,firstHitCandidates:hits.size,coverRiskSamples:coveredMaybe,candidateSamples:[...hits.values()].reduce((x,c)=>x+c.n,0)});
 console.log(report.at(-1));
}
assert.ok(classified.some(r=>r.viewScore!==0&&Object.keys(r.samples).length),'route scout samples exist');
const score=r=>r.alwaysCovered?0:Object.entries(r.samples).reduce((a,[id,b])=>a+(1)*(b.n-b.visibleCoverRisk),0);
classified.sort((a,b)=>score(b)-score(a)||b.widthArea-a.widthArea||a.row-b.row);
const out=process.argv[4];
const record={pin:'1b237f686e71caf396917d14fcdac81e65257424',releaseSHA256,coarseGrid:[countWidth,countHeight],fragments:eligible,report,rows:classified.map(r=>({...r,viewScore:score(r)}))};
writeFileSync(join(out,'walls.json.gz'),gzipSync(JSON.stringify(record)));
const csv=(name,rows)=>writeFileSync(join(out,name),rows.map(r=>r.map(x=>JSON.stringify(x??'')).join(',')).join('\n')+'\n');
csv('index.csv',[['row','family','first_origin_x','first_origin_y','first_origin_z','first_width','first_height','first_depth','broadFaceM2','fragments','cells','smallest_open_card_by_box','coverCards','viewScore','firstHitViews'],
 ...record.rows.map(r=>[r.row,r.family,...r.at,...r.dimensions,+r.widthArea.toFixed(2),r.parts,r.cells.join(';'),r.smallestCard,r.coverCards.join(';'),r.viewScore,Object.keys(r.samples).join(';')])]);
csv('view-coverage.csv',[Object.keys(report[0]).filter(k=>!['pos','at','hero'].includes(k)),...report.map(r=>Object.entries(r).filter(([k])=>!['pos','at','hero'].includes(k)).map(([,v])=>v))]);
console.log(record.rows.slice(0,25).map(r=>[r.row,r.family,r.smallestCard,r.coverCards,r.at,r.viewScore,Object.fromEntries(Object.entries(r.samples).map(([k,v])=>[k,v.n]))]));
