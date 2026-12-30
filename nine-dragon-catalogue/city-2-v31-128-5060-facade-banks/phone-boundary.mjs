import {cells,city,nativeInfo,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const [p]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(p+'/native-faces.json.gz'))).targets;
const sourceRows=new Set(q.map(r=>[r.cell,String(r.piece),r.row].join('|')));
const {joinMesh}=await mod('src/page/cells.ts'),{cellMid}=await mod('src/core/space.ts');
const results=[];
for(const cell of cells.ids){
 if(!q.some(r=>r.cell===cell))continue;
 const mid=cellMid(cell),o=[mid.x,mid.y,mid.z],rows=cells.solid(cell).boxes.filter(b=>showsFar(b,THIN_PHONE)),m=cells.make(cell,b=>!showsFar(b,THIN_PHONE)).mesh;
 for (let i=0;i<rows.length;i++){
  const b=rows[i],p=city.city.pieces[b.piece];if(!p||!sourceRows.has([cell,String(p.id),b.nth].join('|')))continue;
  const f=joinMesh([b],undefined,o);
  assert(Buffer.from(f.pos.buffer).equals(Buffer.from(m.pos.slice(i*72,i*72+72).buffer)));
  assert(Buffer.from(f.nrm.buffer).equals(Buffer.from(m.nrm.slice(i*96,i*96+96).buffer)));
  assert(Buffer.from(f.paint.buffer).equals(Buffer.from(m.paint.slice(i*72,i*72+72).buffer)));
  results.push({piece:String(p.id),row:b.nth,cell,phone:true,positionExact:true,normalsExact:true,paintExact:true});
 }
}
assert.equal(results.length,sourceRows.size);writeFileSync(p+'/phone-boundary-receipt.json',JSON.stringify({scope:'Separate current native combined THIN_PHONE far-cell corner/normal/paint matches. No phone live render or performance claim.',source:nativeInfo,sourceRows:results.length,checks:results},null,2)+'\n');
console.log('Phone source row checks',results.length)
