import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {registerHooks,stripTypeScriptTypes} from 'node:module';
import {root,commit,loaded} from './hooks.mjs';
import {execFileSync} from 'node:child_process';
const overlay=process.argv[4], out=process.argv[3];
if(overlay){
 const file=pathToFileURL(join(root,'src/look/light/harbour.ts')).href;
 const source=stripTypeScriptTypes(readFileSync(join(overlay,'src/look/light/harbour.ts'),'utf8'),{mode:'transform'});
 registerHooks({load(url,ctx,next){return url===file? (loaded.add('src/look/light/harbour.ts'),{format:'module',source,shortCircuit:true}):next(url,ctx)}});
}
const Three=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {float,vec3}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.tsl.js')));
const {oppositeBank}=await import(pathToFileURL(join(root,'src/look/light/harbour.ts')));
const {HOURS,SUNS}=await import(pathToFileURL(join(root,'pages/city/hours.ts')));
globalThis.location={search:''};
const renderer=new Three.WebGPURenderer({canvas:{width:960,height:600,style:{}}});
renderer.hasFeature=()=>false;renderer._bindings={getSharedBindGroup:b=>b};
const hash=t=>createHash('sha256').update(t).digest('hex');
const results=[];
for (const phone of [false,true]) for (const reversed of [false,true]) for (const mode of overlay?['','unknown','quiet','strong']:['']){
 location.search=mode?'?v31OffshoreArt='+mode:'';
 const mesh=oppositeBank(vec3(...SUNS.evening.dir),vec3(...HOURS.evening.under),float(HOURS.evening.far),phone,reversed,float(0));
 const g=mesh.geometry,m=mesh.material;
 const builder=renderer.backend.createNodeBuilder(mesh,renderer);
 builder.camera=new Three.PerspectiveCamera(52,1.6,.1,2400);builder.scene=new Three.Scene();builder.build();
 const norm=s=>{const ids=new Map();return s.replace(/\b(?:VERTEX|FRAGMENT)_nodeConst\d+\b/g,id=>{if(!ids.has(id))ids.set(id,ids.size);return 'nodeConst'+ids.get(id)})};
 const vertex=builder.vertexShader,fragment=builder.fragmentShader;
 const attrs=Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,hash(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength))]));
 const A=g.attributes;
 const records=[];
 for(let i=0;i<g.instanceCount;i++)records.push([A.iHarbour,A.iPlot,A.iTurn].map(a=>Array.from(a.array.slice(i*4,i*4+4))).flat());
 const classes={promenade:0,terminal:0,ferry:0,quayside:0,outer:0,tank:0,eligible:0};
 for(const rec of records){
  const [_,cy,__,seed,d,h,w,pier,c,s,vel,part]=rec,base=cy-h/2;
  if(pier< -1.5)classes.promenade++;
  else if(part< -1.5)classes.terminal++;
  else if(part>.5)classes.ferry++;
  else if(pier>=0)classes.quayside++;
  else if(base>=.5&&part>=-.5)classes.tank++;
  else {classes.outer++;if(h>20)classes.eligible++;}
 }
 results.push({phone,reversed,mode,instanceCount:g.instanceCount,indexCount:g.index.count,geometryAttrs:attrs,indexHash:hash(Buffer.from(g.index.array.buffer)),classes,material:{fog:m.fog,depthWrite:m.depthWrite,side:m.side,renderOrder:mesh.renderOrder,frustumCulled:mesh.frustumCulled},vertexHash:hash(norm(vertex)),fragmentHash:hash(norm(fragment)),vertexBytes:vertex.length,fragmentBytes:fragment.length,textureSamples:(fragment.match(/\btextureSample\w*\s*\(/g)||[]).length,derivativeCalls:(fragment.match(/\b(?:dpdx|dpdy|fwidth)\s*\(/g)||[]).length});
 if(!overlay&&!reversed)writeFileSync(join(out,phone?'phone-attrs.bin':'desktop-attrs.bin'),Buffer.from(new Float32Array(records.flat()).buffer));
}
const sourceHashes=Object.fromEntries([...loaded].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
const receipt={source:commit,engine:'Three '+Three.REVISION,scope:'Offline WGSL codegen, not GPU compile. Exact source runtime instance attributes.',sourceHashes,results};
writeFileSync(join(out,overlay?'candidate-shader.json':'baseline-shader.json'),JSON.stringify(receipt,null,2));
console.log(results.map(x=>({phone:x.phone,reversed:x.reversed,mode:x.mode,instances:x.instanceCount,fragmentBytes:x.fragmentBytes,classes:x.classes})));
