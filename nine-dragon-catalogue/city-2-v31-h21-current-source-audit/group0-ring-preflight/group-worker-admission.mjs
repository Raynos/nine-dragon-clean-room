import {built,city,nativeInfo,mod,gitRead} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
const [pub]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(join(pub,'group627-current-housing-queue.json.gz')))).map(x=>x.source),guard=JSON.parse(gunzipSync(readFileSync(join(pub,'worker-guards.json.gz'))));
const {Painted}=await mod('src/zone/city/painted.ts');const {Fronts,default:signed}=await mod('src/zone/city/painters/fronts.ts');const {Maker}=await mod('src/fronts/make.ts');const {CityFronts,nameOf,keyOf,isHouse}=await mod('src/fronts/plain.ts');const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');const {shut}=await mod('src/zone/city/cut.ts');const {EVERY,CARDS,settle}=await mod('src/zone/city/district.ts');settle(()=>true);const {coveredBy}=await mod('src/zone/city/blocks.ts');const {cellOf}=await mod('src/core/space.ts');
const archive=new CityFronts(gunzipSync(gitRead('src/zone/city/fronts/878defec.fronts'))),passages=new Passages(JSON.parse(gitRead('src/zone/city/cuts/878defec.json')).map(roomOfRow),EVERY.flatMap(c=>c.interiors??[]));
const ids=new Set(q.map(r=>r.piece)),names=new Map(),cellsWanted=new Set(),actual=[];const rowsByPiece=new Map();for(const b of built.geo.solids){if(b.since||b.was||b.near||b.inside||b.hull)continue;let l=rowsByPiece.get(b.piece);if(!l){l=[];rowsByPiece.set(b.piece,l)}l.push(b);}
for(const r of q){
 const p=city.city.pieces[r.pieceIndex];assert.equal(String(p.id),r.piece);const ss=rowsByPiece.get(r.pieceIndex)??[];assert.equal(ss.length,1);const b=ss[0],name=nameOf(b);assert(isHouse(b));assert(!names.has(name));names.set(name,r.piece);cellsWanted.add(cellOf(b.x,b.y,b.z));actual.push({piece:r.piece,name,sourceRow:b.nth,cell:cellOf(b.x,b.y,b.z),possibleReadyCovers:CARDS.filter(c=>c.open&&c.covers?.length&&coveredBy(b,c.covers)).map(c=>c.id)});
}
const cases=[];
const fmt=x=>({owner:names.get(keyOf(x.f)),cell:x.cell,face:x.f.id,row:x.b.row,col:x.b.col,seed:x.b.seed,kind:x.b.fill.is,hung:x.b.hung.map(h=>[h.is,h.x,h.y,h.wide,h.high,h.out,h.seed]),hole:x.b.hole??null,walk:!!x.b.walk});
for(const mode of ['stock-no-covers','all-open-card-covers']){
 const cards=mode==='stock-no-covers'?[]:CARDS.filter(c=>c.open&&c.covers?.length);
 const maker=new Maker(archive,false,passages),log=[];
 const faux={cells:new Map(),changes:0,tells:w=>{if(cellsWanted.has(w.stands)){log.push(w);maker.stands(w.stands,w.houses);}},near:()=>{},lifts:()=>{}};
 const fakePainter={stands:(id,parts)=>{if(cellsWanted.has(id))Fronts.prototype.stands.call(faux,id,parts)},near:()=>{}};
 const painter=new Painted(city,shut(built.geo.solids),{there:()=>b=>!b.since&&!cards.some(c=>coveredBy(b.was??b,c.covers??[])),again:()=>{}},[{...signed,opens:()=>fakePainter}]);await painter.opens({});
 const messages=log.map(w=>({cell:w.stands,houses:w.houses.filter(h=>names.has(h[0]))}));
 const admitted=[...cellsWanted].flatMap(cell=>maker.in(cell).filter(x=>names.has(keyOf(x.f))).map(fmt));
 cases.push({mode,messages,admitted});
 console.log(mode,'standing selected',messages.reduce((n,w)=>n+w.houses.length,0),'actual clipped bays',admitted.length);
}
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const set=x=>x.map(x=>JSON.stringify(canonical(x))).sort();
const expected=guard.rows.flatMap(r=>r.clipped.map(b=>({owner:r.owner,cell:r.cell,face:r.f.id,row:b.row,col:b.col,seed:b.seed,kind:b.kind,hung:b.hung,hole:b.hole,walk:b.walk})));
assert.deepEqual(set(expected),set(cases[0].admitted));
writeFileSync(join(pub,'worker-source-admission.json.gz'),gzipSync(JSON.stringify({nativeInfo,actual,cases,exactNoCoverArchiveClippedMatches:expected.length,scope:'Actual current Painted, Fronts.prototype.stands, Maker.in with source CityFronts and Passages, no renderer or Web Worker transport. Source no-cover and all-open-ready cover scenarios, not live game.'}),{level:9}));
writeFileSync(join(pub,'worker-source-admission-receipt.json'),JSON.stringify({source:nativeInfo.source,owners:actual.length,exactNoCoverArchiveClippedMatches:expected.length,openCoverAdmittedBays:cases[1].admitted.length,possibleReadyCoverOwners:actual.filter(x=>x.possibleReadyCovers.length).length,scope:'Do not force stale/inactive fronts into active near geometry; native FAR candidate remains cover-gated.'},null,2)+'\n');
