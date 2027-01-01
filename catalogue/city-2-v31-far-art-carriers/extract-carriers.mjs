import {cells,city,nativeInfo,showsFar,THIN_PHONE,currentHashes} from './native.mjs';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const keys=new Set(), d=[], types={}, byGroup={};
const sig=(cell,b)=>JSON.stringify([cell,b.nth,b.piece,b.of,b.x,b.y,b.z,b.hx,b.hy,b.hz,b.rot??null,b.paint??null,b.was??null]);
let all=0,far=0,unknown=0;
for(const cell of cells.ids) for(const b of cells.solid(cell).boxes){
 all++;const as=b.paint?.as;if(as!==undefined)types[as]=(types[as]??0)+1;
 if(as===81||as===82)unknown++;
 if(!showsFar(b))continue;far++;
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 if(!p||!['4931','5045'].includes(String(p.g))||as!==80||b.of!==String(p.g)||b.hull||b.inside||b.near||b.since||b.paint?.board||(b.rot&&(Math.abs(b.rot.x)>1e-8||Math.abs(b.rot.z)>1e-8)))continue;
 const key=sig(cell,b);assert(!keys.has(key));keys.add(key);
 const code=p.g==='4931'?81:82;
 d.push({cell,row:b.nth,piece:p.id,pieceIndex:b.piece,group:p.g,code,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint,was:b.was??null,phone:showsFar(b,THIN_PHONE),key});
 byGroup[p.g]=(byGroup[p.g]??0)+1;
}
assert.equal(unknown,0);assert(d.length>1000);
const out=process.argv[4];
writeFileSync(join(out,'source-carriers.json.gz'),gzipSync(JSON.stringify({rows:d,palette:city.palette})));
writeFileSync(join(out,'carrier-source-receipt.json'),JSON.stringify({nativeInfo,allStockBoxes:all,farStockBoxes:far,types,unknown,carrierRows:d.length,byGroup,sourceHashes:currentHashes()},null,2)+'\n');
writeFileSync(join(out,'source-carriers.ts'),'// Source-derived exact native row fragment signatures; c7cd286 / release 878defec.\nexport const rows: readonly string[] = '+JSON.stringify([...keys])+';\n');
console.log({all,far,unknown,carrierRows:d.length,byGroup,types});
