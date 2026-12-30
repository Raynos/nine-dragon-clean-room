import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [targetPath,out]=process.argv.slice(4),targets=new Set(JSON.parse(readFileSync(targetPath)));
const {joinMesh}=await mod('src/page/cells.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const {CARDS}=await mod('src/zone/city/district.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const rawBytes=gunzipSync(readFileSync(process.argv[3])),raw=isPacked(rawBytes)?unpackCity(new Uint8Array(rawBytes)):JSON.parse(rawBytes.toString());
const footprints=CARDS.flatMap(k=>(k.footprints??[]).map(b=>({card:k.id,b})));
const corrected=[],baseTargetCount=targets.size;
for(const p of raw.city.pieces){
 if(p.shape!=='homes'||p.steps||p.ends||Math.abs(p.yaw%180)!==90)continue;
 const [x,y,z]=p.c,[w,h,d]=p.size;
 const matches=footprints.filter(({b:{min,max}})=>[x-w/2-min.x,x+w/2-max.x,z-d/2-min.z,z+d/2-max.z,y-h/2-min.y,y+h/2-max.y].every(v=>Math.abs(v)<=.001));
 if(!matches.length)continue;
 const id=String(p.id),actual=city.city.pieces.filter(q=>String(q.id)===id||String(q.id).startsWith(id+'.'));
 targets.add(id); for(const q of actual)targets.add(String(q.id));
 corrected.push({rawID:id,group:p.g,rawCenter:p.c,rawSize:p.size,rawYaw:p.yaw,expectedSwapped:[d,h,w],footprintMatches:matches,activeAfterUndress:actual.map(q=>({piece:q.id,group:q.g,center:q.c,size:q.size,yaw:q.yaw,kind:q.kind,shape:q.shape}))});
}
writeFileSync(join(out,'footprint-candidates.json'),JSON.stringify({sourcePin:nativeInfo.source,releaseSHA256:nativeInfo.releaseSHA256,footprints,matchedRawHousing:corrected,baseTargetCount,expandedTargetCount:targets.size,activeCityPieces:city.city.pieces.length,scope:'Exact six-plane footprint match on untouched packed raw source and actual current undress active originals/fragments. Raw release census separate.'},null,2)+'\n');
writeFileSync(join(out,'targets.json'),JSON.stringify([...targets].sort())+'\n');
const rows=[],pieces=[];let seen=0;
for(const p of city.city.pieces)if(targets.has(String(p.id)))pieces.push({piece:p.id,group:p.g,center:p.c,size:p.size,yaw:p.yaw,kind:p.kind,shape:p.shape});
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;if(!p||!targets.has(String(p.id)))continue;seen++;
 const m=joinMesh([b],undefined,[0,0,0]);const nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 rows.push({cell,row:b.nth??null,piece:p.id,pieceIndex:b.piece,group:p.g,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,near:!!b.near,inside:!!b.inside,hull:!!b.hull,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),staticSkyline:coveredBy(b.was??b,skylineCard.covers),nativeMeshHash});
}
writeFileSync(join(out,'current-native-ledger.json.gz'),gzipSync(JSON.stringify({rows,pieces}),{level:7}));
writeFileSync(join(out,'current-native-receipt.json'),JSON.stringify({nativeInfo,targetStableIds:targets.size,currentPieces:pieces.length,currentNativeRows:rows.length,sourceHashes:currentHashes()},null,2)+'\n');
console.log(nativeInfo,targets.size,pieces.length,rows.length)
