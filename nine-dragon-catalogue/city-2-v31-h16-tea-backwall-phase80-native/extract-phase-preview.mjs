import {cells,city,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [dataPath,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataPath))),pilot=new HousingPhasePilot(cells,data);
assert.equal(pilot.accepted,data.cells.length);assert.equal(pilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const target=new Set(data.cells.map(x=>x.cell));
const ids=inOrder([...target,...['0,2,4','0,2,5','0,3,4','1,2,5','1,4,4','1,4,5','2,3,4','2,3,5','2,2,4','2,2,5'].filter(id=>cells.has(id)&&!target.has(id))]);const absent=b=>!showsFar(b);
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),phase:m.phase?b64(m.phase):null,relief:m.relief?b64(m.relief):null,at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const s=cells.make(id,absent).mesh,stock={...s,phase:Float32Array.from({length:s.pos.length/3},(_,i)=>s.paint?.[i*3+1]??0),relief:new Float32Array(s.pos.length/3)},candidate=target.has(id)?pilot.make(id,absent):stock,stockRoom=cells.most(id,absent),capacity=pilot.most(id,absent);
 assert(stock.idx.length);const a=toGeometry(stock),b=toGeometry(candidate);assert.equal(a.attributes.position.count,stock.pos.length/3);assert.equal(b.attributes.position.count,candidate.pos.length/3);
 assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);
 assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);const stockHash=hash(stock),candidateHash=hash(candidate);
 const tag=Array.from(candidate.relief).filter(x=>x!==0);assert(stock.relief.every(x=>x===0));assert(tag.every(x=>x===80));
 const taggedTriangles=Array.from({length:candidate.idx.length/3},(_,i)=>[...candidate.idx.subarray(i*3,i*3+3)].map(j=>candidate.relief[j])).filter(v=>v[0]!==0);
 assert(taggedTriangles.every(t=>t.every(v=>v===t[0])));
 rows.push({taggedVertices:tag.length,taggedTriangles:taggedTriangles.length,tagKinds:[...new Set(tag)],id,phaseBank:target.has(id),stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});a.dispose();b.dispose();
}
assert.equal(rows.filter(r=>r.changed).length,target.size);
const cameras=[{"eye": [244.08955572888217, 424.0698875764834, -15.463199626680547], "target": [224.1382747236857, 422.6747581016009, -15.463199626680549], "fov": 52, "scope": "golden/tea-hill exact source-eye native source lens; selected native FAR cells only"}, {"eye": [244.08955572888217, 424.0698875764834, -15.463199626680547], "target": [-180.603, 214.6, 46.3435], "fov": 11.5741675973716, "scope": "inspection/residual-1443 exact source-eye re-aimed inspection; selected native FAR cells only"}];
const field={nativeInfo,sourceHashes:currentHashes(),cameras,camera:cameras[0],palette:city.palette,rows,accepted:pilot.accepted,held:pilot.held};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:6}));const receipt={nativeInfo,sourceHashes:currentHashes(),cameras,accepted:pilot.accepted,held:pilot.held,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Fresh native exact phase adapter, phase80 exact H15 source owners, all affected phase cells and selected adjacent stock FAR context cells. Exact original face phase for unchanged vertices; facultative source original housing kind only on generated kind16 triangles. No full game.'};
writeFileSync(join(out,'whole-preview-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt.rows);
