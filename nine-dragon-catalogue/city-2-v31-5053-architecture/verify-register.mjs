import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {root,loaded,target} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {nameOf,keyOf,CityFronts}=await mod('src/fronts/plain.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const gitRead=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show',target+':'+p],{maxBuffer:16e6})};
const packed=readFileSync(process.argv[3]);assert.equal(createHash('sha256').update(packed).digest('hex'),'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const raw=gunzipSync(packed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString());
const fs=gitRead('src/zone/city/fronts/878defec.fronts'),cs=gitRead('src/zone/city/cuts/878defec.json');
const fronts=new CityFronts(gunzipSync(fs)),ps=new Passages(JSON.parse(cs.toString()).map(roomOfRow),EVERY.flatMap(c=>c.interiors??[]));
const owners=new Map();for(const p of city.city.pieces){const [x,y,z]=p.c,k=nameOf({x,y,z}),l=owners.get(k)??[];l.push(p);owners.set(k,l)}
const group=city.city.pieces.filter(p=>String(p.g)==='5053'),homes=group.filter(p=>p.shape==='homes');
const got=new Map(),faces=new Set(),r=x=>Math.round(x*10000)/10000;
for(const cell of fronts.cells){const counts=new Map();for(const f of fronts.in(cell)){
 const ordinal=counts.get(f.id)??0;counts.set(f.id,ordinal+1);
 const own=owners.get(keyOf(f))??[];if(own.length!==1||String(own[0].g)!=='5053')continue;
 const id=[cell,f.id,ordinal].join('|');faces.add(id);
 for(const b of ps.bays(f)){if(!b.hole||!['window','balcony'].includes(b.fill.is))continue;
  const h=b.hole,k=[id,b.row,b.col,b.seed].join('|'),kind=b.fill.is==='window'?'window.'+b.fill.kind:'balcony.'+b.fill.rail;
  assert(!got.has(k));got.set(k,[own[0].id,kind,...[b.x,b.y,b.wide,b.high,h.x,h.y,h.wide,h.high,b.fill.behind.lit,b.fill.behind.curtain].map(r)]);
 }
}}
const prior=new Map();
for(const f of readdirSync(process.argv[4]).filter(f=>f.startsWith('view-addresses-')&&f.endsWith('.json.gz'))){
 for(const cell of JSON.parse(gunzipSync(readFileSync(join(process.argv[4],f)))))for(const q of cell.rows){
  if(q.o.length!==1||String(q.o[0][0])!=='5053')continue;
  for(const v of q.v){const k=[cell.cell,q.f[0],q.f[1],v[0],v[1],v[2]].join('|');assert(!prior.has(k)); prior.set(k,[q.o[0][1],v[3],...v.slice(5,13),v[18],v[19]])}
 }
}
assert.equal(homes.length,124);assert.equal(group.length,746);assert.equal(faces.size,453);assert.equal(got.size,1050);assert.equal(prior.size,1050);
for(const [k,v] of got)assert.deepEqual(v,prior.get(k),k);
const dependencies=Object.fromEntries([...loaded].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',target+':'+p],{encoding:'utf8'}).trim()]));
const rec={pin:target,group:'5053',sourcePieces:group.length,originalHomes:homes.length,currentArchiveFaces:faces.size,privateClosedViews:got.size,priorExactAddressesAndPartGeometryMatched:got.size,sourceStableIdTypeKindLocalGeometryLightCurtainMatched:true,hashOfSortedCurrentClosedAddressDetails:createHash('sha256').update(JSON.stringify([...got].sort((a,b)=>a[0].localeCompare(b[0])))).digest('hex'),dependencies};
writeFileSync(join(process.argv[5],'register-current.json'),JSON.stringify(rec,null,2)+'\n');console.log({...rec,dependencies:Object.keys(dependencies).length})
