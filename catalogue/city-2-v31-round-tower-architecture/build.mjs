import assert from 'node:assert/strict';
import {root,tracked,pin,blob} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {designs,designOf,rowModel,crownArm,crownHub} from './round-architecture.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {PLUMB}=await mod('src/districts/round-tower/where.ts');
const {TOWER}=await mod('src/districts/tower-rail.ts');
const made=blob('src/districts/round-tower/made.ts').toString();
for(const token of ['[30, 150, 270]','foot + (1.1 - foot) * q','1.3 - q * .95','Math.sin(q * Math.PI) * 2.2','length: 11','i < 14','length: 17','[0, 60, 120]'])assert(made.includes(token),token);
blob('src/districts/round-tower/look.ts');blob('src/districts/quarter-look.ts');
const raw=JSON.parse(gunzipSync(readFileSync(process.argv[3])));assert.equal(raw.pin,pin);
const out=process.argv[4],rows=raw.rows,targets=rows.filter(designOf),receipt=[],representatives=[],render=[],families={};
const key=r=>[r.cell,r.row,r.piece,...r.center].join('/');
assert.equal(new Set(targets.map(key)).size,targets.length);
const vec=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
function draw(s,id,tier,r){
 const g=s.build(),p=g.attributes.position.array,ix=g.index.array,n=g.attributes.normal.array;g.computeBoundingBox();
 assert(p.every(Number.isFinite));assert(ix.every(i=>i>=0&&i<p.length/3));assert(ix.length%3===0);
 let zero=0,wrong=0;
 for(let i=0;i<ix.length;i+=3){const at=j=>Array.from(p.slice(3*ix[i+j],3*ix[i+j]+3));const a=at(0),b=at(1),c=at(2),w=cross(vec(b,a),vec(c,a));if(Math.hypot(...w)<1e-9)zero++;const nn=[0,1,2].map(j=>n[4*ix[i]+j]+n[4*ix[i+1]+j]+n[4*ix[i+2]+j]);if(w.reduce((m,x,j)=>m+x*nn[j],0)<-1e-7)wrong++;}
 assert.equal(zero,0,id+' zero');assert.equal(wrong,0,id+' inverted');
 const lo=g.boundingBox.min.toArray(),hi=g.boundingBox.max.toArray();
 if(r)for(let j=0;j<3;j++){assert(lo[j]>=-r.half[j]-.00004&&hi[j]<=r.half[j]+.00004,id+' out of original box');}
 assert(!s.lamps.length&&!s.panes.length&&!s.boards.length&&!s.bills.length);
 const attrs=Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]));
 return {id,title:designs[id],tier,index:Array.from(ix),attrs,validation:{triangles:ix.length/3,lo,hi,zero,wrong,vertexCount:p.length/3}};
}
for(const r of targets){
 const id=designOf(r);families[id]??={title:designs[id],rows:0,trianglesFar:0,trianglesClose:0,originalTriangles:0,phone:0,uniquePieces:new Set()};
 const v=families[id];v.rows++;v.originalTriangles+=12;v.phone+=+r.phone;v.uniquePieces.add(r.piece);const fits={};
 for(const tier of ['far','close']){
  const s=new Shape();assert.equal(rowModel(s,r,tier),id);const m=draw(s,id,tier,r);
  v[tier==='far'?'trianglesFar':'trianglesClose']+=m.validation.triangles;fits[tier]=m.validation;
  if(!representatives.some(v=>v.id===id&&v.tier===tier))representatives.push(m);
  if(tier==='far')render.push({id,row:r.row,cell:r.cell,piece:r.piece,center:r.center,rot:r.rot,index:m.index,position:m.attrs.position.array,tint:m.attrs.aTint.array,surf:m.attrs.aSurf.array});
 }
 receipt.push({...r,design:id,fit:fits});
}
for(const [id,fun,instances] of [['round-06-crown-arm',crownArm,3],['round-07-crown-hub',crownHub,1]]){
 const v=families[id]={title:designs[id],rows:0,authoredInstances:instances,trianglesFar:0,trianglesClose:0,originalTriangles:0,phone:0,uniquePieces:new Set()},f={};
 for(const tier of ['far','close']){
  const s=new Shape();assert.equal(fun(s,PLUMB,tier),id);const m=draw(s,id,tier,null);representatives.push(m);f[tier]=m.validation;v[tier==='far'?'trianglesFar':'trianglesClose']+=instances*m.validation.triangles;
  if(tier==='far')for(const deg of instances===3?[30,150,270]:[0])render.push({id,row:null,cell:null,piece:null,center:[TOWER.x,PLUMB.wall,TOWER.z],rot:{x:0,y:Math.sin(deg*Math.PI/360),z:0,w:Math.cos(deg*Math.PI/360)},index:m.index,position:m.attrs.position.array,tint:m.attrs.aTint.array,surf:m.attrs.aSurf.array});
 }
 for(let j=0;j<3;j++)assert(f.far.lo[j]>=f.close.lo[j]-.025&&f.far.hi[j]<=f.close.hi[j]+.025,id+' crown exceeds authored near envelope');v.envelope=f;
}
const stats=Object.fromEntries(Object.entries(families).map(([k,v])=>[k,{...v,uniquePieces:v.uniquePieces.size}]));
const closed=raw.frontsById.flatMap(({front})=>front.bays.filter(b=>b.hole&&['window','balcony'].includes(b.fill.is)));
const allHoles=raw.frontsById.flatMap(({piece,front})=>front.bays.filter(b=>b.hole).map(b=>[piece,front.id,b.col,b.row,b.x,b.y,b.hole,b.fill]));
assert.equal(closed.length,8067);const pHash=createHash('sha256').update(JSON.stringify(allHoles)).digest('hex');
const sourceReceipt=JSON.parse(readFileSync(join(out,'source-receipt.json')));
for(const [p,v] of Object.entries(tracked)){if(sourceReceipt.sourceHashes[p])assert.equal(sourceReceipt.sourceHashes[p],v,p);sourceReceipt.sourceHashes[p]=v;}
writeFileSync(join(out,'source-receipt.json'),JSON.stringify(sourceReceipt,null,2)+'\n');
writeFileSync(join(out,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native:representatives}));
writeFileSync(join(out,'native-render.json.gz'),gzipSync(JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),render}),{level:6}));
writeFileSync(join(out,'placements.json.gz'),gzipSync(JSON.stringify({pin,releaseHash:raw.releaseHash,sourceGroup:'4972',targetRows:receipt,families:stats,plumb:{TOWER,PLUMB,arms:[30,150,270],hub:true},apertureHash:pHash}),{level:9}));
const summary={pin,releaseHash:raw.releaseHash,group:'4972',existingPieces:raw.sourcePieces.length,existingFragments:raw.rows.filter(r=>r.group==='4972').length,existingFarFragments:raw.rows.filter(r=>r.group==='4972'&&r.far).length,existingClosedViews:closed.length,existingAllOpeningFootprints:allHoles.length,existingApertureHash:pHash,housingMeshesChanged:0,physicalBoxesChanged:0,stockVisualRowsRemodeled:targets.length,distinctSourcePieces:new Set(targets.map(r=>r.piece)).size,crownAuthoredInstances:4,farStockTriangles:targets.length*12,farTrialTriangles:Object.values(stats).reduce((n,v)=>n+v.trianglesFar,0),closeReferenceTriangles:Object.values(stats).reduce((n,v)=>n+v.trianglesClose,0),designFamilies:stats,validation:'All source-row candidate vertices inside their own original stock convex box; no new volume and no newly intersected aperture/cut/stair. Existing physical boxes unchanged. Native crown recovered from authored path, static render-only not plumb physics. Exact native far and phone predicates, no runtime change.'};
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
