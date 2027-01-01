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
const {Shape}=await mod('src/look/parts/shape.ts'),{crickets}=await mod('src/zone/rooms/things-to-do.ts'),{dice}=await mod('src/look/stand/street.ts');
const options=process.argv[4]==='stock'?['']:['','?cricketCages=invalid','?cricketCages=bamboo'];
const outputs={};
for(const q of options){
 window.location.search=q;
 const draws=Object.fromEntries(Object.entries(crickets.parts).map(([k,fn])=>{
  const sh=new Shape();fn(sh); const g=sh.build();g.computeBoundingBox();
  const pos=g.attributes.position.array,idx=g.index.array;
  assert.ok(pos.every(Number.isFinite)&&idx.every(i=>i<g.attributes.position.count),k);
  return [k,g];
 }));
 const hash=g=>{const h=createHash('sha256'); for(const a of [g.index.array,...Object.values(g.attributes).map(x=>x.array)]) h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
 const r=crickets.begins(dice(98119)), parts=new Map(Object.keys(draws).map(k=>[k,new THREE.Object3D()]));
 const missRun=crickets.begins(dice(98119)), missFrames=[]; for(let i=0;i<300;i++) missFrames.push([missRun.tick(1/60,{x:0,y:0,held:false,press:false}),missRun.count,missRun.says,missRun.far]);
 assert.ok(!missRun.done && missRun.count==='Found 0 of 3');
 const timeline=createHash('sha256'); let ticks=0,mid, pouring, opening;
 const get=k=>parts.get(k);
 const mesh=(g,o)=>({offset:[0,0,0],pos:Array.from(g.attributes.position.array).map((_,i,a)=>{const j=i-i%3;return new THREE.Vector3(a[j],a[j+1],a[j+2]).applyMatrix4(o.matrixWorld).getComponent(i%3)}),norm:Array.from({length:g.attributes.normal.count*3},(_,i)=>{const j=Math.floor(i/3); return new THREE.Vector3(g.attributes.normal.getX(j),g.attributes.normal.getY(j),g.attributes.normal.getZ(j)).transformDirection(o.matrixWorld).getComponent(i%3);}),idx:Array.from(g.index.array),tint:Array.from(g.attributes.aTint.array),surf:Array.from(g.attributes.aSurf.array)});
 for(;!r.done&&ticks<12000;ticks++){
  const t=(ticks+1)/60;const sound=r.tick(1/60,r.wise());r.shows(get,t);
  const frame=[sound,r.count,r.says,r.far,...[...parts].map(([k,o])=>[k,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.visible])];timeline.update(JSON.stringify(frame));
  for (const o of parts.values()) o.updateMatrixWorld();const frameMesh=()=>Object.fromEntries([...parts].filter(([,o])=>o.visible).map(([k,o])=>[k,mesh(draws[k],o)])); if(ticks===0)opening=frameMesh(); if(ticks===65)pouring=frameMesh(); if(r.done)mid=frameMesh();
 }
 assert.ok(r.done&&mid);
 outputs[q]={hashes:Object.fromEntries(Object.entries(draws).map(([k,g])=>[k,hash(g)])),missFrames:createHash("sha256").update(JSON.stringify(missFrames)).digest("hex"),motion:timeline.digest('hex'),ticks,triangles:Object.values(draws).reduce((a,g)=>a+g.index.count/3,0),
   bounds: Object.fromEntries(Object.entries(draws).map(([k,g])=>[k,[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]])), lens:{from:crickets.from,to:crickets.to,fov:crickets.fov}};
 if(process.env.PREVIEW&&(q===''||q.endsWith('bamboo')))for(const [state,contents] of Object.entries({opening,pouring,final:mid})) { assert.ok(contents); writeFileSync(join(process.env.PREVIEW,(q?'bamboo':'stock')+'-'+state+'.json'),JSON.stringify(contents)); }
}
if(process.argv[4]!=='stock'){
 const baseline=JSON.parse(readFileSync(join(process.argv[3],'baseline.json'),'utf8'))[''];
 assert.deepEqual(outputs[''],baseline);assert.deepEqual(outputs['?cricketCages=invalid'],baseline);
 const bamboo=outputs['?cricketCages=bamboo'];
 assert.deepEqual(Object.keys(bamboo.hashes).filter(k=>baseline.hashes[k]!==bamboo.hashes[k]),['cage 0','cage 1','cage 2','cage 3','cage 4']);
 assert.equal(bamboo.motion,baseline.motion);assert.equal(bamboo.missFrames,baseline.missFrames);assert.equal(bamboo.ticks,baseline.ticks);

 
 for(const k of ['cage 0','cage 1','cage 2','cage 3','cage 4']) assert.deepEqual(bamboo.bounds[k],baseline.bounds[k]);
 assert.ok(bamboo.triangles>baseline.triangles&&bamboo.triangles<24000);
}
writeFileSync(join(process.argv[3],process.argv[4]==='stock'?'baseline.json':'receipt.json'),JSON.stringify(outputs,null,2)+'\n');
console.log(Object.fromEntries(Object.entries(outputs).map(([q,x])=>[q,{tris:x.triangles,bounds:x.bounds,ticks:x.ticks}])));
