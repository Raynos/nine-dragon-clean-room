import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod,gitRead} from './native.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [rankDir,out]=process.argv.slice(4),groups=new Set(['283','4931']);
const {joinMesh}=await mod('src/page/cells.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts');const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const lenses=[],rank=[];
for(const f of readdirSync(rankDir).filter(x=>x.endsWith('.json')).sort()){
 const buf=readFileSync(join(rankDir,f)),d=JSON.parse(buf);assert.equal(d.pin,nativeInfo.source);
 const s=d.source,eye=s.eye,h=s.hero,e={x:eye[0],y:eye[1],z:eye[2]},stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0});
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130),sure=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=90);
 lenses.push({id:s.id,source:s,near,risk,sure,rankFile:f,rankSHA256:createHash('sha256').update(buf).digest('hex')});
 for(const g of d.ranked)if(groups.has(g.key.split(':')[1]))for(const r of g.rows)rank.push({...r,lens:s.id});
}
const all=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null,g=String(p?.g??b.of??'');if(!groups.has(g))continue;
 const r={cell,row:b.nth??null,piece:p?.id??null,pieceIndex:b.piece??null,group:g,kind:p?.kind??null,shape:p?.shape??null,of:b.of??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,inside:!!b.inside,hull:!!b.hull,near:!!b.near,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE)};
 const m=joinMesh([b],undefined,[0,0,0]);r.nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 r.staticSkyline=coveredBy(b.was??b,skylineCard.covers);
 r.coverByLens=lenses.map(s=>({lens:s.id,nearCell:s.near.has(cell),possibleCards130:s.risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),possibleCards90:s.sure.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline:r.staticSkyline}));
 all.push(r);
}
assert.equal(lenses.length,8);
writeFileSync(join(out,'current-native-raw.json.gz'),gzipSync(JSON.stringify(all)));
writeFileSync(join(out,'current-ranked-refs.json.gz'),gzipSync(JSON.stringify(rank)));
writeFileSync(join(out,'source-receipt.json'),JSON.stringify({nativeInfo,lenses:lenses.map(({id,source,rankFile,rankSHA256})=>({id,source,rankFile,rankSHA256})),rawNativeRows:all.length,rankSourceRows:rank.length,sourceHashes:currentHashes(),scope:'Actual current native Cell solid rows and conservative exact per-lens near/cover rules; no new geometry, no new raster. Rank files are prior current native FrontSide depth evidence, with actual archive trace camera samples but not live tests.'},null,2)+'\n');
console.log(nativeInfo,all.length,rank.length);
