import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {root,commit,loaded} from './hooks.mjs';
import {execFileSync} from 'node:child_process';
const candidate=process.argv[4];
if(candidate){
 const files=new Map(['look.ts','facade.ts'].map(f=>[pathToFileURL(join(root,'pages/city',f)).href,stripTypeScriptTypes(readFileSync(join(candidate,'pages/city',f),'utf8'),{mode:'transform'})]));
 registerHooks({load(url,ctx,next){return files.has(url)?{format:'module',source:files.get(url),shortCircuit:true}:next(url,ctx)}});
}
const {float}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};globalThis.location=window.location;
const {cityWalls}=await import(pathToFileURL(join(root,'pages/city/look.ts')));
const Three=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const renderer=new Three.WebGPURenderer({canvas:{width:1440,height:900,style:{}}});
renderer.hasFeature=()=>false;
renderer._bindings={getSharedBindGroup:b=>b};
const geo=new Three.BoxGeometry(2,2,2);
geo.setAttribute('tone',new Three.Uint8BufferAttribute(new Uint8Array(geo.attributes.position.count*4),4,true));
const results=[];
for(const search of candidate?['','strict','substrate']:['']){
 window.location.search=search;
 const mesh=new Three.Mesh(geo,cityWalls(Array.from({length:256},(_,i)=>0x777777+i),float(1),undefined,search || false));
 const builder=renderer.backend.createNodeBuilder(mesh,renderer);
 builder.camera=new Three.PerspectiveCamera(58,1.6,.1,2400);builder.scene=new Three.Scene();builder.build();
 const vertex=builder.vertexShader,fragment=builder.fragmentShader;
 const hash=t=>createHash('sha256').update(t).digest('hex');
 const ids=new Map(); const normalized=vertex.replace(/\bVERTEX_nodeConst\d+\b/g,id=>{if(!ids.has(id))ids.set(id,ids.size);return "VERTEX_nodeConst"+ids.get(id);});
 results.push({search,vertexHash:hash(normalized),fragmentHash:hash(fragment),fragmentBytes:Buffer.byteLength(fragment),vertexBytes:Buffer.byteLength(vertex),textureSamples:(fragment.match(/\btextureSample\w*\s*\(/g)||[]).length,derivativeCalls:(fragment.match(/\b(?:dpdx|dpdy|fwidth)\s*\(/g)||[]).length});
}
if(candidate){
 const [stock,...arms]=results;
 for(const arm of arms){/* Marker decoding may add vertex work via varying reuse. */ assert.equal(arm.textureSamples,stock.textureSamples);assert.notEqual(arm.fragmentHash,stock.fragmentHash);}
 assert.equal(arms.length,2);
}
const sourceHashes=Object.fromEntries([...new Set([...loaded,'pages/city/look.ts','pages/city/facade.ts'])].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[3],JSON.stringify({pin:commit,sourceHashes,engine:'Three '+Three.REVISION,scope:'offline WGSL codegen, no GPU shader compilation or validation',results},null,2)+'\n');console.log(results);
