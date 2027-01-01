import {root,commit,loaded} from './hooks.mjs';
import {city} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {EVERY}=await mod('src/zone/city/district.ts');
const gitRead=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show','HEAD:'+p],{maxBuffer:64*1024*1024})};
const [pub,qPath]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(qPath))).map(r=>({...r,row:r.nth})),byName=new Map(q.map(r=>{ const src=city.city.pieces[r.pieceIndex];assert.equal(src.id,r.piece);return[nameOf({x:src.c[0],y:src.c[1],z:src.c[2]}),r]}));
assert.equal(byName.size,new Set(q.map(r=>r.piece)).size);
const allNames=new Map();for(const p of city.city.pieces){const k=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});if(byName.has(k)){const a=allNames.get(k)??[];a.push({piece:p.id,group:p.g,shape:p.shape,center:p.c});allNames.set(k,a);}}
for(const [k,r] of byName)assert.equal(allNames.get(k).filter(v=>v.piece===r.piece).length,1);
const directNameReceipt=[...byName].map(([key,r])=>({key,owner:r.piece,allCurrentNativePiecesWithKey:allNames.get(key)}));
const frontPath='src/zone/city/fronts/878defec.fronts',cutPath='src/zone/city/cuts/878defec.json';
const fronts=new CityFronts(gunzipSync(gitRead(frontPath))),cuts=JSON.parse(gitRead(cutPath)).map(roomOfRow),sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s}))),passages=new Passages(cuts,sills),rows=[],uniq=new Set();
let rawBays=0,clippedBays=0,actualHoles=0,actualClosed=0,cutBands=0,hungFixtures=0,walk=0;
for(const cell of fronts.cells) for(const f of fronts.in(cell)){
 const owner=byName.get(keyOf(f));if(!owner)continue;const key=f.id+'|'+owner.piece;
 assert(!uniq.has(key));uniq.add(key);
 const clipped=passages.bays(f),bands=passages.bands(f),raw=f.bays;rawBays+=raw.length;clippedBays+=clipped.length;cutBands+=bands.length;
 for(const b of clipped){actualHoles+=Number(!!b.hole);actualClosed+=Number(!!b.hole&&(b.fill.is==='window'||b.fill.is==='balcony'));hungFixtures+=b.hung.length;walk+=Number(!!b.walk)}
 const compressed=(x)=>x.map(b=>({row:b.row,col:b.col,seed:b.seed,x:b.x,y:b.y,wide:b.wide,high:b.high,hole:b.hole??null,kind:b.fill.is,window:b.fill.is==='window'?b.fill.kind:null,walk:!!b.walk,hung:b.hung.map(h=>[h.is,h.x,h.y,h.wide,h.high,h.out,h.seed]),shadeFrom:b.shadeFrom??null}));
 rows.push({owner:owner.piece,sourceRow:owner.row,cell,f:{id:f.id,at:f.at,turn:f.turn,wide:f.wide,high:f.high,before:f.before??0,street:f.street,free:f.free,reach:f.reach},raw:compressed(raw),clipped:compressed(clipped),bands});
}
const all=new Map(execFileSync('git',['-C',root,'ls-tree','-r','-z',commit],{encoding:'utf8',maxBuffer:64*1024*1024}).split('\u0000').filter(Boolean).map(x=>{const [meta,p]=x.split('	');return[p,meta.split(' ')[2]]}));const hashes=Object.fromEntries([...loaded].sort().map(p=>[p,all.get(p)]));assert(Object.values(hashes).every(Boolean));
const receipt={directNameReceipt,pin:commit,ownersExpected:byName.size,matchedOwners:new Set(rows.map(r=>r.owner)).size,fronts:rows.length,rawBays,clippedBays,actualHoles,actualClosed,cutBands,hungFixtures,walk,nativeFrontBlob:hashes[frontPath],cutBlob:hashes[cutPath],sourceBlobHashes:hashes,scope:'Current packed CityFronts archive and real current Passages clipped bays; raw/clip aperture, fixture and walk union supplied; not display screenshots.'};
writeFileSync(join(pub,'current-worker-guards.json.gz'),gzipSync(JSON.stringify({receipt,rows}),{level:9}));writeFileSync(join(pub,'current-worker-front-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log({...receipt,sourceBlobHashes:Object.keys(hashes).length});
