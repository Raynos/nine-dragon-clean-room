import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE} from './native.mjs';
const d=JSON.parse(gunzipSync(readFileSync(join(process.argv[4],'faces.json.gz'))));
const targets=d.targets, byKey=new Map();for(const f of targets){const k=[f.paint.as,f.paint.tint,f.own].join('/');(byKey.get(k)??byKey.set(k,[]).get(k)).push(f)}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),range=v=>[Math.min(...v),Math.max(...v)],inter=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
const report={...nativeInfo,stockCells:cells.ids.length,allStockBoxes:0,matchingStockFaces:0,externalPairs:0,matchingIdentityTargetPairs:0,analyticExternalOverlap:0,analyticSameOwnerAlternateOverlap:0,sameOwnerAlternateExamples:[],targetSampleFailures:0,targetSamples:0,sourceHashes:{}};
const fail=[];let touched=new Set();
for(const cell of cells.ids){
 const boxes=cells.solid(cell).boxes;report.allStockBoxes+=boxes.length;
 if(!boxes.some(b=>b.paint&&[68,80].includes(b.paint.as)&&[0,28,111].includes(b.paint.tint)))continue;
 const m=cells.make(cell).mesh;
 for(let k=0;k<boxes.length;k++){
  const b=boxes[k],p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
  if(!b.paint||![68,80].includes(b.paint.as)||![0,28,111].includes(b.paint.tint))continue;
  for(let face=0;face<6;face++){
   const i=k*24+face*4,kind=m.nrm[i*4+3]&127,tint=m.paint[i*3],own=m.paint[i*3+2],gs=byKey.get([kind,tint,own].join('/'));if(!gs)continue;
   const P=Array.from({length:4},(_,a)=>Array.from(m.pos.slice((i+a)*3,(i+a)*3+3)).map((v,j)=>v+m.at[j])), n0=Array.from(m.nrm.slice(i*4,i*4+3)).map(v=>v/127),norm=Math.hypot(...n0),n=n0.map(v=>v/norm);
   report.matchingStockFaces++;
   for(const f of gs){
    const g=f.gate,gn=g.slice(0,3),t=[g[2],0,-g[0]];
    const same=f.piece===p?.id&&f.row===b.nth&&f.cell===cell&&f.face===face&&f.center.every((x,i)=>Math.abs(x-[b.x,b.y,b.z][i])<1e-7)&&f.half.every((x,i)=>Math.abs(x-[b.hx,b.hy,b.hz][i])<1e-7);
    if(same){report.matchingIdentityTargetPairs++;touched.add([f.piece,f.row,f.cell,f.face].join('/'));for(const u of [.05,.15,.35,.55,.75,.95])for(const v of [.05,.15,.35,.55,.75,.95]){
      const pp=mix(mix(P[0],P[1],u),mix(P[3],P[2],u),v),along=dot(pp,t);
      report.targetSamples++;if(!(dot(n,gn)>.99&&Math.abs(dot(pp,gn)-g[3])<=.022&&along>=g[4]+.015&&along<=g[5]-.015&&pp[1]>=g[6]+.015&&pp[1]<=g[7]-.015))report.targetSampleFailures++;
     }continue;}
    report.externalPairs++;if(dot(n,gn)<=.99)continue;
    const along=range(P.map(p=>dot(p,t))),plane=range(P.map(p=>dot(p,gn))),height=range(P.map(p=>p[1]));
    if(inter(plane,[g[3]-.022,g[3]+.022])>=0&&inter(along,[g[4]+.015,g[5]-.015])>=0&&inter(height,[g[6]+.015,g[7]-.015])>=0){const clash={cell,piece:p?.id,row:b.nth,face,desktopFar:showsFar(b),phoneFar:showsFar(b,THIN_PHONE),matched:[f.piece,f.row,f.cell,f.face]};if(p?.id===f.piece&&b.nth===f.row){report.analyticSameOwnerAlternateOverlap++;report.sameOwnerAlternateExamples.push(clash)}else{report.analyticExternalOverlap++;fail.push(clash)}}
   }
  }
 }
}
report.targetFacesReconstructed=touched.size;report.sourceHashes=currentHashes();report.scope='Full current Cells.make all stock boxes (including near-only, hulls, sloping faces and actual squeezed outer cells), exact own/as/tint matched faces and conservative projected interval overlap. Same stable owner/row alternative cut fragment intersections are counted separately; distance <=90 remains untouched. Other stable owner collisions forbidden. District dynamic/dressing not tested.';assert.equal(report.targetFacesReconstructed,32);assert.equal(report.targetSampleFailures,0);assert.equal(report.analyticExternalOverlap,0,JSON.stringify(fail.slice(0,20)));
writeFileSync(join(process.argv[4],'native-all-cell-gate-receipt.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,sourceHashes:Object.keys(report.sourceHashes).length}));
