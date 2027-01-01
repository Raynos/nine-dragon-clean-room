import {cells,city,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [dataPath,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataPath))),pilot=new HousingPhasePilot(cells,data);
assert.equal(pilot.accepted,5);assert.equal(pilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const target=new Set(data.cells.map(x=>x.cell));
const ids=inOrder([...target,...['1,5,3','1,6,3','0,5,4','0,6,4','4,5,4','4,4,3','5,5,3'].filter(id=>cells.has(id)&&!target.has(id))]);const absent=b=>!showsFar(b);
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),phase:m.phase?b64(m.phase):null,relief:m.relief?b64(m.relief):null,parentNormal:m.parentNormal?b64(m.parentNormal):null,at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const s=cells.make(id,absent).mesh,stock={...s,phase:Float32Array.from({length:s.pos.length/3},(_,i)=>s.paint?.[i*3+1]??0),relief:new Float32Array(s.pos.length/3),parentNormal:new Int8Array(s.pos.length/3*4)},candidate=target.has(id)?pilot.make(id,absent):stock,stockRoom=cells.most(id,absent),capacity=pilot.most(id,absent);
 assert(stock.idx.length);const a=toGeometry(stock),b=toGeometry(candidate);assert.equal(a.attributes.position.count,stock.pos.length/3);assert.equal(b.attributes.position.count,candidate.pos.length/3);
 assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);
 assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);const stockHash=hash(stock),candidateHash=hash(candidate);
 const tag=Array.from(candidate.relief).filter(x=>x!==0);assert(stock.relief.every(x=>x===0));assert(stock.parentNormal.every(x=>x===0)); assert(candidate.parentNormal.length===candidate.relief.length*4);for(let i=0;i<candidate.relief.length;i++)assert(candidate.relief[i]!==0?candidate.parentNormal[4*i+3]===127:candidate.parentNormal.subarray(4*i,4*i+4).every(x=>x===0));assert(tag.every(x=>x>=64&&x<=79));
 const taggedTriangles=Array.from({length:candidate.idx.length/3},(_,i)=>[...candidate.idx.subarray(i*3,i*3+3)].map(j=>candidate.relief[j])).filter(v=>v[0]!==0);
 assert(taggedTriangles.every(t=>t.every(v=>v===t[0])));
 rows.push({taggedVertices:tag.length,taggedTriangles:taggedTriangles.length,tagKinds:[...new Set(tag)],id,phaseBank:target.has(id),stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});a.dispose();b.dispose();
}
assert.equal(rows.filter(r=>r.changed).length,3);
const cameras=[
{eye:[7.29333,262.50717,114.73529],target:[43.4855,342.5,-54.6],fov:8.688651289603563,scope:'H11 exact archive wide4000ms eye reaimed at existing groups2089+2090; selected native FAR cells only'},
{eye:[7.29333,262.50717,114.73529],target:[-207.3511666666667,377.31395833333335,-57.52629166666666],fov:16.418180310681297,scope:'H11 exact archive wide4000ms eye reaimed at existing group5051; selected native FAR cells only'}];
const field={nativeInfo,sourceHashes:currentHashes(),cameras,camera:cameras[0],palette:city.palette,rows,accepted:pilot.accepted,held:pilot.held};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:6}));const receipt={nativeInfo,sourceHashes:currentHashes(),cameras,accepted:pilot.accepted,held:pilot.held,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Fresh native exact phase adapter, 5 previously fitted H11 geometry owners in 3 phase cells and seven selected adjacent stock FAR context cells. Exact original face phase for unchanged vertices; facultative source original housing kind and parent normal only on generated kind16 triangles. No full game.'};
writeFileSync(join(out,'whole-preview-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt.rows);
