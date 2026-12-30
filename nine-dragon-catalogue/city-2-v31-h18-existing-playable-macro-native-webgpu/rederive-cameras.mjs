import {cells,nativeInfo,mod,gitRead} from './native.mjs';import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import {join} from 'node:path';
const [rankDir,out]=process.argv.slice(4);const {Physics}=await mod('src/core/physics.ts'),{SpringCamera}=await mod('src/actors/camera.ts'),{cellsNear}=await mod('src/core/space.ts'),{EVERY}=await mod('src/zone/city/district.ts');
const zoneShots=[],MEDIA_SECTIONS={},MS={save:level=>level,behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d];},lens(_m,_a,pos,at,o){return{pos,at,o}}};
runInNewContext(gitRead('tools/media/shots/zone.js').toString('utf8'),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:zoneShots},{timeout:1000});
const mark=m=>{if(Array.isArray(m))return {at:{x:m[0],y:m[1],z:m[2]},facing:m[3]*Math.PI/180};const [card,...parts]=m.split('/'),a=EVERY.find(x=>x.id===card)?.spots?.[parts.join('/')];assert.ok(a,m);return a};
const rows=[];
for(const id of ['zone/mask-yard','zone/coffin-row','zone/hanging-village']){
 const rawShot=zoneShots.find(x=>x.id===id);assert(rawShot,id);const raw=await rawShot.setup(null,null),o=raw.o;assert(!raw.pos,'route only');
 const m=mark(raw.mark),feet=m.at,phys=await Physics.create(),used=[];
 for(const id of cellsNear(feet.x,feet.y,feet.z,18)){if(cells.has(id)){phys.addCell(id,cells.solid(id));used.push(id)}}phys.step();
 const cam=new SpringCamera(phys);cam.shakes=0;const heading=o.look!==undefined?o.look*Math.PI/180:m.facing;cam.yaw=heading+Math.PI;cam.pitch=(o.pitch??-5.729578)*Math.PI/180;cam.shot.boom=o.d?.zoom??o.zoom??1;cam.shot.rise=o.rise??0;
 for(let i=0;i<120;i++)cam.update(1/60,feet,1.6);
 const pos=[cam.eye.x,cam.eye.y,cam.eye.z],p=cam.look.pitch,y=cam.look.yaw,at=[pos[0]-Math.sin(y)*Math.cos(p)*20,pos[1]+Math.sin(p)*20,pos[2]-Math.cos(y)*Math.cos(p)*20],fov=o.d?.fov??o.fov??cam.fov;
 const rec={id,mark:raw.mark,feet,headingDegrees:heading*180/Math.PI,requestedPitch:o.pitch,zoom:cam.shot.boom,actualPitch:p,actualYaw:y,eyes:pos,target:at,arm:cam.arm,heroShown:cam.heroShown,near:cam.near,localCells:used,stockSolids:phys.counts.solids,fov};
 const rank=JSON.parse(readFileSync(join(rankDir,id.replace('/','-')+'.json'),'utf8'));const old=rank.source;
 const exact=JSON.stringify(pos)===JSON.stringify(old.eye)&&JSON.stringify(at)===JSON.stringify(old.at)&&fov===old.source.fov&&JSON.stringify(feet)===JSON.stringify(old.hero);
 rows.push({sourcePin:nativeInfo.source,priorRankPin:rank.pin,exact,rec});console.log(id,exact,rec);phys.world.free();
}
writeFileSync(join(out,'current-authored-cameras.json'),JSON.stringify({nativeInfo,rows},null,2)+'\n');assert(rows.every(x=>x.exact),'one authored source camera drifted');
