import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {designs,farDesigns,width,height} from './ward-skin.mjs';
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
// Extract only original box geometry (native data, not an inferred architectural blockout).
let targets=[], context=[];
let contextRows=new Set(), seenTargets=new Set(), scope={min:[-40,272,-181],max:[40,373,-99]};
const tower=read('src/districts/white-wards/tower.json');
const palette=city.palette;
const R=(v)=>+v.toFixed(6);
for(const id of cells.ids){
 for(const b of cells.solid(id).boxes){
  if(!showsFar(b)||b.inside||b.nth===undefined||b.hull||b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6)) continue;
  if(b.x+b.hx<scope.min[0]||b.x-b.hx>scope.max[0]||b.y+b.hy<scope.min[1]||b.y-b.hy>scope.max[1]||b.z+b.hz<scope.min[2]||b.z-b.hz>scope.max[2])continue;
  const rec={row:b.nth,owner:b.of??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null};
  context.push(rec);contextRows.add(b.nth);
  if(b.paint?.as!==80 || Math.abs(b.hx*2-width)>.002 || b.hy*2<4.8 || b.hy*2>11.1 || Math.abs(b.hz*2-2.8)>.002 || Math.abs(Math.hypot(b.x,b.z+140)-28.6)>.025)continue;
  assert(!seenTargets.has(b.nth),'duplicate source row');seenTargets.add(b.nth);
  const q=new THREE.Quaternion(b.rot.x,b.rot.y,b.rot.z,b.rot.w);
  const outward=new THREE.Vector3(0,0,1).applyQuaternion(q);
  assert.ok(outward.dot(new THREE.Vector3(b.x,0,b.z+140).normalize())>.999,'wrong face');
  const pt=[b.x+outward.x*b.hz,b.y,b.z+outward.z*b.hz];
  const nearIndex=tower.boxes.findIndex(t=>Math.hypot(t[0]-b.x,t[1]+331-b.y,t[2]-140-b.z)<.011&&Math.abs(t[3]-b.hx*2)<.015&&Math.abs(t[4]-b.hy*2)<.015&&Math.abs(t[5]-b.hz*2)<.015);
  assert.ok(nearIndex<0||tower.boxes[nearIndex].length===7,'exclude arch cuts');
  const deg=Math.atan2(outward.x,outward.z)*180/Math.PI;
  targets.push({...rec,faceCenter:pt.map(R),outward:outward.toArray().map(R),yawDeg:R(deg),scaleY:(b.hy*2)/height,nearTowerBox:nearIndex<0?null:nearIndex});
 }
}
assert.equal(targets.length,299);
assert.equal(new Set(targets.map(r=>r.row)).size,299);
const nearCount=targets.filter(r=>r.nearTowerBox!==null).length;
console.log('context',context.length,contextRows.size,'target',targets.length,'exact near tower boxes',nearCount);
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const native=[],receipt=[];
for(const [tier,ds] of [['close',designs],['far',farDesigns]])for(const d of ds){
 const s=new Shape();d.draw(s);const g=s.build();g.computeBoundingBox();const lo=g.boundingBox.min.toArray(),hi=g.boundingBox.max.toArray();
 assert.ok(lo[0]>=-width/2&&hi[0]<=width/2&&lo[1]>=-height/2&&hi[1]<=height/2&&lo[2]>=0&&hi[2]<=.321,d.id+' bounds');
 const index=Array.from(g.index.array), attrs=Object.fromEntries(Object.entries(g.attributes).sort().map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]));
 assert(index.length>0 && index.every(v=>v>=0&&v<g.attributes.position.count));
 assert(g.attributes.position.array.every(Number.isFinite));
 let zero=0;
 for(let i=0;i<index.length;i+=3){
  const p=new THREE.Vector3().fromBufferAttribute(g.attributes.position,index[i]),q=new THREE.Vector3().fromBufferAttribute(g.attributes.position,index[i+1]),r=new THREE.Vector3().fromBufferAttribute(g.attributes.position,index[i+2]);if(q.sub(p).cross(r.sub(p)).lengthSq()<1e-14)zero++;
 }
 assert.equal(zero,0);
 const hash=createHash('sha256').update(JSON.stringify({index,attrs})).digest('hex');
 native.push({id:d.id,tier,title:d.title,index,attrs});
 receipt.push({id:d.id,tier,title:d.title,triangles:index.length/3,vertices:g.attributes.position.count,localBounds:[lo,hi],extraDepth:hi[2],hash,zeroAreaTriangles:zero});
}
assert.equal(new Set(receipt.map(r=>r.hash)).size,10);
const out=process.argv[4], ids=new Set(targets.map(t=>t.row));
const groupCounts=Object.fromEntries([...new Set(targets.map(t=>t.center[1]))].sort((a,b)=>a-b).map(y=>[y,targets.filter(t=>t.center[1]===y).length]));
const five=receipt.filter(r=>r.tier==='close').reduce((n,r)=>n+r.triangles,0), farFive=receipt.filter(r=>r.tier==='far').reduce((n,r)=>n+r.triangles,0); assert.ok(farFive<=260);
writeFileSync(join(out,'placements.json'),JSON.stringify({source:'049726043ac62e634b1e81867733ae8253763554',releaseSHA256,geometryScope:'299 existing far-eligible blind structural shell rows around White Wards at y265.7–378.0; native near match 199; cover/live painter visibility not asserted',scope,targetCount:targets.length,nearMatchingRows:nearCount,groupCounts,moduleDesigns:receipt,placements:targets.sort((a,b)=>a.row-b.row),counts:{uniqueDesigns:5,authoredExistingRows:targets.length,moduleInstancesIfAllApplied:targets.length*5,faceAreaM2:targets.reduce((a,t)=>a+4*t.half[0]*t.half[1],0),stockTargetTriangles:targets.length*12,extraTrianglesPerCompleteSection:five,extraTrianglesIfAllApplied:targets.length*five,farTrianglesPerSection:farFive,farTrianglesIfAllApplied:targets.length*farFive,wholeContextRows:contextRows.size,wholeContextFragments:context.length}},null,2)+'\n');
writeFileSync(join(out,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native})+'\n');
writeFileSync(join(out,'context.json'),JSON.stringify({palette,scope,context})+'\n');
console.log(receipt,groupCounts);
