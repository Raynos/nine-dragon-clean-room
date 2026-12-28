import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Match catalogue.ts's packed byte layout. Do not rewrite the source bank.
const three=resolve(process.env.CITY2_THREE_DIR || '../capture-runtime/deps/node_modules/three');
const {MeshoptDecoder}=await import(pathToFileURL(join(three,'examples/jsm/libs/meshopt_decoder.module.js')).href);
const root=process.argv[2]??'pin/src/look/catalogue/coffin-row';
const {props}=JSON.parse(readFileSync(root+'.json'));
const bank=readFileSync(root+'.bin');
await MeshoptDecoder.ready;
const map={};
for(const name of ['bed-curtain-half','bed-home-b']){
 const p=props[name];
 map[name]=p.near.map(({corners,triangles,v,i})=>{
  const packed=new Uint8Array(corners*20), index=new Uint32Array(triangles*3);
  const code=x=>bank.subarray(x[0],x[0]+x[1]);
  MeshoptDecoder.decodeVertexBuffer(packed,corners,20,code(v));
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),index.length,4,code(i));
  const view=new DataView(packed.buffer);
  const vertices=Array.from({length:corners},(_,k)=>{
   const a=k*20,q=Array.from(packed.subarray(a,a+20));
   const position=[0,2,4].map((j)=>view.getInt16(a+j,true)*p.reach/32767);
   position[1]+=p.hang?-p.size[1]:p.rise??0;
   const own=view.getUint16(a+18,true);
   return {position,normal:q.slice(8,11).map(x=>(x>127?x-256:x)/127),uv:[12,14].map(j=>view.getUint16(a+j,true)/65535),mat:q[6],rough:q[7],ao:q[11],metal:q[16],wear:q[17],own:[(own>>11)/31,(own>>5&63)/63,(own&31)/31]};
  });
  assert.ok(index.every(x=>x<corners));
  assert.ok(vertices.every(x=>x.position.every(Number.isFinite)));
  return {vertices,index:[...index],triangles};
 });
 for(const [i,{vertices,triangles}] of map[name].entries()){
  const mins=vertices[0].position.map((_,k)=>Math.min(...vertices.map(x=>x.position[k])));
  const maxs=vertices[0].position.map((_,k)=>Math.max(...vertices.map(x=>x.position[k])));
  console.log(name,i,triangles,mins,maxs,[...new Set(vertices.map(v=>v.mat))]);
 }
}
writeFileSync('native.json',JSON.stringify(map)+'\n');
