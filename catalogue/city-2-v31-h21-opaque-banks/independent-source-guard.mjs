import {cells,city,nativeInfo,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const {joinMesh}=await mod('src/page/cells.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');
const [fitFile,out]=process.argv.slice(4);
const fit=JSON.parse(gunzipSync(readFileSync(fitFile)));
const owners=new Set(fit.map(r=>String(r.piece)));
const count=[...cells.ids].flatMap(cell=>cells.solid(cell).boxes.filter(b=>owners.has(String(city.city.pieces[b.piece]?.id)))).length;
assert.equal(count,fit.length,'must include every fragment of every existing owner');
const records=[];
for(const r of fit) {
 const boxes=cells.solid(r.cell).boxes;
 const b=boxes.find(b=>String(city.city.pieces[b.piece]?.id)===String(r.piece)&&JSON.stringify([b.x,b.y,b.z])===JSON.stringify(r.center)&&JSON.stringify([b.hx,b.hy,b.hz])===JSON.stringify(r.half));
 assert.ok(b);
 const raw=joinMesh([b],undefined,[0,0,0]);const hash=createHash('sha256').update(Buffer.concat([Buffer.from(raw.pos.buffer),Buffer.from(raw.nrm.buffer),Buffer.from(raw.idx.buffer),Buffer.from(raw.paint.buffer)])).digest('hex');
 assert.equal(hash,r.nativeHash);
 assert.equal(b.nth,r.row);assert.equal(b.piece,r.pieceIndex);assert.equal(JSON.stringify(b.rot??null),JSON.stringify(r.rot??null),'native quaternion numeric equality: JS signed zero canonicalizes to JSON; exact native mesh and local bytes checked independently');assert.deepEqual(b.paint,r.paint);
 assert.ok(!b.inside&&!b.hull&&!b.near&&!b.was&&b.since===undefined&&!coveredBy(b,skylineCard.covers));
 for(const [tier,filter] of [['full',()=>true],['desktop',x=>showsFar(x)],['phone',x=>showsFar(x,THIN_PHONE)]]) {
   const arr=boxes.filter(filter), i=arr.indexOf(b);assert.ok(i>=0);
   const complete=cells.make(r.cell,x=>!filter(x)).mesh, local=joinMesh([b],undefined,complete.at);
   const pp=complete.pos.slice(i*72,(i+1)*72),pn=complete.nrm.slice(i*96,(i+1)*96),paint=complete.paint.slice(i*72,(i+1)*72);
   assert.deepEqual([...pp],[...local.pos]);assert.deepEqual([...pn],[...local.nrm]);assert.deepEqual([...paint],[...local.paint]);
   records.push({piece:r.piece,cell:r.cell,row:r.row,nativeMeshSHA256:hash,tier,actualNativeLocalCornerCount:24,xyzBytesExact:true,normalBytesExact:true,paintBytesExact:true});
 }
}
writeFileSync(out,JSON.stringify({pin:nativeInfo.source,scope:'independent exact full-native desktop/phone/source cell local positions, normals and paint; same native current source signatures and all fragments',rows:records,wholeStableOwners:owners.size,nativeRows:fit.length,tests:records.length},null,2)+'\n');
console.log('exact native cell checks',records.length);
