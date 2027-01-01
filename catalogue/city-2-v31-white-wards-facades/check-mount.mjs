import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';import {mountWardSkin} from './ward-skin.mjs';
const dir=process.argv[3], data=JSON.parse(readFileSync(join(dir,'placements.json'))),fit=JSON.parse(readFileSync(join(dir,'fit.json')));
const {Shape}=await import(pathToFileURL(join(root,'src/look/parts/shape.ts')));
const by=new Map();for(const {row,id} of fit.accepted){if(!by.has(row))by.set(row,[]);by.get(row).push(id);}
const counts={close:0,far:0}, volumes={close:0,far:0}, maxDepth={close:0,far:0};let largestError=0,totalVertices=0;
for(const r of data.placements) {
 const ids=by.get(r.row)??[];if(!ids.length)continue;
 const yaw=r.yawDeg*Math.PI/180, c=Math.cos(yaw),si=Math.sin(yaw),f=r.faceCenter;
 for(const tier of ['close','far']){
  const sh=new Shape();mountWardSkin(sh,r,ids,tier);const g=sh.build();counts[tier]+=g.index.count/3;totalVertices+=g.attributes.position.count;volumes[tier]++;
  for(let i=0;i<g.attributes.position.count;i++){
    const dx=g.attributes.position.getX(i)-f[0], y=g.attributes.position.getY(i)-f[1],dz=g.attributes.position.getZ(i)-f[2],x=c*dx-si*dz,z=si*dx+c*dz;
    const e=Math.max(Math.abs(x)-r.half[0],Math.abs(y)-r.half[1],-z,z-.322,0);
    largestError=Math.max(largestError,e);maxDepth[tier]=Math.max(maxDepth[tier],z);
    assert.ok(Number.isFinite(x+y+z)&&e<.00015,'native mounted bounds row '+r.row);
  }
 }
}
const expected=Object.fromEntries(['close','far'].map(tier=>[tier,fit.accepted.reduce((n,r)=>n+data.moduleDesigns.find(d=>d.id===r.id&&d.tier===tier).triangles,0)]));
assert.deepEqual(counts,expected);
const receipt={scope:'Actual native mounted Shape buffers; source placement transforms, metric bevels and vertical scaling; no game renderer.',rows:volumes,triangles:counts,vertices:totalVertices,maxDepth,largestError};
writeFileSync(join(dir,'mount-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt);
