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

let context=[], scope={min:[150,225,100],max:[226,260,157]}, seen=new Set();
for(const id of cells.ids) for(const b of cells.solid(id).boxes){
 if(b.x+b.hx+Math.abs(b.hz)<scope.min[0]||b.x-b.hx-Math.abs(b.hz)>scope.max[0]||b.y+b.hy<scope.min[1]||b.y-b.hy>scope.max[1]||b.z+b.hz+Math.abs(b.hx)<scope.min[2]||b.z-b.hz-Math.abs(b.hx)>scope.max[2])continue;
 if(b.inside||b.nth===undefined||b.hull||b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6)) continue;
 const rec={row:b.nth,owner:b.of??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b)};
 context.push(rec);
}
const near=(a,b,e=.001)=>Math.abs(a-b)<e;
const rawBridge=built.geo.solids.filter(b=>
 (b.of==='310'&&near(b.x,180.113)&&near(b.y,247.5)&&near(b.z,136.246)&&near(b.hx,14.1125)&&near(b.hy,2.5)&&near(b.hz,4)) ||
 (b.of==='307'&&near(b.x,202.526)&&near(b.y,249.555)&&near(b.z,134.465)) ||
 (b.near&&near(b.x,180.11)&&near(b.y,249.75)&&near(b.z,136.25)&&near(b.hx,14.115)&&near(b.hy,.25)&&near(b.hz,4)) ||
 (b.near&&b.x>=165.99&&b.x<=194.25&&b.y>=245.39&&b.y<=249.51&&(near(b.z,132.55)||near(b.z,139.95))&&b.paint?.as===16&&b.paint?.tint===36&&[.2,.24,.36].some(v=>near(b.hy,v))));
assert.equal(rawBridge.length,31); console.log("rawBridge",JSON.stringify(rawBridge));
writeFileSync(process.argv[4], JSON.stringify({palette:city.palette,scope,context,rawBridge}));
console.log('context',context.length);
