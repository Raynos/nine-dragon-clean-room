import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE} from '../area/native.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
const p=process.argv[4],out=process.argv[5],groups=new Set(['2','3','1963','1966','2287','2300','16','2649','2634','2554','2650','2571','2655','2642','2654','2653','2663','2651','19','20','10','15','17','18']);
const exactKey=(r)=>JSON.stringify([r.cell,r.row,String(r.piece),r.center,r.half]);
const ranked=new Map();
for(const f of readdirSync(join(p,'area/output')).filter(f=>f.endsWith('.json'))){
 const d=JSON.parse(readFileSync(join(p,'area/output',f)));assert.equal(d.pin,nativeInfo.source);
 for(const g of d.ranked){if(!groups.has(g.key.split(':')[1]))continue;
  for(const r of g.rows){const k=exactKey(r),v=ranked.get(k)??[];v.push({lens:d.source.id,pixels:r.pixels,wallPixels:r.wallPixels,nearCell:r.nearCell,possibleCards130:r.possibleCards130,skyline:r.skyline});ranked.set(k,v)}
 }}

const result={},all=[],matched=new Set();
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const piece=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;const g=String(piece?.g??b.of??'');
 if(!groups.has(g))continue;
 const r={cell,row:b.nth,piece:piece?.id??null,pieceIndex:b.piece??null,group:g,kind:piece?.kind??null,shape:piece?.shape??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,inside:!!b.inside,hull:!!b.hull,near:!!b.near,far:showsFar(b),phone:showsFar(b,THIN_PHONE)};
 const k=exactKey(r),l=(ranked.get(k)??[]).filter(a=>a.nearCell||r.far);if(l.length)matched.add(k);
 all.push({...r,actualAuthoredSourceSamples:l,potentialClearFar:l.reduce((s,a)=>s+(a.nearCell||a.possibleCards130.length||a.skyline?0:a.pixels),0)});
 const v=result[g]??={fragments:0,far:0,phone:0,pieces:new Set(),paint:{},ranked:0,clearFarSamples:0,nearSamples:0,coverSamples:0};
 v.fragments++;v.far+=Number(r.far);v.phone+=Number(r.phone);v.pieces.add(String(r.piece));const code=String(r.paint?.as??'none');v.paint[code]=(v.paint[code]??0)+1;v.ranked+=Number(l.length>0);v.clearFarSamples+=l.reduce((s,a)=>s+(a.nearCell||a.possibleCards130.length||a.skyline?0:a.pixels),0);v.nearSamples+=l.reduce((s,a)=>s+(a.nearCell?a.pixels:0),0);v.coverSamples+=l.reduce((s,a)=>s+(a.possibleCards130.length||a.skyline?a.pixels:0),0);
}
const unmatchedRankKeys=[...ranked.keys()].filter(k=>!matched.has(k));
const rankRefs=all.flatMap(r=>r.actualAuthoredSourceSamples.map(a=>JSON.stringify([exactKey(r),a.lens])));const repeatedRankReferences=rankRefs.length-new Set(rankRefs).size;
all.sort((a,b)=>b.potentialClearFar-a.potentialClearFar||a.group.localeCompare(b.group)||String(a.piece).localeCompare(String(b.piece)));
for(const v of Object.values(result))v.uniquePieces=v.pieces.size,delete v.pieces;
writeFileSync(join(out,'next-flight-native-queue.json.gz'),gzipSync(JSON.stringify(all)));
writeFileSync(join(out,'next-flight-native-queue-receipt.json'),JSON.stringify({nativeInfo,groups:result,allRows:all.length,exactAuthoredRankRows:ranked.size,matchedAuthoredRankRows:matched.size,unmatchedRankKeys,repeatedRankReferences,sourceHashes:currentHashes(),scope:'Ready commissioning exact native rows only; not new models. Need audit existing prior candidate packages and valid source camera before fitting. Includes three actual archived flight trace cameras; not a live capture.'},null,2)+'\n');
console.log(result);
