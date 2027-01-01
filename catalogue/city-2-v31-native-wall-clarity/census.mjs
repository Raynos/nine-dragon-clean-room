import {city,cells,nativeInfo,currentHashes,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const file=readFileSync(process.argv[4]);const housing=JSON.parse(gunzipSync(file));const registered=new Set(housing.map(h=>String(h[0])));assert.equal(registered.size,8857);
const details=[];const seen=new Map();const total={near:{},desktop:{},phone:{}};
const modes=[['near',()=>true,false],['desktop',b=>showsFar(b),true],['phone',b=>showsFar(b,THIN_PHONE),true]];
const add=(o,k,n)=>{o[k]=(o[k]??0)+n;};
for(const [mode,accept,far] of modes){
 const ids=new Set(),homes=new Set(),backs=new Set(),paintHist={},cornerHist={},rows=[],rowHist={},otherIds=new Set();let exact=0,noID=0,rowsTotal=0,tri0=0,vert0=0,elig=0,roof=0;
 for(const cell of cells.ids){
  const boxes=cells.solid(cell).boxes.filter(accept);let matched=0;
  for(const b of boxes){
   rowsTotal++;const paint=b.paint?.as??0;add(rowHist,paint,1);if(paint<64)continue;
   const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
   const stable=p?.id!==undefined&&p?.id!==null?String(p.id):null;add(paintHist,paint,1);matched++;
   if(stable===null){noID++;continue;}
   if(paint<80)homes.add(stable);else backs.add(stable);
   ids.add(stable);if(registered.has(stable))exact++;else otherIds.add(stable);
  }
  if(matched)rows.push([cell,matched]);
  const m=cells.make(cell,far?(b=>!accept(b)):undefined,far).mesh;
  tri0+=m.idx.length/3;vert0+=m.pos.length/3;
  for(let i=0;i<m.nrm.length;i+=4){const k=(m.nrm[i+3]&255)&127;const upright=Math.abs(m.nrm[i+1])/127<=.6;add(cornerHist,k,1);if(k<64)continue; if(upright)elig++;else roof++;}
 }
 const registeredIDs=[...ids].filter(x=>registered.has(x));
 const registeredPhases=[...homes].filter(x=>registered.has(x));
 const counts={mode,sourceRows:rowsTotal,sourceRowsWithHousingOrBackPaint:Object.values(paintHist).reduce((a,b)=>a+b,0),sourceRowsWithRegisteredID:exact,sourceRowsWithoutStableID:noID,uniqueStablePaintOwners:ids.size,uniqueHousingPhaseOwners:homes.size,uniqueBackPaintOwners:backs.size,registeredHousingIDsWithAnyNativePaint:registeredIDs.length,registeredHousingIDsWithHousingPhase:registeredPhases.length,otherStableIDs:otherIds.size,meshVertices:vert0,meshTriangles:tri0,eligibleVerticalPackedCorners:elig,horizontalHousingPaintCornersExcluded:roof,paintRows:paintHist,packedCornerToneHistogram:cornerHist,allPaintRows:rowHist,byCellCount:rows};
 assert.equal(elig>0,true);assert.equal(Object.keys(cornerHist).filter(k=>+k>=81).length,0,'unexpected stock tone above back paint');total[mode]=counts;seen.set(mode,new Set(registeredIDs));console.log(mode,JSON.stringify({...counts,paintRows:undefined,packedCornerToneHistogram:undefined,allPaintRows:undefined,byCellCount:undefined}));
}
const desktop=seen.get('desktop'),phone=seen.get('phone'),near=seen.get('near');assert([...desktop].every(x=>near.has(x)));assert([...phone].every(x=>desktop.has(x)));
const result={nativeInfo,sourceHashes:currentHashes(),registeredHousingCount:registered.size,registerSHA256:createHash('sha256').update(file).digest('hex'),scope:'source cells before dynamic district/painter replacement, no distance/occlusion condition applied; these are potential native tone owners only, not remastered/installed/view counts',total};
writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');
