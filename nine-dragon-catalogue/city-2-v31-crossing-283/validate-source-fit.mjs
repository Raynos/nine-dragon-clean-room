// Read-only exact source-address and native identity gate. No integration or gameplay change.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {cells,mod,nativeInfo,city,showsFar,THIN_PHONE,currentHashes} from './native.mjs';
const {joinMesh}=await mod('src/page/cells.ts');
const pub=process.argv[4],fits=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz')))),lean=JSON.parse(gunzipSync(readFileSync(join(pub,'lean/placements.json.gz'))));
const source=JSON.parse(gunzipSync(readFileSync(join(pub,'source-native-group283.json.gz')))),receipt=JSON.parse(readFileSync(join(pub,'fit-receipt.json')));
const key=r=>[r.cell,r.row,r.piece].join('|');assert.deepEqual(fits.map(key),lean.map(key));
const ids=new Map(source.rows.map(r=>[key(r),r]));const expected=new Map(fits.map(r=>[key(r),r]));
assert.equal(expected.size,fits.length);assert.equal(nativeInfo.source,source.receipt.sourceCommit);assert.equal(nativeInfo.releaseSHA256,source.receipt.releaseSha256)
let valid=0,negative=0;let groupRows=0;
const guard=(f,stock,commit,release)=>{
 return f.group===stock.group && key(f)===key(stock) && f.pieceIndex===stock.pieceIndex && JSON.stringify(f.center)===JSON.stringify(stock.center)&&JSON.stringify(f.half)===JSON.stringify(stock.half)&&JSON.stringify(f.rot)===JSON.stringify(stock.rot)&&JSON.stringify(f.paint)===JSON.stringify(stock.paint)&&f.nativeHash===stock.nativeHash&&commit===nativeInfo.source&&release===nativeInfo.releaseSHA256
};
for(const cell of cells.ids){
 for(const b of cells.solid(cell).boxes){
  const piece=city.city.pieces[b.piece];if(String(piece?.g)!=='283')continue;groupRows++;
  const k=[cell,b.nth,piece.id].join('|'),r=ids.get(k);assert(r);
  if(!expected.has(k))continue;
  assert(showsFar(b)&&showsFar(b,THIN_PHONE));assert(!b.hull&&!b.was&&!b.inside);assert.notEqual(b.paint.as,80);
  const m=joinMesh([b],undefined,[0,0,0]);const hash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex');
  const stock={cell,row:b.nth,piece:piece.id,pieceIndex:b.piece,group:piece.g,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint,nativeHash:hash};
  const f=expected.get(k);assert(guard(f,stock,nativeInfo.source,nativeInfo.releaseSHA256));
  for(const wrong of [{...f,cell:'invalid'},{...f,row:f.row+1},{...f,piece:'wrong'},{...f,pieceIndex:f.pieceIndex+1},{...f,group:'wrong'},{...f,center:[f.center[0]+.01,...f.center.slice(1)]},{...f,nativeHash:'a'.repeat(64)}]){assert(!guard(wrong,stock,nativeInfo.source,nativeInfo.releaseSHA256));negative++;}
  assert(!guard(f,stock,'wrong',nativeInfo.releaseSHA256));assert(!guard(f,stock,nativeInfo.source,'wrong'));negative+=2;valid++;
 }
}
assert.equal(groupRows,source.rows.length);assert.equal(valid,fits.length)
writeFileSync(join(pub,'native-fit-validation.json'),JSON.stringify({source:nativeInfo,groupRows,exactValidFits:valid,wrongIdentityRejected:negative,stockSourceBytesAllVerified:true,scope:'Fresh source extraction, address/hash guard never edits stock geometry or collision; not installed.'},null,2)+'\n')
console.log({groupRows,valid,negative});
