import {cells,city,mod,nativeInfo,currentHashes,showsFar,gitRead} from './native.mjs';
import {H22OpaquePilot} from './opaque-deck-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [dataPath,out,cameraPath,batchPath]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(dataPath)));
const allPilot=new H22OpaquePilot(cells,data);assert.equal(allPilot.accepted,48);assert.equal(allPilot.held.length,0);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const batches=JSON.parse(readFileSync(batchPath));for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/draw.ts','src/draw/whole.ts','src/draw/indexed.ts'])gitRead(f);const pinnedHashes=currentHashes();
for(const {group,lens,inspectId,name}of batches) {
const shots=JSON.parse(readFileSync(cameraPath)),shot=shots.find(x=>x.id===lens),inspect=shots.find(x=>x.id===inspectId);
assert(shot&&inspect);const h=shot.hero,e={x:shot.eye[0],y:shot.eye[1],z:shot.eye[2]};
const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0}),risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
const scopes=new Set(group.split(",")),chosen=data.cells.filter(s=>scopes.has(s.sourceGroup)),held=[];
const safe=chosen.filter(s=>{
 const b=cells.solid(s.cell).boxes.find(b=>b.piece===s.pieceIndex&&b.nth===s.nth);assert(b);
 const covers=risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);
 if(near.has(s.cell)||covers.length||skyline){held.push({piece:s.piece,cell:s.cell,near:near.has(s.cell),covers,skyline});return false}return true
});
const pilot=new H22OpaquePilot(cells,{...data,cells:safe});assert.equal(pilot.accepted,safe.length);
const targets=new Set(chosen.map(s=>s.cell)),adjacent=[];for(const id of targets){const q=id.split(',').map(Number);for(let a=0;a<3;a++)for(const off of [-1,1]){const n=[...q];n[a]+=off;adjacent.push(n.join(','));}}
const ids=inOrder([...new Set([...chosen.map(s=>s.cell),...adjacent].filter(id=>cells.has(id)&&!near.has(id)))]);const absent=b=>!showsFar(b);
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64'),encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at});
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const rows=[];
for(const id of ids){
 const stock=cells.make(id,absent).mesh,candidate=pilot.make(id,absent),stockRoom=cells.most(id,absent),capacity=pilot.most(id,absent);
 if(!stock.idx.length)continue;
 const a=toGeometry(stock),b=toGeometry(candidate);assert.equal(a.attributes.position.count,stock.pos.length/3);assert.equal(b.attributes.position.count,candidate.pos.length/3);
 assert(stockRoom.vertices>=a.attributes.position.count&&stockRoom.indices>=a.index.count);
 assert(capacity.vertices>=b.attributes.position.count&&capacity.indices>=b.index.count);
 const stockHash=hash(stock),candidateHash=hash(candidate);
 rows.push({id,stock:encode(stock),candidate:encode(candidate),stockHash,candidateHash,changed:stockHash!==candidateHash,stockTriangles:stock.idx.length/3,candidateTriangles:candidate.idx.length/3,stockRoom,capacity});
 a.dispose();b.dispose();
}
assert.equal(rows.filter(r=>r.changed).length,new Set(safe.map(s=>s.cell)).size);assert(safe.length>0);
const camera={eye:shot.eye,target:shot.target,fov:shot.fov,...(shot.quat?{quat:shot.quat}:{}),...(shot.up?{up:shot.up}:{}),scope:'Exact original selected source-eye/target/FOV; only selected FAR source cells, no full city/district dressing.'};
const inspection={eye:inspect.eye,target:inspect.target,fov:inspect.fov,scope:'Source eye/hero unchanged, re-aim toward actual exact existing source structural group and narrowed fov. Selected FAR subset only.'};
const hashes=pinnedHashes,field={nativeInfo,sourceHashes:hashes,camera,inspection,palette:city.palette,rows,accepted:pilot.accepted,held:[...held,...pilot.held]};
const content=JSON.stringify(field);writeFileSync(join(out,name+'.json.gz'),gzipSync(content,{level:9}));
const receipt={nativeInfo,sourceHashes:hashes,camera,inspection,accepted:pilot.accepted,held:[...held,...pilot.held],selectedGroups:[...scopes],selectedNativeOwners:chosen.length,rows:rows.map(({stock,candidate,...r})=>r),dataSHA256:createHash('sha256').update(content).digest('hex'),scope:'Current pinned exact source native H22OpaquePilot.most capacity and Cells.make stock/candidate, source-authorized FAR candidate owners in selected source cells in exact existing source structural group. Conservative near/active-cover owner holds; stock context preserved; not full game/district dressing.'};
writeFileSync(join(out,name+'-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({...receipt,sourceHashes:undefined},null,2));

global.gc?.();
}
