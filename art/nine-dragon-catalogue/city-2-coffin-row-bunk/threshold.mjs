import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const {vertices,index}=JSON.parse(readFileSync('native.json'))['bed-home-b'][1];
const p=index.slice(210,216).map(i=>vertices[i]); // existing frontmost sill, not floor or mattress
const [a,b,c,, ,d]=p;
assert.ok(p.every(v=>v.mat===4&&v.position[2]===a.position[2]));
assert.ok(a.position[1]>.05&&b.position[1]===0&&a.position[0]===b.position[0]&&c.position[0]===d.position[0]);
const verts=vertices.slice(), out=[...index.slice(0,210),...index.slice(216)];
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const q=(a,b,c,d,x,y)=>blend(blend(b,c,x),blend(a,d,x),y);
const xs=[0,.025,.05,.15,.25,.35,.5,.65,.75,.85,.95,.975,1], ys=[0,.12,.3,.61,.86,1];
const offset=(u,w)=>-0.004*Math.sin(Math.PI*u)*Math.sin(Math.PI*w)**.75;
const norm=(m,n)=>{const l=Math.hypot(m,n,1);return [-m/l,-n/l,1/l]};
for(const w of ys)for(const u of xs){
 const pos=q(a.position,b.position,c.position,d.position,u,w);pos[2]+=offset(u,w);
 const du=(offset(Math.min(1,u+.001),w)-offset(Math.max(0,u-.001),w))/.002/(c.position[0]-b.position[0]);
 const dw=(offset(u,Math.min(1,w+.001))-offset(u,Math.max(0,w-.001)))/.002/(a.position[1]-b.position[1]);
 const grain=.85+.10*Math.sin(2.8*u+5.4*w)+.047*Math.sin(19*u+30*w);
 const dry=.76+.21*Math.sin(Math.PI*u)**.4*Math.sin(Math.PI*w)**.6;
 const own=q(a.own,b.own,c.own,d.own,u,w).map((v,i)=>v*grain*dry*[.93,.84,.72][i]);
 verts.push({...a,position:pos,normal:norm(du,dw),own,uv:q(a.uv,b.uv,c.uv,d.uv,u,w)});
}
const n=xs.length;
for(let j=0;j<ys.length-1;j++)for(let k=0;k<n-1;k++){
 const o=vertices.length+j*n+k;
 out.push(o,o+1,o+n+1,o,o+n+1,o+n);
}
assert.equal(out.length/3,462);
const bounds=(verts,ix)=>[0,1,2].map(k=>{const c=ix.map(i=>verts[i].position[k]);return [Math.min(...c),Math.max(...c)]});
assert.deepEqual(bounds(verts,out),bounds(vertices,index));
writeFileSync('threshold.json',JSON.stringify({vertices:verts,index:out,triangles:out.length/3})+'\n');
console.log('Only two stock front sill triangles recut; 462 bunk triangles vs 344, exact envelope, 4 mm maximum recess, original floor/mattress/other faces unchanged.');
