import assert from 'node:assert/strict';
import {cells,city,showsFar,THIN_PHONE,nativeInfo,currentHashes} from '../area/native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
const base=process.argv[4],out=process.argv[5];
const read=(team,file)=>JSON.parse(gunzipSync(readFileSync(join(base,'nd2-v31-hour8-'+team,'publish',file))));
const sets={};
for(const n of ['2664','2640-2665','5062','major','major-column','flight-towers','flight-banks']){
 const p=read(n,'placements.json.gz');sets[n]=p.map(r=>r.source??r);
}
const key=r=>[r.cell,r.row,String(r.piece)].join('|');
const all=Object.values(sets).flat(),want=new Set(all.map(key)),index=new Map();
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const record={cell,row:b.nth,piece:p?.id??null,pieceIndex:b.piece,group:p?.g??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE)};
 const k=key(record);if(want.has(k)){const v=index.get(k)??[];v.push(record);index.set(k,v)}
}
const nearly=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-6);
const matching=(r,v)=>nearly(r.center??r.sourceCenter,v.center)&&nearly(r.half??r.sourceHalf,v.half)&&(r.activePieceIndex??r.pieceIndex??r.activeIndex??v.pieceIndex)===v.pieceIndex&&String(r.group??v.group)===String(v.group)&&(r.paint===undefined||same(r.paint,v.paint))&&(r.rot===undefined||same(r.rot??{x:0,y:0,z:0,w:1},v.rot));
const results={},owners=new Set(),rows=new Set();
for(const [n,rs] of Object.entries(sets)){
 let matched=0,ambiguous=0,far=0,phone=0,held=[];const uniqueIds=new Set(),uniqueRows=new Set();
 for(const r of rs){const k=key(r),v=(index.get(k)??[]).filter(v=>matching(r,v));if(!v.length){held.push({k,r,stock:index.get(k)});continue}
 matched++;if(v.length>1)ambiguous++;far+=v.some(x=>x.far);phone+=v.some(x=>x.phone);
 const id=String(r.piece);uniqueIds.add(id);owners.add(id);const exact=JSON.stringify([k,r.center,r.half]);uniqueRows.add(exact);rows.add(exact)
 }
 results[n]={declared:rs.length,matched,ambiguous,far,phone,distinctExactRows:uniqueRows.size,distinctStableIds:uniqueIds.size,held:held.slice(0,5),heldCount:held.length};
}
const receipt={source:nativeInfo,results,declaredReferenceCount:all.length,matchedReferenceCount:Object.values(results).reduce((n,r)=>n+r.matched,0),distinctExactRows:rows.size,distinctStableIds:owners.size,currentHashes:currentHashes(),scope:'Native current stock exact source identity only; does not verify live render, exact transferred geometry or installation.'};
writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({...receipt,currentHashes:Object.keys(receipt.currentHashes).length},null,2));
assert.equal(receipt.declaredReferenceCount,receipt.matchedReferenceCount);
