import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {designs,farDesigns} from './ward-skin.mjs';
const dir=process.argv[2], pl=JSON.parse(readFileSync(join(dir,'placements.json'))), {context}=JSON.parse(readFileSync(join(dir,'context.json')));
const eps=.005;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const axes=(r)=>{let c=1-2*r.y*r.y,s=2*r.y*r.w;return [[c,-s],[s,c]]};
const ob=(r)=>({row:r.row,c:[r.center[0],r.center[2]],y:[r.center[1]-r.half[1],r.center[1]+r.half[1]],a:axes(r.rot),h:[r.half[0],r.half[2]]});
const stock=context.map(ob);
const overlap=(a,b)=>{
 if(Math.min(a.y[1],b.y[1])-Math.max(a.y[0],b.y[0])<eps)return false;
 if(Math.abs(a.c[0]-b.c[0])>Math.hypot(...a.h)+Math.hypot(...b.h)||Math.abs(a.c[1]-b.c[1])>Math.hypot(...a.h)+Math.hypot(...b.h))return false;
 const d=[a.c[0]-b.c[0],a.c[1]-b.c[1]];
 for(const v of [...a.a,...b.a]){
   const ha=a.h[0]*Math.abs(dot(v,a.a[0]))+a.h[1]*Math.abs(dot(v,a.a[1]));
   const hb=b.h[0]*Math.abs(dot(v,b.a[0]))+b.h[1]*Math.abs(dot(v,b.a[1]));
   if(ha+hb-Math.abs(dot(d,v))<eps)return false;
 }
 return true;
};
const getBoxes=d=>{const all=[];d.draw({box(lo,hi){all.push({lo,hi});}});return all};
const byId=new Map(designs.map((d,i)=>[d.id,{near:getBoxes(d),far:getBoxes(farDesigns[i])}]));
let fits=[];
for(const t of pl.placements){
 const a=axes(t.rot), f=t.faceCenter;
 const near=context.filter(s=>s.row!==t.row && Math.abs(s.center[1]-f[1])<s.half[1]+t.half[1]+.02 && Math.hypot(s.center[0]-f[0],s.center[2]-f[2])<Math.hypot(s.half[0],s.half[2])+5);
 const eligible=near.map(ob);
 for(const d of designs){
  const sets=byId.get(d.id), intersects={};
  for(const [tier,arr] of Object.entries(sets)){
   const blockers=new Set();
   for(const {lo,hi} of arr){
    const c=lo.map((v,i)=>(v+hi[i])*.5), h=lo.map((v,i)=>(hi[i]-v)*.5);
    const b={row:t.row,c:[f[0]+c[0]*a[0][0]+c[2]*a[1][0],f[2]+c[0]*a[0][1]+c[2]*a[1][1]],y:[f[1]+lo[1]*t.scaleY,f[1]+hi[1]*t.scaleY],a,h:[h[0],h[2]]};
    assert.ok(c[2]>=0&&lo[0]>=-t.half[0]&&hi[0]<=t.half[0]&&lo[1]*t.scaleY>=-t.half[1]&&hi[1]*t.scaleY<=t.half[1]);
    for(const s of eligible) if(overlap(b,s)) blockers.add(s.row);
   }
   intersects[tier]=[...blockers].sort((a,b)=>a-b);
  }
  fits.push({row:t.row,id:d.id,intersects,passes:intersects.near.length===0&&intersects.far.length===0});
 }
}
const passes=fits.filter(f=>f.passes), blocked=fits.filter(f=>!f.passes), eligible=Object.fromEntries(designs.map(d=>[d.id,passes.filter(f=>f.id===d.id).length]));
writeFileSync(join(dir,'fit.json'),JSON.stringify({scope:'Conservative AABB-of-model-parts transformed as OBBs vs extracted stock upright box fragments; excludes target source row, hulls, non-upright, live replacement geometry and room mask. Positive overlap threshold 5 mm. Not a collision or gameplay certification.',total:fits.length,passes:passes.length,blocked:blocked.length,eligible,blockedDetails:blocked,accepted:passes.map(({row,id})=>({row,id}))},null,2)+'\n');
console.log('fit',passes.length,'blocked',blocked.length,'counts',eligible,'blocked rows',new Set(blocked.map(r=>r.row)).size);
