import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {cells,mod,showsFar,nativeInfo,city,THIN_PHONE,currentHashes} from './native.mjs';
const {joinMesh}=await mod('src/page/cells.ts');
const {thrown,washOf}=await mod('src/fronts/plain.ts');
const selectIds=new Set(['21891','22427','382','383','486','487']);
const nativeRows=[], targets=[], negatives=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 if(!b.paint?.pitch||b.paint.as<64||b.hull||b.inside||!showsFar(b)||!showsFar(b,THIN_PHONE)||Math.abs(b.rot?.x??0)>1e-5||Math.abs(b.rot?.z??0)>1e-5)continue;
 const selected=selectIds.has(p?.id);
 if(!selected && !([28,111,0].includes(b.paint.tint) && [68,80].includes(b.paint.as)))continue;
 const m=joinMesh([b],undefined,[0,0,0]), sha=createHash('sha256');for(const z of [m.pos,m.nrm,m.idx,m.paint])sha.update(Buffer.from(z.buffer));const meshHash=sha.digest('hex');
 for(let face=0;face<6;face++){
  const k=face*4;
  const P=Array.from({length:4},(_,i)=>Array.from(m.pos.slice((k+i)*3,(k+i)*3+3)));
  const n=Array.from(m.nrm.slice(k*4,k*4+3)).map(v=>v/127), ln=Math.hypot(...n), normal=n.map(v=>v/ln);
  if(Math.abs(normal[1])>.001)continue;
  const tangent=[normal[2],0,-normal[0]], dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const s=P.map(p=>dot(p,tangent)), heights=P.map(p=>p[1]), planes=P.map(p=>dot(p,normal)), own=m.paint[k*3+2];
  const min=Math.min(...s), max=Math.max(...s), y0=Math.min(...heights), y1=Math.max(...heights), plane=planes.reduce((s,v)=>s+v,0)/4;
  // quantized nrm can produce slanted deviations; use true face plane derived from vertex differences.
  const u=P[1].map((x,i)=>x-P[0][i]),v=P[2].map((x,i)=>x-P[0][i]);let nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; const length=Math.hypot(...nn);nn=nn.map(x=>x/length*(dot(nn,normal)>0?1:-1));
  const tt=[nn[2],0,-nn[0]],ss=P.map(p=>dot(p,tt)),pp=P.map(p=>dot(p,nn)); const gate=[...nn,pp.reduce((s,v)=>s+v,0)/4, Math.min(...ss),Math.max(...ss),y0,y1];
  const coords=Array.from({length:4},(_,i)=>m.paint[(k+i)*3+1]);
  const row={piece:p?.id??null,activePieceIndex:b.piece??null,group:p?.g??null,cell,row:b.nth,face,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],paint:b.paint,own,coords,normal,P,gate,meshHash};
  if(selected){const lo=Math.min(...coords),hi=Math.max(...coords),tall=b.paint.as===80?3.2:3,ph=b.paint.as===80?0:(b.paint.as-64)/12;row.tall=tall;row.phase=ph;row.bays=[];
   for(let j=Math.floor(y0/tall-ph);j<=Math.floor(y1/tall-ph);j++)for(let i=lo;i<hi;i++)row.bays.push({i,j,...thrown(i,j,own,(j+ph)*tall),base:washOf(.5,(j+ph)*tall,city.palette[b.paint.tint])});
   targets.push(row);
  }else negatives.push(row);
 }
}
assert.equal(new Set(targets.map(x=>x.piece)).size,6);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const match=(f,p,n,as,tint,own)=>{const g=f.gate,nn=g.slice(0,3),tt=[nn[2],0,-nn[0]],d=dot(p,tt);return as===f.paint.as&&tint===f.paint.tint&&own===f.own&&dot(nn,n)>.99&&Math.abs(dot(p,nn)-g[3])<.022&&d>g[4]+.015&&d<g[5]-.015&&p[1]>g[6]+.015&&p[1]<g[7]-.015};
let good=0,bad=0,wrong=0,edgeReject=0,negativePairs=0;const violations=[];
const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
for(const r of targets.concat(negatives)){
 const gates=targets.filter(x=>x.paint.as===r.paint.as&&x.paint.tint===r.paint.tint&&x.own===r.own);
 if(!gates.length)continue;
 const candidate=selectIds.has(r.piece);
 if(!candidate)negativePairs++;
 for(const u of [.05,.15,.35,.55,.75,.95])for(const v of [.05,.15,.35,.55,.75,.95]){
  let p=mix(mix(r.P[0],r.P[1],u),mix(r.P[3],r.P[2],u),v);
  const picked=gates.filter(g=>match(g,p,r.normal,r.paint.as,r.paint.tint,r.own));
  if(candidate){if(!picked.some(g=>g.row===r.row&&g.face===r.face&&g.cell===r.cell))bad++;else good++;if(picked.some(g=>g.row!==r.row||g.face!==r.face||g.cell!==r.cell))wrong++}
  else if(picked.length){violations.push({r,p,picked});}
 }
}
assert.ok(!bad&&!wrong&&!violations.length,JSON.stringify({bad,wrong,violations:violations.slice(0,4)}));
const overlapViolations=[];let analyticPairs=0;
for(const r of negatives)for(const f of targets){
 if(r.paint.as!==f.paint.as||r.paint.tint!==f.paint.tint||r.own!==f.own)continue;
 analyticPairs++;
 const g=f.gate,n=g.slice(0,3),t=[n[2],0,-n[0]];
 if(dot(r.normal,n)<=.99)continue;
 const range=v=>[Math.min(...v),Math.max(...v)],inter=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
 const along=range(r.P.map(p=>dot(p,t))),plane=range(r.P.map(p=>dot(p,n))),height=range(r.P.map(p=>p[1]));
 if(inter(plane,[g[3]-.022,g[3]+.022])>=0 && inter(along,[g[4]+.015,g[5]-.015])>=0 && inter(height,[g[6]+.015,g[7]-.015])>=0)overlapViolations.push({r,f});
}
assert.equal(overlapViolations.length,0,JSON.stringify(overlapViolations.slice(0,2)));

const receipt={nativeInfo,selectedFaces:targets.length,selectedRows:new Set(targets.map(x=>x.row)).size,selectedPieces:selectIds.size,eligibleOtherFaces:negatives.length,matchingNegativeFacesTested:negativePairs,matchingNegativeSamples:negativePairs*36,selectedFaceSamples:good,wrong,negativeHits:violations.length,analyticPairs,analyticOverlapHits:overlapViolations.length,sourceHashes:currentHashes()};
writeFileSync(join(process.argv[4],'faces.json.gz'),gzipSync(JSON.stringify({targets,receipt,palette:city.palette}),{level:9}));
writeFileSync(join(process.argv[4],'gate-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({...receipt,sourceHashes:Object.keys(receipt.sourceHashes).length}));
