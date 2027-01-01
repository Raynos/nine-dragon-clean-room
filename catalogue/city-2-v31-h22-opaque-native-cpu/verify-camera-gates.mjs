import {cells,city,nativeInfo,mod,showsFar,currentHashes} from './native.mjs';
import {H22OpaquePilot} from './opaque-deck-adapter.ts';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[4],lensPath=process.argv[5],D=JSON.parse(gunzipSync(readFileSync(join(out,'v31-far-art-pilot-data.json.gz')))),shots=JSON.parse(readFileSync(lensPath));
const pilot=new H22OpaquePilot(cells,D);assert.equal(pilot.accepted,48);assert.equal(pilot.held.length,0);
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');
settle(()=>true);
const bytes=(a,b)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)),eq=(a,b)=>{assert.deepEqual(a.at,b.at);for(const k of ['pos','nrm','paint','idx'])assert(bytes(a[k],b[k]),k);};
const targetCells=new Map();
for(const x of D.cells){const a=targetCells.get(x.cell)??[];const b=cells.solid(x.cell).boxes.find(b=>b.piece===x.pieceIndex&&b.nth===x.nth);assert(b);a.push({x,b});targetCells.set(x.cell,a);}
const rows=[];
for(const shot of shots){
 const h=shot.hero,e={x:shot.eye[0],y:shot.eye[1],z:shot.eye[2]};const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(h,{x:0,y:0,z:0});
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const cover=b=>coveredBy(b.was??b,skylineCard.covers)||risk.some(c=>coveredBy(b.was??b,c.covers));
 let nearHolds=0,coverHolds=0,accepted=0,nearExact=0,allMaskedExact=0,changedAllowedCells=0,wholeStockOnlyCells=0,maskedOwners=0;
 for(const [cell,owners] of targetCells){
   const target=new Set(owners.map(r=>r.b));
   // Actual near stock path remains Cells.make; it never enters the FAR pilot.
   const full=cells.make(cell).mesh;
   if(near.has(cell)){nearHolds+=owners.length;eq(full,cells.make(cell).mesh);nearExact++;continue;}
   const absent=b=>!showsFar(b)||cover(b);
   const safe=owners.filter(r=>!absent(r.b));
   coverHolds+=owners.filter(r=>absent(r.b)).length;accepted+=safe.length;
   const stock=cells.make(cell,absent).mesh,candidate=pilot.make(cell,absent);
   // Exact CPU replacement count: only safe opaque source owners change native count.
   const ex=safe.reduce((a,r)=>a+r.x.replacement.indices-36,0);
   assert.equal(candidate.idx.length-stock.idx.length,ex);
   if(safe.length)changedAllowedCells++;else{eq(stock,candidate);wholeStockOnlyCells++;}
   const maskAll=b=>absent(b)||target.has(b);
   eq(cells.make(cell,maskAll).mesh,pilot.make(cell,maskAll));allMaskedExact++;
   // Mask selected owner set by actual near/cover filter: only admitted unmasked cells can change.
   const held=owners.filter(r=>absent(r.b));
   assert(held.every(r=>!safe.includes(r)));
   maskedOwners+=held.length;
   eq(full,cells.make(cell).mesh);
 }
 assert.equal(accepted+nearHolds+coverHolds,D.cells.length);
 rows.push({lens:shot.id,eye:shot.eye,hero:shot.hero,nearCells:near.size,riskCards:risk.length,nearOwnerHolds:nearHolds,coverOwnerHolds:coverHolds,sourceAllowedOwners:accepted,nearStockExactCells:nearExact,allSelectedMaskByteExactCells:allMaskedExact,changedAllowedCells,wholeStockOnlyCells,maskedOwners});if(rows.length%6===0)global.gc?.(); console.log('gate',rows.length,shot.id,accepted,nearHolds,coverHolds);
}
const sum=k=>rows.reduce((a,r)=>a+r[k],0);
writeFileSync(join(out,'camera-gate-validation.json'),JSON.stringify({pin:nativeInfo.source,sourceLenses:rows.length,sourceOwners:D.cells.length,nearOwnerHolds:sum('nearOwnerHolds'),coverOwnerHolds:sum('coverOwnerHolds'),allowedOwnerLensTests:sum('sourceAllowedOwners'),nearStockExactCells:sum('nearStockExactCells'),absentMaskByteExactCells:sum('allSelectedMaskByteExactCells'),wholeStockOnlyCells:sum('wholeStockOnlyCells'),scope:'Actual native Cells.make/optional FAR candidate masked counts across exact authored/recorded source eye/hero and same-eye reaim routes, current CellStream near + conservative possible cover and skyline gating. Near path stock only; mask all candidate rows byte exact. No runtime or GPU integration, no actual frame/visibility claim.',rows},null,2)+'\n');
console.log('source gate checks',rows.length,sum('nearOwnerHolds'),sum('coverOwnerHolds'),sum('allSelectedMaskByteExactCells'));
