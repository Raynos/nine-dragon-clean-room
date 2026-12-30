import {cells,city,mod,nativeInfo,currentHashes,showsFar,gitRead} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [rankDir,out]=process.argv.slice(4);
const {inOrder}=await mod('src/draw/whole.ts'),{toGeometry}=await mod('src/page/draw.ts');
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const wanted=['zone-mask-yard','zone-coffin-row','zone-hanging-village'];
const b64=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength).toString('base64');
const hash=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.paint?.buffer??new Uint8Array()),Buffer.from(m.idx.buffer)])).digest('hex');
const encode=m=>({pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at});
const eq=(a,b)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
const result=[];
const ownerCounts=new Map();for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(p?.id!==undefined){const k=String(p.id);ownerCounts.set(k,(ownerCounts.get(k)??0)+1);}}
for(const name of wanted){
 const ranking=JSON.parse(readFileSync(join(rankDir,name+'.json'),'utf8')), shot=ranking.source, h=shot.hero,e={x:shot.eye[0],y:shot.eye[1],z:shot.eye[2]};
 const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0}),risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const held=[],admitted=[], candidates=ranking.ranked.flatMap(r=>r.rows).filter(r=>r.wallPixels>0&&!r.possibleCards130.length&&!r.skyline&&!r.nearCell&&[16,19,...Array.from({length:17},(_,i)=>64+i)].includes(r.paint)).sort((a,b)=>b.wallPixels-a.wallPixels);
 const byCell=new Map();
 for(const r of candidates){
  if(near.has(r.cell)||!cells.has(r.cell)){held.push([r.piece,'near/missing']);continue;}
  const matches=cells.solid(r.cell).boxes.filter(b=>b.piece!==undefined&&String(city.city.pieces[b.piece]?.id??b.piece)===String(r.piece)&&[b.x,b.y,b.z].every((x,i)=>Math.abs(x-r.center[i])<.0001)&&[b.hx,b.hy,b.hz].every((x,i)=>Math.abs(x-r.half[i])<.0001)&&b.paint?.as===r.paint);
  // native ledger piece ids may be direct piece indexes: exact shape and owner remain required
  if(matches.length!==1){held.push([r.piece,'source exact row mismatch',matches.length]);continue;}
  const b=matches[0],src=city.city.pieces[b.piece];if(String(src.g)!==r.group||ownerCounts.get(r.piece)!==1||b.was){held.push([r.piece,'source group/whole owner hold',ownerCounts.get(r.piece)]);continue;}
  if(!showsFar(b)||b.inside||b.room||b.near||b.hull||b.paint.board||coveredBy(b.was??b,skylineCard.covers)||risk.some(c=>coveredBy(b.was??b,c.covers))){held.push([r.piece,'FAR/cover/shape hold']);continue;}
  if(!byCell.has(r.cell))byCell.set(r.cell,{weight:0,entries:new Map()});
  const cell=byCell.get(r.cell);if(cell.entries.has(b))continue;cell.weight+=r.wallPixels;cell.entries.set(b,r);
 }
 const selected=[...byCell].sort((a,b)=>b[1].weight-a[1].weight).slice(0,5), ids=inOrder(selected.map(x=>x[0]));
 const rows=[];
 for(const id of ids){
  const keep=[],stock=cells.make(id,b=>{const skip=!showsFar(b);if(!skip)keep.push(b);return skip;}).mesh;
  assert(stock.paint&&stock.idx.length);const g=toGeometry(stock);
  const mask=new Float32Array(stock.pos.length/3),room=cells.most(id,b=>!showsFar(b));const stockHash=hash(stock);
  let faces=0,vertices=0;
  for(const [b,r] of byCell.get(id).entries){
   const i=keep.indexOf(b);assert(i>=0);
   const isolated=cells.make(id,a=>a!==b).mesh;
   assert(eq(stock.pos.subarray(i*72,(i+1)*72),isolated.pos.subarray(0,72)));
   assert(eq(stock.nrm.subarray(i*96,(i+1)*96),isolated.nrm.subarray(0,96)));
   assert(eq(stock.paint.subarray(i*72,(i+1)*72),isolated.paint.subarray(0,72)));
   assert(eq(stock.idx.subarray(i*36,(i+1)*36).map(x=>x-i*24),isolated.idx.subarray(0,36)));
   const family=1+(Number(r.group)%4);let marked=0;
   for(let f=0;f<6;f++){
     const v=i*24+f*4;
     if(Math.abs(stock.nrm[v*4+1])>2)continue;
     assert(Array.from({length:4},(_,j)=>stock.nrm[(v+j)*4+3]&127).every(k=>k===r.paint));
     mask.fill(family,v,v+4);marked++;
   }
   assert(marked>0);faces+=marked;vertices+=marked*4;admitted.push({piece:r.piece,group:r.group,cell:id,paint:r.paint,center:r.center,half:r.half,wallPixelsArchived:r.wallPixels,family,marked,vertexOffset:i*24});
  }
  let taggedTriangles=0;for(let i=0;i<stock.idx.length;i+=3){const a=mask[stock.idx[i]],b=mask[stock.idx[i+1]],c=mask[stock.idx[i+2]];assert(a===b&&b===c);if(a)taggedTriangles++;}
  assert(taggedTriangles===faces*2&&vertices===mask.filter(x=>x>0).length&&hash(stock)===stockHash);
  assert(g.attributes.position.count===mask.length&&room.vertices>=mask.length&&room.indices>=g.index.count);
  rows.push({id,stock:encode(stock),mask:b64(mask),stockHash,maskHash:createHash('sha256').update(Buffer.from(mask.buffer)).digest('hex'),stockRoom:room,triangles:g.index.count/3,faces,vertices,taggedTriangles});g.dispose();
 }
 const sourceCamera=shot.source, camera={eye:shot.eye,target:shot.at,fov:sourceCamera.fov,scope:name+' exact authored route source eye, original aim and FOV archived; source mesh and owner rejoined fresh'};
 const data={nativeInfo,camera,palette:city.palette,rows,admitted,held};
 const bytes=JSON.stringify(data);writeFileSync(join(out,name+'.json.gz'),gzipSync(bytes,{level:6}));
 result.push({name,camera,archivedRankPin:ranking.pin,sourcePin:nativeInfo.source,admitted,heldCount:held.length,held,rows:rows.map(({stock,mask,...r})=>r),dataSHA256:createHash('sha256').update(bytes).digest('hex')});
 console.log(name,'candidates',candidates.length,'admitted',admitted.length,'cells',rows.length,'faces',rows.reduce((a,x)=>a+x.faces,0),'old screen rank',admitted.reduce((a,x)=>a+x.wallPixelsArchived,0),'held',held.length);
}
for (const f of ['pages/city/look.ts','pages/city/facade.ts','src/page/draw.ts','src/draw/whole.ts'])gitRead(f);
const receipt={nativeInfo,sourceHashes:currentHashes(),lenses:result};
writeFileSync(join(out,'macro-extraction-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
