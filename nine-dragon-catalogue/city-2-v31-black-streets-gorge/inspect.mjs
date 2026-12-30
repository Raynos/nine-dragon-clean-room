import {root,commit} from './hooks.mjs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
globalThis.window={location:{search:''}};
const mod=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {banks,river, bars, wells,mouth,gorgeSolids}=await mod('src/districts/black-streets/gorge.ts');
const {lanyards}=await mod('src/districts/black-streets/lanyard.ts');
const art=process.argv[3]==='candidate', output=process.argv[4], s=new Shape(), rows=[];
const audit=r=>rows.push({...r,triangleStart:s.triangles-r.triangles});
banks(s,false,art,audit);lanyards(s,false);wells(s,art,audit);mouth(s);bars(s);
const g=s.build();
const stats=(g)=>{
 const pos=g.attributes.position.array, idx=g.index.array;
 g.computeBoundingBox();
 assert.ok(pos.every(Number.isFinite)&&idx.every(i=>i<g.attributes.position.count));
 const hash=createHash('sha256'); for(const a of [g.index,...Object.values(g.attributes)])hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 return {triangles:idx.length/3,vertices:g.attributes.position.count,bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()],hash:hash.digest('hex')};
};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// Independent per-placement vertex-envelope proof on the final native buffer.
const pos=g.attributes.position.array,index=g.index.array;
function insidePoly(p,corners){
 const c=[corners[0],corners[1],corners[3],corners[2]];
 const z=c.map((a,i)=>{const b=c[(i+1)%4];return (b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0])});
 return z.every(v=>v>=-0.001)||z.every(v=>v<=0.001);
}
const envelope=rows.map(r=>{
 const {at,turn,kind,dimensions:d}=r, c=Math.cos(turn*Math.PI/180), sn=Math.sin(turn*Math.PI/180), bounds=[ [Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity] ], tol=1e-4;
 let invalid=0, count=0, inverted=0;
 for(let j=r.triangleStart*3;j<(r.triangleStart+r.triangles)*3;j++){
  let k=index[j]*3,q=Array.from(pos.slice(k,k+3)), dx=q[0]-at[0],dz=q[2]-at[2],v=[dx*c-dz*sn,q[1]-at[1],dx*sn+dz*c];
  for(let l=0;l<3;l++){bounds[0][l]=Math.min(v[l],bounds[0][l]);bounds[1][l]=Math.max(v[l],bounds[1][l]);}
  let fit; const box=(a,b)=>v.every((n,i)=>n>=a[i]-tol&&n<=b[i]+tol);
  if(kind==='pier')fit=box([-2,9.75,-4.2],[2,53,-1]);
  else if(kind==='gallery')fit=v[1]>=-.6-tol&&v[1]<=tol&&insidePoly(q,r.corners);
  else if(kind==='inhabited bay')fit=box([-d[0]/2,0,0],[d[0]/2,d[1],.7]);
  else if(kind==='arch')fit=box([-d[0]/2-.1,0,-(d[2]-.4)/2-.14],[d[0]/2+.1,d[1]-.03,(d[2]-.4)/2+.14]);
  else if(kind==='dam sheet')fit=box([-d[0]/2,0,-.02],[d[0]/2,d[1],d[2]-.02]);
  else if(kind==='dam crossbeam')fit=box([-d[0]/2,0,0],[d[0]/2,.24,.24]);
  if(!fit)invalid++;
  count++;
 }
 for(let j=r.triangleStart*3;j<(r.triangleStart+r.triangles)*3;j+=3){
  const vectors=[0,1,2].map(v=>Array.from(pos.slice(index[j+v]*3,index[j+v]*3+3)));
  const a=vectors[1].map((x,i)=>x-vectors[0][i]),b=vectors[2].map((x,i)=>x-vectors[0][i]),N=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const v=(i)=>[g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i)];
  const V=v(index[j]);
  if(Math.hypot(...N)>1e-10&&N.reduce((p,n,i)=>p+n*V[i],0)< -1e-8)inverted++;
 }
 return {kind,at,checkedIndices:count,outside:invalid,bounds,invertedTriangles:inverted};
});
const invalid=envelope.filter(r=>r.outside>0);
assert.equal(invalid.length,0,'Per-placement vertices outside source envelope: '+JSON.stringify(invalid.slice(0,12)));
const inverted=envelope.filter(r=>r.invertedTriangles>0);
assert.equal(inverted.length,0,'Candidate triangle winding inconsistent with native normals: '+JSON.stringify(inverted.slice(0,8)));
const receipt={commit,art,geometry:stats(g),envelope,collisionAndLightSolids:gorgeSolids().length,solidsHash:hash(gorgeSolids()),lampsHash:hash(s.lamps),panesHash:hash(s.panes),boardsHash:hash(s.boards),placements:rows};
writeFileSync(output+'.receipt.json',JSON.stringify(receipt,null,2));
const wanted=(pos,idx,i)=>[0,1,2].some(k=>{const q=idx[i+k]*3;return pos[q+2]>163&&pos[q+2]<253;});
const pack=(g,material=null)=>{
 const pos=g.attributes.position.array,idx=g.index.array, remap=new Map(),p=[],n=[],t=[],surf=[],ind=[];
 for(let i=0;i<idx.length;i+=3){
   if(!wanted(pos,idx,i))continue;
   for(let k=0;k<3;k++){
    const o=idx[i+k];let j=remap.get(o);if(j===undefined){j=p.length/3;remap.set(o,j);p.push(...pos.slice(o*3,o*3+3));n.push(g.attributes.normal.getX(o),g.attributes.normal.getY(o),g.attributes.normal.getZ(o));if(g.attributes.aTint){t.push(...g.attributes.aTint.array.slice(o*4,o*4+4));surf.push(...g.attributes.aSurf.array.slice(o*4,o*4+4));}}ind.push(j);
   }
 }
 return {pos:p,norm:n,idx:ind,tint:t,surf,matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],material};
};
const scene={gorge:pack(g),river:pack(river().geometry,'water')};
writeFileSync(output+'.scene.json',JSON.stringify({scene,lamps:s.lamps,scans:SCANS}));
console.log({art,stats:receipt.geometry,placements:Object.fromEntries([...new Set(rows.map(r=>r.kind))].map(k=>[k,rows.filter(r=>r.kind===k).length]))});
