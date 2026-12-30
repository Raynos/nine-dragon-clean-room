// Native offline exact far cell handoff. No renderer/device, physics, game state or live timestamps modified.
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
assert.ok(roofs.length>3000);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=readFileSync(join(root,'src/zone/city/land/878defec.land'));
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));

const {joinMesh}=await mod('src/page/cells.ts');
const {cellMid,boxesByCell}=await mod('src/core/space.ts');
const {THIN_PHONE}=await mod('src/far/far.ts');
const {Whole}=await mod('src/draw/whole.ts');
const dir=process.argv[4], trial=JSON.parse(readFileSync(join(dir,'backed-placements.json')));
const byCell=boxesByCell(trial.groupParts),target=trial.originalCore;
assert.deepEqual([...byCell.keys()].sort(),['6,3,6','7,3,6']);
const matches=b=>b.nth===target.nth&&b.of===target.of&&b.piece===target.piece&&b.paint?.as===38&&b.paint?.tint===0&&Math.abs(b.y-247.5)<1e-6&&Math.abs(b.z-136.246)<1e-6&&Math.abs(b.hy-2.5)<1e-6&&Math.abs(b.hz-4)<1e-6;
const originalIds=new Set(['6,3,6','7,3,6']);
const report=[];
for(const [tier,thin] of [['desktop',undefined],['phone',THIN_PHONE]]){
 const capacities=new Map();
 const bundles=[];
 for(const id of originalIds){
  const cell=cells.solid(id), raw=cell.boxes;
  const old=raw.filter(b=>showsFar(b,thin)), selected=old.filter(matches);
  assert.equal(selected.length,1,'expected one exact existing far fragment');
  const candidate=byCell.get(id);assert.ok(candidate.length);
  const remain=old.filter(b=>!matches(b)), combined=[...remain,...candidate];
  assert.ok(old.every(b=>matches(b)||remain.includes(b)));
  assert.equal(remain.length,old.length-1);
  const mid=cellMid(id),at=[mid.x,mid.y,mid.z];
  const stock=joinMesh(old,cell.tris,at), changed=joinMesh(combined,cell.tris,at);
  const reserved=cells.most(id,b=>!showsFar(b,thin));
  assert.equal(reserved.vertices,stock.pos.length/3);assert.equal(reserved.indices,stock.idx.length);
  const added={vertices:changed.pos.length/3-stock.pos.length/3,indices:changed.idx.length-stock.idx.length};
  const cap={vertices:reserved.vertices+added.vertices,indices:reserved.indices+added.indices};
  capacities.set(id,cap);bundles.push({id,geometry:toGeometry(changed),at,stock:toGeometry(stock),reserved,cap});
  report.push({tier,id,stockBoxCount:old.length,safeRetainedReferences:remain.length,selectedSourceFragment:selected[0],oldReserved:reserved,exactAdditionalCapacity:added,newReserved:cap,stockTris:stock.idx.length/3,candidateTris:changed.idx.length/3,deltaTriangles:added.indices/3,additionalPackedBytes:added.vertices*20+added.indices*4,hiddenCase:'when old fragment fails ordinary visibility/owner filter, pass original list unchanged'});
 }
 // Directly exercise native Whole.add slot allocation, no GPU required.
 const whole=new Whole(new THREE.MeshBasicMaterial(),capacities,'Station Road bridge fit');
 for(const b of bundles){whole.add(b.id,b.geometry,b.at);assert.ok(whole.has(b.id));}
 whole.dispose();
 report.push({tier,wholeNativeSlots:2,result:'both enlarged native slots accepted exact candidate Mesh via toGeometry and Whole.add; original cells/solids unchanged'});
}
writeFileSync(join(dir,'native-loader-receipt.json'),JSON.stringify({sourceRelease:releaseSHA256,scope:'real Cells, native joinMesh, toGeometry and Whole.add, with both desktop and phone showsFar baseline; no live Vulkan/WebGPU or GPU performance measurement, painter/mission state, actual mixed near/far still unverified',report},null,2)+'\n');
console.log(report.map(r=>({tier:r.tier,id:r.id,deltaTriangles:r.deltaTriangles,newReserved:r.newReserved,result:r.result})));
