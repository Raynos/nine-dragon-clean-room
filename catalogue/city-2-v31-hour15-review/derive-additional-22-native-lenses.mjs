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
const selected=['zone/cloud-gardens','zone/still-pool','zone/tea-terraces','zone/rain-garden','zone/kite-makers','zone/bell-round','zone/kite-fall','zone/mask-yard','zone/coffin-makers','zone/coffin-row','zone/bird-market','zone/temple-street','zone/foundry','zone/floating-market','zone/sail-yard','zone/black-streets','zone/drowned-market','zone/first-station','golden/wind-engines','golden/moon-gate','golden/kites','golden/coils'];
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
