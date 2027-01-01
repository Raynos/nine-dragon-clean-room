import {root,commit,loaded} from './hooks.mjs';
import {city,mod,gitRead,currentHashes,nativeInfo} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {EVERY}=await mod('src/zone/city/district.ts');
const [qPath,guardsPath,out]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(qPath))).rows,guards=JSON.parse(gunzipSync(readFileSync(guardsPath))).rows;
const byName=new Map(q.map(r=>{const src=city.city.pieces[r.pieceIndex];assert.equal(String(src.id),r.piece);return[nameOf({x:src.c[0],y:src.c[1],z:src.c[2]}),r]}));
const gby=new Map(guards.filter(r=>q.some(a=>a.piece===String(r.owner))).map(r=>[String(r.cell)+'|'+r.f.id,r]));
const archive=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts'))),passages=new Passages(JSON.parse(gitRead('src/zone/city/cuts/878defec.json')).map(roomOfRow),EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s}))));
let result=[],dedup=new Set(),other=0;const ord=new Map(),cats={};
for(const cell of archive.cells)for(const f of archive.in(cell)){
 const faceKey=String(cell)+'|'+f.id,ordinal=ord.get(faceKey)??0;ord.set(faceKey,ordinal+1);
 const owner=byName.get(keyOf(f));if(!owner)continue;const g=gby.get(faceKey);assert(g&&String(g.owner)===owner.piece);
 for(const b of passages.bays(f))if(b.hole){
  const h=b.hole,k=[String(cell),f.id,b.row,b.col,b.seed,ordinal];
  const matches=g.clipped.filter(x=>x.row===b.row&&x.col===b.col&&x.seed===b.seed&&x.hole&&['x','y','wide','high'].every(v=>Math.abs(x.hole[v]-h[v])<1e-9));
  assert.equal(matches.length,1);if(!['window','balcony'].includes(b.fill.is)){other++;continue}
  const c=b.fill.is==='window'?'window.'+b.fill.kind:'balcony.'+b.fill.rail;
  const key=JSON.stringify(k);assert(!dedup.has(key));dedup.add(key);cats[c]=(cats[c]??0)+1;
  result.push([k,{originalOwner:owner.piece,closedKind:c,aperture:[h.x,h.y,h.wide,h.high]}]);
 }
}
writeFileSync(join(out,'guarded-closed-addresses.json.gz'),gzipSync(JSON.stringify(result.sort((a,b)=>JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])))),{level:9}));
writeFileSync(join(out,'current-register-guard-receipt.json'),JSON.stringify({sourceCommit:commit,rawReleaseSHA256:nativeInfo.releaseSHA256,exactClosedAddressGuards:result.length,closedKinds:cats,nonClosedApertures:other,sourceHashes:currentHashes(),scope:'Canonical original packed worker archive iteration: archive cell, exact face ID, row, col, seed, duplicate-face ordinal, closed kind and exact Passages-clipped aperture independently rejoined to source guard archive. Protected original identities, no window asset remaster.'},null,2)+'\n');
console.log('canonical addresses',result.length,cats,other);
