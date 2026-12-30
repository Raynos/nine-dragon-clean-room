import assert from 'node:assert/strict';
import {cells,city,mod,nativeInfo,currentHashes,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
const {farArt,farArtOn}=await mod('src/page/far-art.ts');
const out=process.argv[4], data=JSON.parse(gunzipSync(readFileSync(join(out,'source-carriers.json.gz'))));
const target=new Map(data.rows.map(r=>[r.key,r]));
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
const same=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength));
const allStock=cells.ids.flatMap(id=>cells.solid(id).boxes), archive='https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/878defec-7f242b7d.city.gz';
assert(!farArtOn(archive,allStock,''));assert(!farArtOn(archive,allStock,'?v31NewTowerArt=invalid'));assert.equal(farArtOn(archive,allStock,'?v31NewTowerArt=yes'),'substrate');assert.equal(farArtOn(archive,allStock,'?v31NewTowerArt=strict'),'strict');
assert(!farArtOn('future',allStock,'?v31NewTowerArt=yes'));assert(!farArtOn(archive,[{paint:{as:96}}],'?v31NewTowerArt=yes'));
const result=[];
for(const name of ['desktop','phone']){
 const thin=name==='phone'?THIN_PHONE:undefined, reject=b=>!showsFar(b,thin);
 let boxes=0,vertices=0,indices=0,bytes=0,changed=0,changedRows=0,checkedCells=0,nearMarkers=0,untaggedRows=0,wrongIdentityTests=0,markerRows=new Set(),emptyRetired=0,filteredUnchanged=0;
 const expectedRows=data.rows.filter(r=>name==='desktop'||r.phone);
 for(const cell of cells.ids){
  const original=cells.solid(cell).boxes, admitted=original.filter(b=>!reject(b));boxes+=admitted.length;
  const stock=cells.make(cell,reject).mesh, candidate=cells.make(cell,reject,true).mesh;
  assert(same(stock.pos,candidate.pos)&&same(stock.idx,candidate.idx));if(stock.paint)assert(same(stock.paint,candidate.paint));else assert(!candidate.paint);
  vertices+=stock.pos.length/3;indices+=stock.idx.length;bytes+=stock.pos.length*4+stock.nrm.length+(stock.paint?.length??0)+stock.idx.length*4;
  const restored=candidate.nrm.slice();
  for(let i=0;i<admitted.length;i++){
   const b=admitted[i], row=target.get(sig(cell,b));
   let changes=0;
   for(let face=0;face<6;face++)for(let a=0;a<4;a++){
    const j=(24*i+face*4+a)*4+3, old=stock.nrm[j], neo=restored[j];
    if (old===neo)continue;
    assert(row,JSON.stringify({cell,i,b}));assert((old&127)===row.code-32&&(neo&127)===row.code&&((old&128)===(neo&128))&&[0,1,4,5].includes(face));
    restored[j]=old;changes++;changed++;
   }
   if(row){assert.equal(changes,16);changedRows++;markerRows.add(row.key);}
   else{assert.equal(changes,0);untaggedRows++;}
  }
  assert(same(stock.nrm,restored));checkedCells++;
  // Default near mesh from exact same current cell must never carry reserved aliases.
  const near=cells.make(cell).mesh;
  for(let j=3;j<near.nrm.length;j+=4)if((near.nrm[j]&127)>=96&&(near.nrm[j]&127)<=111)nearMarkers++;
  if(admitted.some(b=>target.has(sig(cell,b)))){
   // Remove every selected owner from the same slot: regenerated dirty/demolished
   // CPU current far mesh has zero tags, stock remaining unchanged.
   const filtered=b=>reject(b)||target.has(sig(cell,b)), rest=cells.make(cell,filtered).mesh, art=cells.make(cell,filtered,true).mesh;
   assert(same(rest.nrm,art.nrm)&&same(rest.pos,art.pos)&&same(rest.idx,art.idx));filteredUnchanged++;
   for(const b of admitted.filter(b=>target.has(sig(cell,b)))){
    const row=target.get(sig(cell,b)), sample={nrm:new Int8Array(24*4)};for(let k=3;k<96;k+=4)sample.nrm[k]=row.code-32;
    for(const fake of [{...b,nth:b.nth+1},{...b,piece:b.piece+1},{...b,x:b.x+.0001},{...b,of:'0'},{...b,paint:{...b.paint,tint:b.paint.tint+1}},{...b,hy:b.hy+.001}]){
     const a=sample.nrm.slice(), test={nrm:a};farArt(cell,[fake],test);assert(same(a,sample.nrm));wrongIdentityTests++;
    }
   }
  }
 }
 assert.equal(markerRows.size,expectedRows.length);assert.equal(changedRows,expectedRows.length);assert.equal(changed,expectedRows.length*16);assert.equal(nearMarkers,0);
 result.push({name,boxes,checkedCells,vertices,indices,stockPackedMeshBytes:bytes,geometryExtraBytes:0,changedKindBytes:changed,exactRows:changedRows,untaggedRows,nearMarkers,dirtyRemovalCellsChecked:filteredUnchanged,wrongIdentityTests,allOtherBytesExact:true});
}
writeFileSync(join(out,'native-carrier-proof.json'),JSON.stringify({nativeInfo,scope:'actual current source Cells.make desktop/phone; exact stock buffers with only 16 low-bit vertical kind bytes changed per marked row. No GPU or full Whole runtime claim. Stock source and flag-off same logic; removal passes native make no stale kind bytes.',result,sourceHashes:currentHashes()},null,2)+'\n');
console.log(result);
