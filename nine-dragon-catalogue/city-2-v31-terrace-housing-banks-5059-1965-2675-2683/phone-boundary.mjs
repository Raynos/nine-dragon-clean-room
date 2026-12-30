import {cells,city,mod,showsFar,THIN_PHONE,nativeInfo} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [facesPath,outPath]=process.argv.slice(4);
const faces=JSON.parse(gunzipSync(readFileSync(facesPath))).targets;
const by=new Map();for(const f of faces){const k=f.cell+'|'+f.row;if(!by.has(k))by.set(k,f);}
const {joinMesh}=await mod('src/page/cells.ts'),{cellMid}=await mod('src/core/space.ts');
const hashes=[];let checked=0;
for(const cell of [...new Set(faces.map(r=>r.cell))]){
 const bxs=cells.solid(cell).boxes,native={};
 const a=bxs.filter(b=>showsFar(b,THIN_PHONE)),m=cells.make(cell,b=>!showsFar(b,THIN_PHONE)).mesh;
 // Existing cells.make only full-cell column compression, so compare actual source row position against exact local corner bytes in phone selection.
 const mid=cellMid(cell),org=[mid.x,mid.y,mid.z];
 for(const [i,b] of a.entries()){
  const r=by.get(cell+'|'+b.nth);if(!r)continue;
  assert.equal(String(city.city.pieces[b.piece].id),String(r.piece));
  assert.equal(b.piece,r.activePieceIndex);
  const x=joinMesh([b],undefined,org);assert.equal(x.pos.length,72);
  assert(Buffer.from(x.pos.buffer).equals(Buffer.from(m.pos.slice(i*72,i*72+72).buffer)));
  assert(Buffer.from(x.nrm.buffer).equals(Buffer.from(m.nrm.slice(i*96,i*96+96).buffer)));
  assert(Buffer.from(x.paint.buffer).equals(Buffer.from(m.paint.slice(i*72,i*72+72).buffer)));
  const hash=createHash('sha256');for(const y of [x.pos,x.nrm,x.idx,x.paint])hash.update(Buffer.from(y.buffer));
  assert.equal(hash.digest('hex'),r.cellMeshHash);checked++;
  hashes.push({cell,piece:r.piece,row:r.row,activeIndex:r.activePieceIndex,exactFullPhoneCorners:true,cellMeshHash:r.cellMeshHash});
 }
}
assert.equal(checked,by.size);
writeFileSync(outPath,JSON.stringify({source:nativeInfo,checkedExactPhoneRows:checked,sourceCorners:checked*24,scope:'Phone FAR full-cell native emitted source position, normal and paint exactly equal per-row stock local geometry; no runtime or install claim.',hashes},null,2)+'\n');
console.log({checked});
