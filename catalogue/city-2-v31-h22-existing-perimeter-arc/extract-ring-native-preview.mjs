import {cells,city,mod,nativeInfo,currentHashes,showsFar,THIN_PHONE} from './native.mjs';
import {HousingPhasePilot} from './housing-phase-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [P,out,lens,tier='desktop']=process.argv.slice(4),plan=JSON.parse(readFileSync(join(P,'capture-plan.json'))).lenses.find(x=>x.lens===lens);assert(plan);
const fulldata=JSON.parse(gunzipSync(readFileSync(join(P,'housing-phase-data.json.gz'))));const desired=new Set(plan.selectedOwners.map(x=>x.piece));const data={...fulldata,cells:fulldata.cells.filter(x=>desired.has(x.piece))};assert.equal(data.cells.length,desired.size);
const pilot=new HousingPhasePilot(cells,data);assert.equal(pilot.accepted,desired.size);assert.equal(pilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts'),{CellStream}=await mod('src/core/stream.ts');
settle(()=>true);const stream=new CellStream({}, {has:id=>cells.has(id)}),eye=plan.camera.eye,e={x:eye[0],y:eye[1],z:eye[2]},hero=plan.camera.feet??{x:e.x,y:e.y-3,z:e.z},near=stream.wanted(hero,{x:0,y:0,z:0});const risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(hero,c.box))<=130);
const cov=b=>coveredBy(b.was??b,skylineCard.covers)||risks.some(c=>coveredBy(b.was??b,c.covers));
const thin=tier==='phone'?THIN_PHONE:undefined;
const target=new Set(data.cells.map(x=>x.cell));for(const id of target)assert(!near.has(id),id+' source near');
const contexts=new Set(plan.contextCells.map(x=>x.cell).filter(id=>cells.has(id)&&!target.has(id)));const stopped=risks.map(x=>x.id);
const ids=inOrder([...target,...contexts]);const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),phase:m.phase?b64(m.phase):null,relief:m.relief?b64(m.relief):null,parentNormal:m.parentNormal?b64(m.parentNormal):null,reliefDepth:m.reliefDepth?b64(m.reliefDepth):null,at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const isTarget=target.has(id),isNear=near.has(id);
 // Static source exact source-current subset: conservative current card covers, closed source rooms, original near vs far. No live physics gone/painter/dynamic admission claim.
 const absent=b=>cov(b)||(isNear?!!b.room&&!!b.since:!showsFar(b,thin));
 if(isTarget)for(const s of data.cells.filter(x=>x.cell===id)){const b=cells.solid(id).boxes.find(b=>b.nth===s.nth&&b.piece===s.pieceIndex);assert(b&&!absent(b),'source exact target omitted '+s.piece)}
 const s=cells.make(id,absent).mesh,stock={...s,phase:Float32Array.from({length:s.pos.length/3},(_,i)=>s.paint?.[i*3+1]??0),relief:new Float32Array(s.pos.length/3),parentNormal:new Int8Array(s.pos.length/3*4),reliefDepth:new Float32Array(s.pos.length/3)},candidate=isTarget?pilot.make(id,absent):stock,stockRoom=cells.most(id,absent),capacity=isTarget?pilot.most(id,absent):stockRoom;
 if(!stock.idx.length){assert(!isTarget);continue}
 const a=toGeometry(stock),b=toGeometry(candidate);assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);assert(capacity.vertices>=stockRoom.vertices&&capacity.indices>=stockRoom.indices);
 const stockHash=hash(stock),candidateHash=hash(candidate);assert.equal(stockHash!==candidateHash,isTarget);
 const tag=Array.from(candidate.relief).filter(x=>x!==0);assert(stock.relief.every(x=>x===0));assert(stock.parentNormal.every(x=>x===0));assert(stock.reliefDepth.every(x=>x===0));assert(tag.every(x=>x===80));
 const taggedTriangles=Array.from({length:candidate.idx.length/3},(_,i)=>[...candidate.idx.subarray(i*3,i*3+3)].map(j=>candidate.relief[j])).filter(v=>v[0]!==0);assert(taggedTriangles.every(t=>t.every(v=>v===80)));
 rows.push({taggedVertices:tag.length,taggedTriangles:taggedTriangles.length,tagKinds:[...new Set(tag)],id,phaseBank:isTarget,nearStockContext:isNear,stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});a.dispose();b.dispose();
}
assert.equal(rows.filter(x=>x.changed).length,target.size);
const camera={...plan.camera,near:.1,scope:lens+' exact current source lens static source native subset, '+tier+'; context near stock, current conservative cover masks. Not gameplay.'};
const field={nativeInfo,sourceHashes:currentHashes(),cameras:[camera],camera,palette:city.palette,rows,accepted:pilot.accepted,held:pilot.held,tier,nearStockContext:[...near].filter(x=>contexts.has(x)),possibleCards130:stopped};
const content=JSON.stringify(field);writeFileSync(join(out,'whole-preview-data.json.gz'),gzipSync(content,{level:6}));writeFileSync(join(out,'housing-gpu-selected.json.gz'),gzipSync(JSON.stringify(data),{level:6}));
const receipt={nativeInfo,sourceHashes:currentHashes(),camera,cameras:[camera],accepted:pilot.accepted,held:pilot.held,tier,possibleCards130:stopped,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Fresh current H22 group0 radial exact source geometry. Original static source subset, independently gated per lens/tier, near original stock context, conservative current cover masks; no actual full-game dynamic painter or physics state.'};writeFileSync(join(out,'whole-preview-data-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(lens,tier,rows.length,pilot.accepted,rows.reduce((n,r)=>n+r.stockTriangles,0),rows.reduce((n,r)=>n+r.candidateTriangles,0));
