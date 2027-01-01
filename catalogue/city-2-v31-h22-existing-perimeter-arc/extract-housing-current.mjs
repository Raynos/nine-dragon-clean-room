import {cells,city,nativeInfo,currentHashes,mod,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [fitsFile,out]=process.argv.slice(4),fits=JSON.parse(gunzipSync(readFileSync(fitsFile)));
const {joinMesh}=await mod('src/page/cells.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), wanted=new Map();
for(const x of fits){const s=x.source;if(s.paint.as<64||s.paint.as>80||!x.pockets.length||x.geometryHeld||x.screenGeometryHeld)continue;const key=s.piece+':'+s.cell+':'+s.row;if(!wanted.has(key))wanted.set(key,s)}
const owners=new Map();for(const id of cells.ids)for(const b of cells.solid(id).boxes){const p=city.city.pieces[b.piece];if(!p)continue;const k=String(p.id);owners.set(k,(owners.get(k)??0)+1)}
const records=[],held=[];
for(const s of wanted.values()){
 const key=s.piece+':'+s.cell+':'+s.row;
 const matches=cells.solid(s.cell).boxes.filter(b=>String(city.city.pieces[b.piece]?.id)===s.piece&&eq([b.x,b.y,b.z],s.center)&&eq([b.hx,b.hy,b.hz],s.half)&&eq(b.paint,s.paint)&&sha(joinMesh([b],undefined,[0,0,0]))===s.meshHash);
 if(matches.length!==1||owners.get(s.piece)!==1){held.push({key,reason:'not whole unsplit exact owner',matches:matches.length,ownerFragments:owners.get(s.piece)});continue}
 const b=matches[0];assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.inside&&!b.hull&&!b.was&&!b.near&&!b.since&&!b.room&&!coveredBy(b,skylineCard.covers));
 const m=cells.make(s.cell,x=>x!==b).mesh,ref=joinMesh([b],undefined,m.at);assert.equal(m.pos.length>=72,true);
 const pos=m.pos.slice(0,72),nrm=m.nrm.slice(0,96),paint=m.paint.slice(0,72),idx=m.idx.slice(0,36);
 assert.deepEqual(pos,ref.pos);assert.deepEqual(nrm,ref.nrm);assert.deepEqual(paint,ref.paint);assert.deepEqual(idx,ref.idx);
 records.push({cell:s.cell,piece:s.piece,nth:b.nth,pieceIndex:b.piece,center:s.center,half:s.half,rot:b.rot??null,paint:b.paint,at:m.at,stock:{pos:[...pos],nrm:[...nrm],paint:[...paint],idx:[...idx]},nativeHash:s.meshHash});
}
writeFileSync(join(out,'current-housing-source.json.gz'),gzipSync(JSON.stringify(records),{level:9}));writeFileSync(join(out,'native-stock-source-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),count:records.length,held,scope:'Current exact native stock box bytes validated against current group0 guarded radial candidate source owners; no additional GLBs.'},null,2)+'\n');
console.log(records.length,held);
