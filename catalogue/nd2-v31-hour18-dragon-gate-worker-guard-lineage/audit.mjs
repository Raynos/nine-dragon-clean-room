import {built,city,nativeInfo,mod,gitRead,currentHashes,cells} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import assert from 'node:assert/strict';
const [pub, priorPath]=process.argv.slice(4);
const prior=JSON.parse(gunzipSync(readFileSync(priorPath))), ids=new Set(prior.map(x=>x.owner));
const actualIds=new Set([...ids].filter(x=>x!=='3390').concat(['3390.0','3390.1','3390.2','3390.3']));
const {Painted}=await mod('src/zone/city/painted.ts');
const {Fronts,default:signed}=await mod('src/zone/city/painters/fronts.ts');
const {Maker}=await mod('src/fronts/make.ts');
const {CityFronts,nameOf,keyOf,isHouse,houseOf,sidesOf,isBoard}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {shut}=await mod('src/zone/city/cut.ts');
const {EVERY,CARDS,settle}=await mod('src/zone/city/district.ts');settle(()=>true);
const {coveredBy}=await mod('src/zone/city/blocks.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');
const {cellOf}=await mod('src/core/space.ts');
const fPath='src/zone/city/fronts/878defec.fronts',cPath='src/zone/city/cuts/878defec.json';
const archive=new CityFronts(gunzipSync(gitRead(fPath))),cuts=JSON.parse(gitRead(cPath)).map(roomOfRow),passages=new Passages(cuts,EVERY.flatMap(c=>c.interiors??[]));
const selectedPieces=city.city.pieces.filter(p=>actualIds.has(String(p.id)));
const byIndex=new Map(city.city.pieces.map((p,i)=>[i,p.id]));
const actual=selectedPieces.map(p=>({id:String(p.id),p,solids:built.geo.solids.filter(b=>byIndex.get(b.piece)===p.id).map(b=>({nth:b.nth,cell:cellOf(b.x,b.y,b.z),name:nameOf(b),house:isHouse(b),board:isBoard(b),box:b,covers:CARDS.filter(c=>c.open&&c.covers?.length&&coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline:coveredBy(b.was??b,skylineCard.covers)}))}));
assert.equal(selectedPieces.length,17);
const actualNames=new Set(actual.flatMap(p=>p.solids.map(b=>b.name))),cellsWanted=new Set(prior.map(r=>r.cell).concat(actual.flatMap(r=>r.solids.map(s=>s.cell))));
const oldNames=new Set(prior.map(r=>r.face.slice(0,r.face.lastIndexOf(' '))));
const matches=new Map();
for (const c of cellsWanted){for(const f of archive.in(c)){if(oldNames.has(keyOf(f))) { const rr=prior.filter(r=>r.cell===c&&r.face===f.id); if(rr.length) matches.set(c+'|'+f.id,f); }}}
assert.equal(matches.size,prior.length);
const scenarios=[];
for(const mode of ['stock-no-covers','dragon-gate-ready','all-open-card-covers','skyline-only']){
 const cards=mode==='dragon-gate-ready'?CARDS.filter(c=>c.id==='dragon-gate'&&c.open):mode==='all-open-card-covers'?CARDS.filter(c=>c.open&&c.covers?.length):mode==='skyline-only'?[skylineCard]:[];
 const maker=new Maker(archive,false,passages), log=[], partAudit=[];
 // Only capture messages from the actual Fronts.stands. No GPU or worker transport. This invokes actual renderer-side selection function, not a reimplementation.
 const faux={cells:new Map(),changes:0,tells:w=>{if(cellsWanted.has(w.stands)){log.push(w);maker.stands(w.stands,w.houses);}},near:()=>{},lifts:()=>{}};
 const fakePainter={stands:(id,parts)=>{if(cellsWanted.has(id)){partAudit.push({id,parts:parts.filter(p=>p.boxes.some(b=>actualNames.has(nameOf(b))||oldNames.has(nameOf(b)))).map(p=>({no:p.no,kind:p.kind,boxes:p.boxes.map(b=>({name:nameOf(b),nth:b.nth,owner:byIndex.get(b.piece),house:isHouse(b),board:isBoard(b),tint:b.paint?.tint}))}))});Fronts.prototype.stands.call(faux,id,parts);}},near:()=>{}};
 const painter=new Painted(city,shut(built.geo.solids),{there:()=>b=>!b.since&&!cards.some(c=>coveredBy(b.was??b,c.covers??[])),again:()=>{}},[{...signed,opens:()=>fakePainter}]);
 await painter.opens({});
 const messages=log.map(w=>({cell:w.stands,houses:w.houses.filter(h=>oldNames.has(h[0])||actualNames.has(h[0]))}));
 const admitted=[...cellsWanted].flatMap(c=>maker.in(c).filter(x=>oldNames.has(keyOf(x.f))||actualNames.has(keyOf(x.f))).map(x=>({cell:c,face:x.f.id,seed:x.b.seed,row:x.b.row,col:x.b.col,fill:x.b.fill.is,hung:x.b.hung.map(h=>[h.is,h.seed])})));
 scenarios.push({mode,coverCardIDs:cards.map(c=>c.id),messages,partAudit,admitted});
 console.log(mode,'messages',messages.reduce((n,x)=>n+x.houses.length,0),'admitted bays',admitted.length);
}
writeFileSync(join(pub,'actual-worker-admission.json.gz'),gzipSync(JSON.stringify({nativeInfo,actual,scenarios,rawArchivedFaces:matches.size}),{level:9}));
writeFileSync(join(pub,'source-archive-faces.json.gz'),gzipSync(JSON.stringify(prior.map(r=>({prior:r,raw:matches.get(r.cell+'|'+r.face),clipped:passages.bays(matches.get(r.cell+'|'+r.face)),bands:passages.bands(matches.get(r.cell+'|'+r.face))}))),{level:9}));
writeFileSync(join(pub,'source-hashes.json'),JSON.stringify(currentHashes(),null,2)+'\n');
