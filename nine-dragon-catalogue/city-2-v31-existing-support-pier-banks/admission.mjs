import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';
import {cells,mod,showsFar,THIN_PHONE,city,nativeInfo} from './native.mjs';
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const [pub,routeFile]=process.argv.slice(4),shots=JSON.parse(readFileSync(routeFile)),fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz'))));const stream=new CellStream({}, {has:id=>cells.has(id)});
const result=[];
for(const s of shots){
 const eye=s.eye??s.eyes,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},near=stream.wanted(h,{x:0,y:0,z:0}),e={x:eye[0],y:eye[1],z:eye[2]},risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);const active=[];
 for(const r of fit){
  const b=cells.solid(r.cell).boxes.find(b=>b.nth===r.row&&city.city.pieces[b.piece]?.id===r.piece);assert.ok(b);
  const cover=risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers),held=near.has(r.cell)||!showsFar(b)||!showsFar(b,THIN_PHONE)||cover.length||skyline;
  const old=r.coverByLens.find(c=>c.lens===s.id);
  active.push({row:r.row,piece:r.piece,cell:r.cell,near:near.has(r.cell),skyline,cover,desktop:showsFar(b),phone:showsFar(b,THIN_PHONE),eligible:!held,priorNear:old?.nearCell,priorCover:old?.possibleCards130});
 }
 result.push({lens:s.id,active,eligible:active.filter(x=>x.eligible).length,held:active.filter(x=>!x.eligible).length});
}
writeFileSync(join(pub,'current-admission.json'),JSON.stringify({source:nativeInfo.source,scope:'Current exact source card coverage / native desktop and phone FAR eligibility. Hold near and possible card covered source rows at integration; not live renderer.',shots:result},null,2)+'\n');
console.log(result.map(x=>[x.lens,x.eligible,x.held]));
