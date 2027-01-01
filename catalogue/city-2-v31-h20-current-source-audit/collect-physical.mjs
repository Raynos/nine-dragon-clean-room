import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [rankDir,out]=process.argv.slice(4);
const {joinMesh}=await mod('src/page/cells.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
let lenses=[],rank=[],keygroup=new Set, rankKey=new Set;
const key=r=>JSON.stringify([r.cell,r.piece===null?null:String(r.piece),r.group===null?null:String(r.group),r.center,r.half]);
for(const f of readdirSync(rankDir).filter(x=>x.endsWith('.json')).sort()){
 const buf=readFileSync(join(rankDir,f)),d=JSON.parse(buf);assert.ok([nativeInfo.source,'31efbefbd4b70bad48fa5f8c984d63ebd2ba676f','43c4aa16b63fff490a1ce5b805fa2e0a1005720e','7b8b3eaf09dc262ff3538e605e7c3244a37980ab','d00d9d57cf9b2e4a14218855803c5b120889d070','deeb975c680333613f30cfe6c0f2aa09d0b401b5'].includes(d.pin)); // H13 pixel observations + new H15 actual source CPU ranks
 const s=d.source,eye=s.eye,h=s.hero,e={x:eye[0],y:eye[1],z:eye[2]},stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0});
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130),sure=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=90);
 lenses.push({id:s.id,source:s,near,risk,sure,rankFile:f,rankPin:d.pin,rankSHA256:createHash('sha256').update(buf).digest('hex')});
 for(const g of d.ranked)for(const r of g.rows){ rank.push({...r,lens:s.id,rankGroup:g.key,rankPin:d.pin});rankKey.add(key(r)); if(r.group)keygroup.add(r.group); }
}
const all=[],groups={};let matches=0;
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null,g=String(p?.g??b.of??'');
 const r={cell,row:b.nth??null,piece:p?.id??null,pieceIndex:b.piece??null,group:p?.g??null,sourceOwnerGroup:g||null,kind:p?.kind??null,shape:p?.shape??null,of:b.of??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,inside:!!b.inside,hull:!!b.hull,near:!!b.near,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE)};
 if(keygroup.has(g)){
 const s=groups[g]??={nativeRows:0,desktopFAR:0,phoneFAR:0,eligible:0};s.nativeRows++;s.desktopFAR+=+r.far;s.phoneFAR+=+r.phone;s.eligible+=+(r.far&&r.phone&&!r.inside&&!r.hull&&!r.was&&!r.near&&r.since===null);
 }
 if(!rankKey.has(key(r)))continue;
 matches++;
 const m=joinMesh([b],undefined,[0,0,0]);r.nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 r.staticSkyline=coveredBy(b.was??b,skylineCard.covers);
 r.coverByLens=lenses.map(s=>({lens:s.id,nearCell:s.near.has(cell),possibleCards130:s.risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),possibleCards90:s.sure.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline:r.staticSkyline}));
 all.push(r);
}
writeFileSync(join(out,'current-native-ranked-rows.json.gz'),gzipSync(JSON.stringify(all)));
writeFileSync(join(out,'current-ranked-refs.json.gz'),gzipSync(JSON.stringify(rank)));
writeFileSync(join(out,'source-receipt.json'),JSON.stringify({nativeInfo,lenses:lenses.map(({id,source,rankFile,rankPin,rankSHA256})=>({id,source,rankFile,rankPin,rankSHA256})),sourceHashes:currentHashes(),rankSourceRows:rank.length,distinctRankRows:rankKey.size,matchedNativeRows:matches,groupNativeCounts:groups,scope:'Current native physical candidate extraction keyed cell/stable-piece/group/center/half, deliberately excludes mutable nth. Historical refs require independent prior-native mesh/cover-flag join and current nth remap; fresh changed-source reraster refs require exact current row. Not yet approved source visibility.'},null,2)+'\n');
console.log(nativeInfo,lenses.length,all.length,rank.length,rankKey.size);
