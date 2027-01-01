import {cells,city,mod,nativeInfo,currentHashes,showsFar} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [dataPath,out]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataPath))),pilot=new HousingPhasePilot(cells,data);
assert.equal(pilot.accepted,data.cells.length);assert.equal(pilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const target=new Set(data.cells.map(x=>x.cell));
// Source-cell context: nearby target cells (up to 6), chosen by Manhattan grid distance.
const xy=id=>id.split(',').map(Number), dist=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0);
const ordered=cells.ids.filter(id=>!target.has(id)).map(id=>({id,d:Math.min(...[...target].map(t=>dist(xy(t),xy(id))))})).filter(x=>x.d===1).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id));
const selection=JSON.parse(readFileSync(process.argv[7],'utf8')); const context=selection.contextCells.filter(id=>cells.has(id)&&!target.has(id)).slice(0,6);
const ids=inOrder([...target,...context]);const absent=b=>!showsFar(b);
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),phase:m.phase?b64(m.phase):null,relief:m.relief?b64(m.relief):null,parentNormal:m.parentNormal?b64(m.parentNormal):null,reliefDepth:m.reliefDepth?b64(m.reliefDepth):null,at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const s=cells.make(id,absent).mesh,stock={...s,phase:Float32Array.from({length:s.pos.length/3},(_,i)=>s.paint?.[i*3+1]??0),relief:new Float32Array(s.pos.length/3),parentNormal:new Int8Array(s.pos.length/3*4),reliefDepth:new Float32Array(s.pos.length/3)},candidate=target.has(id)?pilot.make(id,absent):stock,stockRoom=cells.most(id,absent),capacity=pilot.most(id,absent);
 assert(stock.idx.length);const a=toGeometry(stock),b=toGeometry(candidate);assert.equal(a.attributes.position.count,stock.pos.length/3);assert.equal(b.attributes.position.count,candidate.pos.length/3);
 assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);
 assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);const stockHash=hash(stock),candidateHash=hash(candidate);
 const tag=Array.from(candidate.relief).filter(x=>x!==0);assert(stock.relief.every(x=>x===0));assert(stock.parentNormal.every(x=>x===0));assert(stock.reliefDepth.every(x=>x===0));assert(candidate.reliefDepth.length===candidate.relief.length);assert(candidate.reliefDepth.every((v,i)=>candidate.relief[i]!==0||v===0)); assert(candidate.parentNormal.length===candidate.relief.length*4);for(let i=0;i<candidate.relief.length;i++)assert(candidate.relief[i]!==0?candidate.parentNormal[4*i+3]===127:candidate.parentNormal.subarray(4*i,4*i+4).every(x=>x===0));assert(tag.every(x=>x>=64&&x<=80));
 const taggedTriangles=Array.from({length:candidate.idx.length/3},(_,i)=>[...candidate.idx.subarray(i*3,i*3+3)].map(j=>candidate.relief[j])).filter(v=>v[0]!==0);
 assert(taggedTriangles.every(t=>t.every(v=>v===t[0])));
 rows.push({taggedVertices:tag.length,taggedTriangles:taggedTriangles.length,tagKinds:[...new Set(tag)],id,phaseBank:target.has(id),stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});a.dispose();b.dispose();
}
assert.equal(rows.filter(r=>r.changed).length,target.size);
const cameraCatalog=JSON.parse(readFileSync(process.argv[6],"utf8"));
const selected=selection.lenses;
const cameraRows=[];
for(const name of selected){
 const c=cameraCatalog.find(c=>c.id===name.lens);assert(c);
 cameraRows.push({eye:c.eyes,target:c.target,fov:c.fov,scope:c.id+(c.id.startsWith('inspection/')?(c.recordedEye?' exact prior recorded source eye, re-aimed inspection; current H22 selected source FAR cells only':' current exact authored source eye, re-aimed inspection; current H22 selected source FAR cells only'):' verified current authored route eye/aim; current H22 selected source FAR cells only')});
 // A second image uses the same exact authored eye and re-aims at the highest previously ranked exact touched owner.
 if(name.reaim){
  const center=name.reaim.center,size=name.reaim.half,d=Math.hypot(...center.map((v,i)=>v-c.eyes[i])),effective=Math.max(...size),fov=Math.max(8,Math.min(32,2*Math.atan(3*effective/d)*180/Math.PI));
  cameraRows.push({eye:c.eyes,target:center,fov,scope:c.id+' verified current authored source eye re-aimed at source owner '+name.reaim.piece+'; selected source FAR cells only'});
 }
}
const cameras=cameraRows;
const field={nativeInfo,sourceHashes:currentHashes(),cameras,camera:cameras[0],palette:city.palette,rows,accepted:pilot.accepted,held:pilot.held};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:6}));const receipt={nativeInfo,sourceHashes:currentHashes(),cameras,accepted:pilot.accepted,held:pilot.held,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Fresh current H22 mixed-phase adapter for exact prior H21 fitted housing/backwall owners rejoined against H22 in selected source FAR cells and up to six independently selected unchanged current source FAR context cells. Exact original face phase for unchanged vertices; facultative source original housing kind and parent normal only on generated kind16 triangles. No full game.'};
writeFileSync(join(out,'whole-preview-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt.rows);
