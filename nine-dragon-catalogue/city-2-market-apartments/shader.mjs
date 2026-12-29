// Run after applying the candidate patch, then reverse it in the pinned checkout.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const {float}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
const baselineOnly=process.argv[4]==='unpatched';
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};
const {cityWalls}=await import(pathToFileURL(join(root,'pages/city/look.ts')));
const contains=(node,text)=>{let found=false;node.traverse(n=>{if(n.value===text)found=true;});return found;};
for(const search of ['', '?marketHousing=invalid', '?marketHousing=reveals']){
 window.location.search=search;
 const m=cityWalls([0x777777,0x413112],float(1));
 assert.ok(m.colorNode && m.emissiveNode);
 assert.equal(contains(m.colorNode,152.2),!baselineOnly&&search.endsWith('=reveals'));
 assert.equal(contains(m.emissiveNode,152.2),false);
 console.log(search||'(default)','colour branch',contains(m.colorNode,152.2),'emissive branch',false);
}
const Three=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const renderer=new Three.WebGPURenderer({canvas:{width:1440,height:900,style:{}}});
renderer.hasFeature=()=>false; // Baseline no optional features; offline codegen, not a device.
renderer._bindings={getSharedBindGroup:b=>b}; // Codegen only; no GPU bindings allocated.
const geo=new Three.BoxGeometry(2,2,2);
geo.setAttribute('tone',new Three.Uint8BufferAttribute(new Uint8Array(geo.attributes.position.count*4),4,true));
const results=[];
for(const search of baselineOnly?['']:['', '?marketHousing=invalid', '?marketHousing=reveals']){
 window.location.search=search;
 const mesh=new Three.Mesh(geo,cityWalls([0x777777,0x413112],float(1)));
 const builder=renderer.backend.createNodeBuilder(mesh,renderer);
 builder.camera=new Three.PerspectiveCamera(58,1.6,.1,2400);
 builder.scene=new Three.Scene();
 builder.build();
 const vertex=builder.vertexShader, fragment=builder.fragmentShader;
 if(process.env.DUMP)for(const [name,code] of Object.entries({vertex,fragment})) writeFileSync(process.env.DUMP+results.length+"-"+name+".wgsl",code);
 const hash=t=>createHash('sha256').update(t).digest('hex');
 const ids=new Map(); const normalized=vertex.replace(/\bVERTEX_nodeConst\d+\b/g,id=>{if(!ids.has(id))ids.set(id,ids.size);return "VERTEX_nodeConst"+ids.get(id);});
 results.push({search,vertexHash:hash(normalized),fragmentHash:hash(fragment),fragmentBytes:Buffer.byteLength(fragment),textureSamples:(fragment.match(/\btextureSample\w*\s*\(/g)||[]).length,derivativeCalls:(fragment.match(/\b(?:dpdx|dpdy|fwidth)\s*\(/g)||[]).length});
}

const [stock,bad,on]=results;
if(!baselineOnly){
assert.deepEqual({...bad,search:''},stock);
assert.equal(on.vertexHash,stock.vertexHash);
assert.equal(on.textureSamples,stock.textureSamples);
assert.notEqual(on.fragmentHash,stock.fragmentHash);
assert.ok(on.derivativeCalls>stock.derivativeCalls);
}
writeFileSync(process.argv[3],JSON.stringify({engine:'Three '+Three.REVISION,scope:'offline WGSL codegen; no GPU compilation or validation',results},null,2)+'\n');
console.log(results);
