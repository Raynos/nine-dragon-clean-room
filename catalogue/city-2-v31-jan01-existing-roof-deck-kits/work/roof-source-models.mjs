import {city,roofRows,mod,nativeInfo,currentHashes} from './native.mjs';
import assert from 'node:assert/strict';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';
const q=JSON.parse(readFileSync(new URL('../results/roof-model-queue.json',import.meta.url)));const out=process.argv[4];mkdirSync(out,{recursive:true});
const {thingsOf,KINDS}=await mod('src/zone/city/roofs.ts'),{things}=await mod('src/zone/city/roof-shapes.ts'),{joinMesh}=await mod('src/page/cells.ts');
const bbox=p=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){const n=i%3;lo[n]=Math.min(lo[n],p[i]);hi[n]=Math.max(hi[n],p[i]);}return{min:lo,max:hi}};
const rows=[];
for(const [ks,x] of Object.entries(q.chosen)){
 const k=+ks,row=roofRows[x.rowIndex];assert.deepEqual(row,x.row);const local=[k,0,0,0,0,row[5],...(row.length>6?[row[6]]:[])];
 const stock=joinMesh(thingsOf([local],city.palette),undefined,[0,0,0]);const detailed=things([local]); const d=detailed.attributes.position.array;
 const stockBounds=bbox(stock.pos), nearBounds=bbox(d), union={min:stockBounds.min.map((v,i)=>Math.min(v,nearBounds.min[i])),max:stockBounds.max.map((v,i)=>Math.max(v,nearBounds.max[i]))};
 const family=KINDS[k].name;
 rows.push({kind:k,family,rowIndex:x.rowIndex,row,local,sourceStem:family.replaceAll(' ','-'),stockBounds,nearBounds,union,stockTriangles:stock.idx.length/3,nearTriangles:detailed.index.array.length/3,stockPartCount:stock.pos.length/72,sourceBestView:x.bestLens,sourceStockFirstHit:x.bestLensSamples,pooledSourceFirstHit:x.samples,stockHash:createHash('sha256').update(Buffer.from(stock.pos.buffer)).update(Buffer.from(stock.nrm.buffer)).update(Buffer.from(stock.idx.buffer)).digest('hex')});
 const n=Array.from(stock.nrm),t=Array.from(stock.paint??[]),c=Array.from({length:stock.pos.length/3},(_,i)=>{const v=city.palette[t[i*3]]??0x808080;return [(v>>16)&255,(v>>8)&255,v&255,255]}).flat();
 writeFileSync(join(out,rows.at(-1).sourceStem+'-stock.json'),JSON.stringify({pos:Array.from(stock.pos),index:Array.from(stock.idx),color:c,normal:n}));
 detailed.dispose();
}
writeFileSync(join(out,'source.json'),JSON.stringify({nativeInfo,rows,sourceHashes:currentHashes()},null,2)); console.log(JSON.stringify(rows,null,2));
