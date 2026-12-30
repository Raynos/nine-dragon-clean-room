import { root } from './hooks.mjs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { writeFileSync,readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
globalThis.window={location:{search:''}};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const { still, moving }=await mod('src/districts/first-station-wheels/nave.ts');
const { Set4 }=await mod('src/look/hall/build.ts');
const { WALK,PLACE,PUMPS,GANTRY,NAVE }=await mod('src/districts/first-station-wheels/where.ts');
const { RUNS }=await mod('src/districts/first-station-wheels/runs.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const out=process.argv[3], s=new Set4();still(s); const inv=PLACE.clone().invert(), m=moving();
const hash = x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const names=['wheel-1','wheel-2','wheel-3','back-door', ...Array.from({length:PUMPS.n},(_,i)=>'pump-'+(i+1))], stats=g=>{
 const pos=g.attributes.position.array,idx=g.index.array;g.computeBoundingBox();assert.ok(pos.every(Number.isFinite)&&idx.every(i=>i<g.attributes.position.count));
 return {triangles:idx.length/3, bounds:[g.boundingBox.min.toArray(),g.boundingBox.max.toArray()], meshHash: hash([Array.from(idx),...Object.values(g.attributes).map(a=>Array.from(a.array))])};
};
const statics=s.shape.build(), geos=m.movers.map(q=>q.shape.build()), receipts={static:stats(statics), movers:Object.fromEntries(geos.map((g,i)=>[names[i],stats(g)])), solidsHash:hash(s.solids), lightHash:hash(s.light), lampHash:hash(s.shape.lamps), solidCount:s.solids.length, lightCount:s.light.length, lamps:s.shape.lamps, motion:[], arms:[]};
const frames=[];
for(const k of [0,1,2]) {
 RUNS.turns=k===0?null:WALK.gaps.map((_,i)=>({turn:k*.32+i*.17}));RUNS.pumps=k*.49;RUNS.back=k*.45;RUNS.hands=k*.5;RUNS.water=k*.45;
 for(let step=0;step<60;step++)m.draw(1/60);
 frames.push(m.movers.map(q=>{const a=new THREE.Matrix4();q.at(k,a);return inv.clone().multiply(a).toArray()}));
 receipts.motion.push(frames.at(-1));
 receipts.arms.push(m.group.children.filter(o=>o.name==='the arms of a wheel').map(o=>[...o.position.toArray(),...o.quaternion.toArray()]));
}
const pack=(g,matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],material=null)=>({pos:Array.from(g.attributes.position.array),norm:Array.from({length:g.attributes.normal.count*3},(_,i)=>{const j=Math.floor(i/3);return [g.attributes.normal.getX(j),g.attributes.normal.getY(j),g.attributes.normal.getZ(j)][i%3]}),idx:g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i),tint:g.attributes.aTint?Array.from(g.attributes.aTint.array):null,surf:g.attributes.aSurf?Array.from(g.attributes.aSurf.array):null,matrix,material});
const scene={static:pack(statics),...Object.fromEntries(geos.map((g,i)=>[names[i],pack(g,frames[2][i])]))};
for(const [i,o] of m.group.children.entries()){
 if(o.name==='the arms of a wheel'||o.name==='the black water'){
  o.updateMatrix();scene[o.name+'-'+i]=pack(o.geometry,o.matrix.toArray(),o.name==='the black water'?'water':'arm');
 }
 if(o.name==='a handwheel') {
  o.updateMatrix();for(const [j,h] of o.children.entries()){h.updateMatrix();scene['handwheel-'+i+'-'+j]=pack(h.geometry,o.matrix.clone().multiply(h.matrix).toArray(),'arm')}
 }
}
writeFileSync(out+'.scene.json',JSON.stringify({scene,lamps:s.shape.lamps,scans:SCANS,WALK,PUMPS,GANTRY,NAVE}));
writeFileSync(out+'.receipt.json',JSON.stringify(receipts,null,2));
console.log({static:receipts.static.triangles,movers:Object.fromEntries(Object.entries(receipts.movers).map(([n,g])=>[n,{tris:g.triangles,bounds:g.bounds}])),solids:receipts.solidCount});
