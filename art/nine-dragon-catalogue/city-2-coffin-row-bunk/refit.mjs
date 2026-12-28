import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const native=JSON.parse(readFileSync('native.json'));
const [far,near]=native['bed-curtain-half'];
const {vertices:v,index:ix}=near;
const vs=v.slice(), index=ix.slice(54); // Keep the stock 16 rod triangles and all their exact data.
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const quad=(a,b,c,d,u,w)=>blend(blend(a,b,u),blend(d,c,u),w);
const crossed=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const diff=(a,b)=>a.map((x,i)=>x-b[i]);
const normalize=a=>{const l=Math.hypot(...a);assert.ok(l>1e-9);return a.map(x=>x/l)};
for(let s=0;s<9;s++){
 const i=6*s;
 const a=v[ix[i]], b=v[ix[i+1]], c=v[ix[i+2]], d=v[ix[i+5]];
 assert.ok([a,b,c,d].every(v=>v.mat===0));
 assert.deepEqual([v[ix[i+3]].position,v[ix[i+4]].position],[a.position,c.position]);
 const place=(u,w)=>{
  const p=quad(a.position,b.position,c.position,d.position,u,w);
  // Rounded pleats rather than a sawtooth, but never cross the held edge or add volume outside the original depth.
  const z0=mix(a.position[2],d.position[2],w),z1=mix(b.position[2],c.position[2],w);
  p[2]=mix(z0,z1,(1-Math.cos(Math.PI*u))*.5);
  return p;
 };
 const start=vs.length;
 // Gather the top and shape a 14 mm stitched roll above the original hem.
 const rows=[0,.009,.021,.09,.29,.57,.84,1];
 for(const w of rows)for(let j=0;j<=4;j++){
  const u=j/4;
  const p=place(u,w), n=normalize(crossed(diff(place(u+.0001,w),place(u-.0001,w)),diff(place(u,w+.0001),place(u,w-.0001))));
  const style=w===.009?.84:w===0?.9:1;
  const own=quad(a.own,b.own,c.own,d.own,u,w).map(v=>v*style);
  vs.push({...a,position:p,normal:n,uv:quad(a.uv,b.uv,c.uv,d.uv,u,w),own});
 }
 for(let j=0;j<rows.length-1;j++)for(let k=0;k<4;k++){
  const p=start+j*5+k;
  index.push(p,p+1,p+6,p,p+6,p+5);
 }
}
const result={vertices:vs,index,triangles:index.length/3};
assert.equal(result.triangles,520);
assert.deepEqual(result.index.slice(0,48),near.index.slice(54));
const span=(idx)=>[0,1,2].flatMap(k=>{const vs=idx.map(i=>result.vertices[i].position[k]);return [Math.min(...vs),Math.max(...vs)]});
assert.deepEqual(span(result.index),span(near.index));
let least=Infinity;
for(let i=0;i<index.length;i+=3){
 const [a,b,c]=index.slice(i,i+3).map(i=>vs[i].position);
 least=Math.min(least,Math.hypot(...crossed(diff(b,a),diff(c,a)))/2);
}
assert.ok(least>1e-8);
writeFileSync('trial.json',JSON.stringify({result,baselineTriangles:near.triangles,farTriangles:far.triangles,extent:span(result.index),minTriangleArea:least})+'\n');
console.log('refined',result.triangles,'triangles, exact stock rod and extents; far untouched; min triangle area',least);
