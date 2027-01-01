import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {cells,city,mod,nativeInfo,currentHashes,gitRead} from './native-route.mjs';
const {CityFronts,keyOf,nameOf}=await mod('src/fronts/plain.ts'),{Passages}=await mod('src/fronts/passages.ts'),{roomOfRow}=await mod('src/zone/city/cuts.ts'),{cellOf}=await mod('src/core/space.ts'),{EVERY}=await mod('src/zone/city/district.ts');
const cut=JSON.parse(gitRead('src/zone/city/cuts/878defec.json')).map(roomOfRow);
const sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})));
const ps=new Passages(cut,sills);
const archive=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts')));
const targets=[];
for(const p of city.city.pieces.filter(p=>String(p.g)==='100'&&['376','377'].includes(String(p.id)))){
 const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 const fronts=archive.in(cellOf(...p.c)).filter(f=>keyOf(f)===key);
 assert.equal(fronts.length,4);
 targets.push({piece:p.id,fronts:fronts.map(f=>({id:f.id,at:f.at,turn:f.turn,wide:f.wide,high:f.high,bands:ps.bands(f),bays:ps.bays(f)}))});
}
assert.equal(targets.length,2);
writeFileSync(process.argv[4],gzipSync(JSON.stringify({pin:nativeInfo.source,targets,sourceCuts:cut.length,sourceApproaches:sills.length,sourceHashes:currentHashes()}),{level:9}));
console.log('actual worker front guards',targets.flatMap(a=>a.fronts).map(f=>[f.id,f.bands.length,f.bays.filter(b=>b.walk).length, f.bays.filter(b=>['shop','door','shutter'].includes(b.fill?.is)).length,f.bays.filter(b=>b.hung?.length).length]));
