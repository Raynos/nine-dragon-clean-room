import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {cells,mod,showsFar,THIN_PHONE,city,nativeInfo,currentHashes} from './native.mjs';
const {joinMesh}=await mod('src/page/cells.ts');
const pub=process.argv[4],rows=JSON.parse(gunzipSync(readFileSync(join(pub,'source-owner-queue.json.gz'))));
const key=(id,b)=>[id,b.nth,city.city.pieces[b.piece]?.id].join('|');
const checks=[];
for(const tier of ['desktop','phone']){
 const pred=tier==='desktop'?b=>showsFar(b):b=>showsFar(b,THIN_PHONE);
 for(const cell of new Set(rows.map(x=>x.cell))){
  const m=cells.make(cell,b=>!pred(b)).mesh,bs=cells.solid(cell).boxes.filter(pred),tmap=new Map(bs.map((b,i)=>[key(cell,b),[b,i]]));
  for(const r of rows.filter(r=>r.cell===cell)){
   const x=tmap.get([cell,r.row,r.piece].join('|'));assert(x);const [b,i]=x;
   const raw=joinMesh([b],undefined,m.at);
   assert.deepEqual(m.pos.slice(i*72,i*72+72),raw.pos);assert.deepEqual(m.nrm.slice(i*96,i*96+96),raw.nrm);assert.deepEqual(m.paint.slice(i*72,i*72+72),raw.paint);
   checks.push({tier,cell,piece:r.piece,row:r.row,cornerNormalPaintBytesExact:true});
  }
 }
}
writeFileSync(join(pub,'boundary-receipt.json'),JSON.stringify({source:nativeInfo.source,checks,sourceOwnerRows:rows.length,cellCornerChecks:checks.length,allExact:true,scope:'Actual current combined native source Cells.make desktop and phone FAR corner/normal/paint arrays exactly equal per-owner native packed geometry. No candidate addresses installed.'},null,2)+'\n');
console.log(checks.length);
