import {root,commit,loaded} from './hooks.mjs';
import {city} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {EVERY}=await mod('src/zone/city/district.ts');
const gitRead=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show','HEAD:'+p],{maxBuffer:64*1024*1024})};
const [pub,qPath]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(qPath))).filter(r=>['1063', '1065', '1070', '1087', '1090', '1096', '1098', '1099', '1101', '1112', '1147', '1179', '1187', '1228', '1229', '1230', '1231', '1232', '1238', '1245', '1246', '1250', '1255', '1258', '1266', '1295', '1296', '1316', '1428', '1429', '1702', '1720', '1721', '1722', '1723', '2060', '2098', '2101', '250', '2605', '2606', '2659', '2667', '3132', '3134', '3135', '3144', '3578', '3746', '3782', '3783', '3794', '3795', '3797', '3798', '497', '5051', '896', '903', '905', '906', '907', '938', '941', '942'].includes(String(r.group))&&r.far&&r.phone&&!r.was&&!r.inside&&!r.hull&&!r.near&&r.paint.as>=64),byName=new Map(q.map(r=>{ const src=city.city.pieces[r.pieceIndex];assert.equal(src.id,r.piece);return[nameOf({x:src.c[0],y:src.c[1],z:src.c[2]}),r]}));
assert.equal(byName.size,new Set(q.map(r=>r.piece)).size);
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
const hashes=Object.fromEntries([...loaded].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
const receipt={pin:commit,ownersExpected:byName.size,matchedOwners:new Set(rows.map(r=>r.owner)).size,fronts:rows.length,rawBays,clippedBays,actualHoles,actualClosed,cutBands,hungFixtures,walk,nativeFrontBlob:hashes[frontPath],cutBlob:hashes[cutPath],sourceBlobHashes:hashes,scope:'Current packed CityFronts archive and real current Passages clipped bays; raw/clip aperture, fixture and walk union supplied; not display screenshots.'};
writeFileSync(join(pub,'worker-guards.json.gz'),gzipSync(JSON.stringify({receipt,rows}),{level:9}));writeFileSync(join(pub,'worker-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log({...receipt,sourceBlobHashes:Object.keys(hashes).length});
