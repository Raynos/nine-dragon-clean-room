import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {FarView,showsFar}=await mod('src/far/far.ts');
const {CityGround}=await mod('src/zone/city/stream.ts');
const {Whole}=await mod('src/draw/whole.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {Seen}=await mod('src/far/seen.ts');
const {bytesOf}=await mod('src/core/base64.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {farAwnings}=await mod('src/zone/city/far-awnings.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const fileBytes=gunzipSync(readFileSync(process.argv[3]));
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);
assert.equal(roofs.length,3277);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=readFileSync(join(root,'src/zone/city/land/878defec.land'));
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const eye={x:3.8,y:281,z:132}, ids=['5,3,2','1,5,2'], seen=city.seen?new Seen(bytesOf(city.seen)):null;
const config='?farAwnings=hem', matches=farAwnings(cells,false,config);
assert.equal(matches?.size,2);
for(const [id, group] of matches){
 assert.equal(group.size,4);
 for(const [panel,seq] of group){
  assert(showsFar(panel));assert.equal(seq.length,3);assert.equal(seq[0],panel);
  for(const edge of seq.slice(1)){assert.equal(edge.paint,panel.paint);assert.equal(edge.rot,panel.rot);assert(Math.abs(edge.y+edge.hy-(panel.y-.005))<1e-8);}
 }
}
const before=ids.map(id=>JSON.stringify(cells.solid(id)));
function assemble(query,phone,testNear=false) {
 globalThis.location=new URL('http://localhost/'+query);
 const fetched=new Map(), visible=new Map(); let rooms;
 const cityGround=new CityGround({isGone:()=>false},cells,{whole(r){rooms=r;return {add(k,m){fetched.set(k,m);visible.set(k,true)},remove(k){fetched.delete(k)},show(k,on){visible.set(k,on)}}}},seen,phone);
 const f=cityGround.far; assert(f instanceof FarView);
 for(let i=0;i<cells.ids.length;i++){f.look(eye);if(!f.counts.missing)break;}
 assert.equal(fetched.size,cells.ids.length);
 const on=ids.map(id=>visible.get(id));
 if(testNear)for(const [i,id] of ids.entries()){f.isNear(id,true);assert.equal(visible.get(id),false);f.isNear(id,false);assert.equal(visible.get(id),on[i]);}
 return {fetched,reserved:rooms,on};
}
const stock=assemble('',false), trial=assemble(config,false,true), stockPhone=assemble('',true), trialPhone=assemble(config,true);
assert.deepEqual(stock.on,trial.on);
for(const [k,m] of stock.fetched) {if(!ids.includes(k)){assert.deepEqual(trial.fetched.get(k),m);assert.deepEqual(trial.reserved.get(k),stock.reserved.get(k));}assert.deepEqual(trialPhone.fetched.get(k),stockPhone.fetched.get(k));}
const perCell=ids.map((id,i)=>{
 const a=stock.fetched.get(id), b=trial.fetched.get(id), ra=stock.reserved.get(id), rb=trial.reserved.get(id), parts=8;
 assert.equal((b.idx.length-a.idx.length)/3,12*parts);
 assert.equal(rb.vertices-ra.vertices,24*parts);assert.equal(rb.indices-ra.indices,36*parts);
 assert.equal(JSON.stringify(cells.solid(id)),before[i]);
 const whole=new Whole(new THREE.MeshBasicMaterial(),new Map([[id,rb]]),'proof');
 whole.add(id,toGeometry(b),b.at); assert(whole.has(id));
 return {id,stockTriangles:a.idx.length/3,trialTriangles:b.idx.length/3,delta:12*parts,extraBytes:whole.bytes-(ra.vertices*20+ra.indices*4),inBakedFarList:seen?stock.on[i]:null};
});
console.log(JSON.stringify({cells:cells.ids.length,rows:roofs.length,perCell,otherCellsUnchanged:true,phoneByteIdentical:true,targetSolidRecordsUnchanged:true,nearHandoffHidesFar:true,wholeAddAccepted:true},null,2));
