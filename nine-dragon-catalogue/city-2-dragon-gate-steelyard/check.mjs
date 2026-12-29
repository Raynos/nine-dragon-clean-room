import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {Shape}=await mod('src/look/parts/shape.ts'),{weighs}=await mod('src/zone/rooms/things-to-do.ts'),{dice}=await mod('src/look/stand/street.ts');
const options=process.argv[4]==='stock'?['']:['','?gateScale=invalid','?gateScale=brass'];
const outputs={};
for(const q of options){
 window.location.search=q;
 const draws=Object.fromEntries(Object.entries(weighs.parts).map(([k,fn])=>{
  const sh=new Shape();fn(sh); const g=sh.build();g.computeBoundingBox();
  const pos=g.attributes.position.array,idx=g.index.array;
  assert.ok(pos.every(Number.isFinite)&&idx.every(i=>i<g.attributes.position.count),k);
  return [k,g];
 }));
 const hash=g=>{const h=createHash('sha256'); for(const a of [g.index.array,...Object.values(g.attributes).map(x=>x.array)]) h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
 const r=weighs.begins(dice(98119)), parts=new Map(Object.keys(draws).map(k=>[k,new THREE.Object3D()]));
 const timeline=createHash('sha256'); let ticks=0,mid;
 const get=k=>parts.get(k);
 const mesh=(g,o)=>({offset:[0,0,0],pos:Array.from(g.attributes.position.array).map((_,i,a)=>{const j=i-i%3;return new THREE.Vector3(a[j],a[j+1],a[j+2]).applyMatrix4(o.matrixWorld).getComponent(i%3)}),idx:Array.from(g.index.array),tint:Array.from(g.attributes.aTint.array),surf:Array.from(g.attributes.aSurf.array)});
 for(;!r.done&&ticks<3600;ticks++){
  const t=(ticks+1)/60;const sound=r.tick(1/60,r.wise());r.shows(get,t);
  const frame=[sound,r.count,...[...parts].map(([k,o])=>[k,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.visible])];timeline.update(JSON.stringify(frame));
  for (const o of parts.values()) o.updateMatrixWorld();if(ticks===184)mid=Object.fromEntries([...parts].filter(([,o])=>o.visible).map(([k,o])=>[k,mesh(draws[k],o)]));
 }
 assert.ok(r.done&&mid);
 outputs[q]={hashes:Object.fromEntries(Object.entries(draws).map(([k,g])=>[k,hash(g)])),motion:timeline.digest('hex'),ticks,triangles:Object.values(draws).reduce((a,g)=>a+g.index.count/3,0),
   bounds: Object.fromEntries(Object.entries(draws).map(([k,g])=>[k,[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]])), lens:{from:weighs.from,to:weighs.to,fov:weighs.fov}};
 if(process.env.PREVIEW&&(q===''||q.endsWith('brass')))writeFileSync(join(process.env.PREVIEW,q?'brass.json':'stock.json'),JSON.stringify(mid));
}
if(process.argv[4]!=='stock'){
 const baseline=JSON.parse(readFileSync(join(process.argv[3],'baseline.json'),'utf8'))[''];
 assert.deepEqual(outputs[''],baseline);assert.deepEqual(outputs['?gateScale=invalid'],baseline);
 const brass=outputs['?gateScale=brass'];
 assert.deepEqual(Object.keys(brass.hashes).filter(k=>baseline.hashes[k]!==brass.hashes[k]),['beam','pan','weight']);
 assert.equal(brass.motion,baseline.motion);assert.equal(brass.ticks,baseline.ticks);
 for(const k of ["pan","weight"]) assert.deepEqual(brass.bounds[k],baseline.bounds[k]);
 assert.ok(brass.bounds.beam.flat().every((v,i)=>Math.abs(v-baseline.bounds.beam.flat()[i])<0.00061));
 assert.ok(brass.triangles>baseline.triangles&&brass.triangles<5000);
}
writeFileSync(join(process.argv[3],process.argv[4]==='stock'?'baseline.json':'receipt.json'),JSON.stringify(outputs,null,2)+'\n');
console.log(Object.fromEntries(Object.entries(outputs).map(([q,x])=>[q,{tris:x.triangles,bounds:x.bounds,ticks:x.ticks}])));
