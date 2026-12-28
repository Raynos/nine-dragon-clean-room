import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { bake } from './geometry.mjs';
import { stairSlab } from './stair-slab.mjs';
import { cliffInfill } from './cliff-infill.mjs';

const out=resolve(process.argv[2] ?? './generated');
mkdirSync(out,{recursive:true});
const align=n=>(n+3)&~3;
const pairs=[];
for(const [id,make,target,budget] of [
 ['stair-slab',stairSlab,'ND2-SKYLINE-03',[10000,3500]],
 ['cliff-infill',cliffInfill,'ND2-SKYLINE-05',[6000,2600]],
]){
 const rows=[];
 for(const [b,lod] of ['mid','far'].entries()){
  const g=bake(make(lod)), tri=g.index.length/3, count=g.position.length/3;
  assert(tri<=budget[b] && g.lo[1]===0);
  for(let q=0;q<g.index.length;q+=3){
   const [a,b,c]=g.index.subarray(q,q+3);
   assert(a<count && b<count && c<count);
   const sub=(k)=>Array.from(g.position.subarray(3*k,3*k+3), (v,j)=>v-g.position[3*a+j]);
   const u=sub(b),v=sub(c);
   const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   assert(cross.reduce((s,x,j)=>s+x*g.normal[a*3+j],0)>1e-8,'winding or degenerate');
  }
  const buffers=[],bufferViews=[];
  let offset=0;
  const add=(a,target)=>{
   const raw=Buffer.from(a.buffer,a.byteOffset,a.byteLength), bytes=Buffer.alloc(align(raw.length));
   raw.copy(bytes); buffers.push(bytes);
   bufferViews.push({buffer:0,byteOffset:offset,byteLength:raw.length,target}); offset+=bytes.length;
   return bufferViews.length-1;
  };
  const accessors=[
   {bufferView:add(g.position,34962),componentType:5126,type:'VEC3',count,min:g.lo,max:g.hi},
   {bufferView:add(g.normal,34962),componentType:5126,type:'VEC3',count},
   // 4-byte stride for packed vertex colors (RGB + opaque alpha).
   {bufferView:add(Uint8Array.from({length:4*count},(_,i)=>i%4===3?255:g.color[Math.floor(i/4)*3+i%4]),34962),componentType:5121,type:'VEC4',count,normalized:true},
   {bufferView:add(g.index,34963),componentType:5123,type:'SCALAR',count:g.index.length},
  ];
  const name=id+'-'+lod;
  const gltf={asset:{version:'2.0',generator:'Nine Dragon City 2 Skyline Pilot'},
   extras:{target,lod,unit:'metre',front:'+Z',collision:false},
   scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
   meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],
   materials:[{name:'Dry masonry and painted metal',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.88}}],
   accessors,bufferViews,buffers:[{byteLength:offset}]};
  const jsonRaw=Buffer.from(JSON.stringify(gltf)), json=Buffer.alloc(align(jsonRaw.length),0x20);jsonRaw.copy(json);
  const bin=Buffer.concat(buffers),head=Buffer.alloc(20),chunk=Buffer.alloc(8);
  head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(20+json.length+8+bin.length,8);
  head.writeUInt32LE(json.length,12);head.write('JSON',16);
  chunk.writeUInt32LE(bin.length,0);chunk.write('BIN\0',4);
  const bytes=Buffer.concat([head,json,chunk,bin]);
  writeFileSync(join(out,name+'.glb'),bytes);
  const view=Buffer.from(bytes.subarray(20,20+json.length)).toString();
  assert.equal(JSON.parse(view).extras.lod,lod);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  rows.push({file:name+'.glb',lod,triangles:tri,draws:1,bytes:bytes.length,bounds:[g.lo,g.hi],sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 assert.deepEqual(rows[0].bounds,rows[1].bounds);
 assert(rows[1].triangles<rows[0].triangles*.5);
 pairs.push({id,target,assets:rows});
}
writeFileSync(join(out,'manifest.json'),JSON.stringify(pairs,null,2)+'\n');
console.log(pairs.map(({id,assets})=>[id,...assets.map(a=>`${a.lod} ${a.triangles} tris ${a.bytes} bytes`)].join(' | ')).join('\n'));
