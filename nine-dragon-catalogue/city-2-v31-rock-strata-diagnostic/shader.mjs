import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {root,commit,loaded} from './hooks.mjs';
import {execFileSync} from 'node:child_process';
const candidate=process.argv[4];
if(candidate){
 const url=pathToFileURL(join(root,'pages/city/look.ts')).href;
 const source=stripTypeScriptTypes(readFileSync(join(candidate,'pages/city/look.ts'),'utf8'),{mode:'transform'});
 registerHooks({load(u,ctx,next){return u===url?{format:'module',source,shortCircuit:true}:next(u,ctx)}});
}
const {float,lights}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:''}};globalThis.location=window.location;
const {cityWalls,farRockRelief}=await import(pathToFileURL(join(root,'pages/city/look.ts')));
const {Day}=await import(pathToFileURL(join(root,'pages/city/day.ts')));
const Three=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const renderer=new Three.WebGPURenderer({canvas:{width:1440,height:900,style:{}}});
renderer.hasFeature=()=>false;
renderer._bindings={getSharedBindGroup:b=>b};
const geo=new Three.BoxGeometry(2,2,2);
geo.setAttribute('tone',new Three.Uint8BufferAttribute(new Uint8Array(geo.attributes.position.count*4).fill(4),4,true));
const nogeo=new Three.BoxGeometry(2,2,2);
const results=[];
const modes=candidate?['','?v31RockRelief=invalid','?v31RockRelief=moderate','?v31RockRelief=strong']:[''];
if(candidate){assert.deepEqual(modes.map(farRockRelief),[0,0,.5,1]);}
for(const phone of [false,true])for(const search of modes){
  location.search=search;
  const day=new Day();
  const city=cityWalls(Array.from({length:256},(_,i)=>0x777777+i),day.shines);
  const camera=new Three.PerspectiveCamera(52,1.6,.1,2400),scene=new Three.Scene();
  day.look(city)(renderer,scene,camera,{name:phone?'phone':'desktop',shadowMap:phone?512:1024});
  for(const k of ['native','other']){
   const material=k==='native'?city:new Three.MeshStandardNodeMaterial({color:0x8899aa,emissive:0x302010});
   const mesh=new Three.Mesh(k==='native'?geo:nogeo,material);
   const builder=renderer.backend.createNodeBuilder(mesh,renderer);
   builder.camera=camera;builder.scene=scene;
   builder.fogNode=scene.fogNode;
   builder.lightsNode=lights(scene.children.filter(o=>o.isLight));
   // This validates native Day's installed fog graph with stock wall shader,
   // without executing the graphics device or rendering post-process passes.
   builder.build();
   const vertex=builder.vertexShader,fragment=builder.fragmentShader;
   if(k==='other' && candidate){assert.equal((fragment.match(/EmissiveColor/g)||[]).length>0,true);assert.ok(!vertex.includes('tone')); }
   const hash=t=>createHash('sha256').update(t).digest('hex');
   const normalize=t=>{const ids=new Map();return t.replace(/\b(?:VERTEX_|FRAGMENT_)?nodeConst\d+\b/g,id=>{if(!ids.has(id))ids.set(id,ids.size);return 'nodeConst'+ids.get(id);});};
   results.push({phone,search,k,rawVertexHash:hash(vertex),rawFragmentHash:hash(fragment),vertexHash:hash(normalize(vertex)),fragmentHash:hash(normalize(fragment)),fragmentBytes:Buffer.byteLength(fragment),vertexBytes:Buffer.byteLength(vertex),textureSamples:(fragment.match(/\btextureSample\w*\s*\(/g)||[]).length,derivativeCalls:(fragment.match(/\b(?:dpdx|dpdy|fwidth)\s*\(/g)||[]).length,expCalls:(fragment.match(/\bexp\s*\(/g)||[]).length});
   if(process.env.SHADER_DEBUG){writeFileSync(join(process.env.SHADER_DEBUG,`${phone}-${modes.indexOf(search)}-${k}.wgsl`),fragment);}
  }
}
if(candidate)for(const phone of [false,true]){
 const group=results.filter(r=>r.phone===phone);const n=group.filter(r=>r.k==='native'),o=group.filter(r=>r.k==='other');
 assert.equal(n[0].fragmentHash,n[1].fragmentHash);assert.equal(n[0].vertexHash,n[1].vertexHash);
 for(const r of n.slice(2)){assert.equal(r.textureSamples,n[0].textureSamples);assert.ok(r.derivativeCalls>=n[0].derivativeCalls&&r.derivativeCalls<=n[0].derivativeCalls+2);assert.notEqual(r.fragmentHash,n[0].fragmentHash);}
 assert.equal(new Set(o.map(r=>r.fragmentHash)).size,1);assert.equal(new Set(o.map(r=>r.vertexHash)).size,1);
}
const sourceHashes=Object.fromEntries([...new Set([...loaded,'pages/city/look.ts','pages/city/day.ts','src/page/draw.ts','src/zone/city/open.ts'])].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[3],JSON.stringify({pin:commit,sourceHashes,engine:'Three '+Three.REVISION,scope:'offline WGSL codegen via Day.look, scene fog and native wall material; no GPU shader compilation or validation',results},null,2)+'\n');console.log(results);
