import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rack45Detail} from './overlay/src/districts/coffin-row/rack45-detail.ts';
const native=JSON.parse(readFileSync('native.json'));
const targets={
 'bed-home-b':JSON.parse(readFileSync('threshold.json')),
 'bed-curtain-half':JSON.parse(readFileSync('trial.json')).result
};
for(const [k,want] of Object.entries(targets)){
 const {vertices:v,index}=native[k][1];
 const f=k=>Float32Array.from(v.flatMap(x=>x[k]));const b=k=>Uint8Array.from(v.map(x=>x[k]));
 const q={place:f('position'),normal:f('normal'),at:f('uv'),own:f('own'),mat:b('mat'),rough:b('rough'),open:b('ao'),metal:b('metal'),edge:b('wear'),index:Uint32Array.from(index)};
 const got=rack45Detail(k,q);
 assert.deepEqual([...got.index],want.index);
 let maxError=0;
 for(const [dst,key] of [['place','position'],['normal','normal'],['at','uv'],['own','own']]){
  const wantArray=want.vertices.flatMap(v=>v[key]);assert.equal(wantArray.length,got[dst].length);
  for(let i=0;i<wantArray.length;i++)maxError=Math.max(maxError,Math.abs(wantArray[i]-got[dst][i]));
 }
 assert.ok(maxError < 2.0e-6);
 assert.strictEqual(rack45Detail(k,{...q,index:q.index.slice(3)}).index.length,q.index.length-3);
 assert.deepEqual([...q.index],index);
 console.log(k,'renderer patch data agrees with preview:',got.index.length/3,'triangles; max float difference',maxError);
}
