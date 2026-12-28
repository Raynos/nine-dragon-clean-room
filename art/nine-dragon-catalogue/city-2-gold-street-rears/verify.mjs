import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const load=n=>JSON.parse(readFileSync(n+'.json'));
const a=load('stock-proof'),b=load('off-proof'),c=load('on-proof');
assert.deepEqual(a,b);
assert.equal(a.all.length,12);assert.equal(c.wallTriangles-a.wallTriangles,270);
for(const key of ['hungHash','panesHash','lampsHash'])assert.equal(a[key],c[key]);
for(let i=0;i<a.all.length;i++){
 const x=a.all[i],y=c.all[i],diff=x.seed===1780?180:x.seed===1626?90:0;
 assert.equal(y.triangles-x.triangles,diff);
 assert.deepEqual({...x,triangles:y.triangles,geometryHash:y.geometryHash},y);
 assert.equal(x.geometryHash===y.geometryHash,diff===0);
}
const m=load('stock-shapes'),n=load('on-shapes');
const tri=(g,i)=>JSON.stringify(g.index.slice(i,i+3).map(j=>Object.values(g.attrs).flatMap(({stride,array})=>array.slice(j*stride,j*stride+stride))));
const reports=[];
for(let i=0;i<m.trial.length;i++){
 const x=m.trial[i],y=n.trial[i];
 const count=new Map();
 for(let j=0;j<y.index.length;j+=3){const k=tri(y,j);count.set(k,(count.get(k)??0)+1);}
 for(let j=0;j<x.index.length;j+=3){const k=tri(x,j),v=count.get(k);assert.ok(v>0);count.set(k,v-1);}
 const rest=[...count].filter(([,v])=>v>0).reduce((s,[,v])=>s+v,0);
 assert.equal(rest,(y.index.length-x.index.length)/3);
 reports.push({seed:x.seed,trianglesStock:x.index.length/3,trianglesTrial:y.index.length/3,added:rest,existingTriangleAttributesPreserved:true});
}
writeFileSync('verification.json',JSON.stringify({source:'049726043ac62e634b1e81867733ae8253763554',sourceFacadeRequests:12,unchangedFacadeRequests:10,unchangedPanes:87,unchangedHungRequests:true,unchangedLightsAndSolidOutputs:true,stockUnflaggedEqual:true,details:reports,scope:'native Shape and facade generator for pinned Gold Street rears with atlas lookup and hang calls recorded; no full game/visibility check'},null,2)+'\n');
console.log(reports);
