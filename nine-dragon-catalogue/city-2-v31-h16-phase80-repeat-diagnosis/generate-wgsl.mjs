// Offline TSL -> WGSL compiler only. No device/context creation, init, render or Chrome.
import { registerHooks } from 'node:module';
import { existsSync,readFileSync,writeFileSync } from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const useUniform=process.argv.includes('--uniform-tag');
const reliefOnly=process.argv.includes('--relief-only');
const root=resolve(process.argv[2]),config=resolve(process.argv[3]),out=resolve(process.argv[4]),three=resolve(process.argv[5]);
const cfg=await import(pathToFileURL(config));
const plugin=cfg.default.plugins.find(x=>x.name==='phase-material-exact-pinned-source');
globalThis.self=globalThis;
const canvas=()=>({width:1,height:1,style:{},getContext:()=>({fillRect(){},fillText(){},clearRect(){}}),addEventListener(){},removeEventListener(){},setAttribute(){}});
globalThis.document={createElement:canvas,createElementNS:canvas,fonts:{load:async()=>[]}};
registerHooks({resolve(s,c,next){
 if(s==='three/webgpu')return next(pathToFileURL(three+'/build/three.webgpu.js').href,c);
 if(s==='three/tsl')return next(pathToFileURL(three+'/build/three.tsl.js').href,c);
 if(s==='three')return next(pathToFileURL(three+'/build/three.module.js').href,c);
 if(s.startsWith('.')&&c.parentURL?.startsWith(pathToFileURL(root).href)){
  const u=new URL(s,c.parentURL),f=fileURLToPath(u);
  if(f.endsWith('.css'))return {url:u.href,shortCircuit:true};
  if(existsSync(f+'.ts'))return {url:pathToFileURL(f+'.ts').href,shortCircuit:true};
 }
 return next(s,c);
},load(u,c,next){
 if(u.endsWith('.css'))return {format:'module',source:'export default ""',shortCircuit:true};
 if(u.startsWith(pathToFileURL(root).href)&&u.endsWith('.ts')){
  let s=readFileSync(fileURLToPath(u),'utf8');
  s=plugin.transform(s,fileURLToPath(u))??s;
  if(useUniform&&u.endsWith('/pages/city/look.ts')) {
   const from='c = select(tagged, mix(worn(front0.solidWall as V), (front0.solidWall as V).mul(.84), (front0.far as F).mul(.75)), c) as unknown as V;';
   const to=from.replace(')), c) as', ')), c).uniformFlow() as');
   if(s.split(from).length!==2||from===to)throw Error('uniform transform not applied');s=s.replace(from,to);
  }
  return {format:'module-typescript',source:s,shortCircuit:true};
 }
 return next(u,c)
}});
const THREE=await import('three/webgpu');
const {float}=await import('three/tsl');
const {cityWalls}=await import(pathToFileURL(root+'/pages/city/look.ts'));
const {reliefMaterial}=reliefOnly?await import('./relief-material.mjs'):{};
const {bakeNoise}=reliefOnly?await import(pathToFileURL(root+'/src/look/noise.ts')):{};
const renderer=new THREE.WebGPURenderer({canvas:canvas(),antialias:false});
renderer.lighting.enabled=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.hasFeature=()=>false;renderer._bindings={getSharedBindGroup:g=>g};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(52,1.6,.2,2400);
const g=new THREE.BufferGeometry();
g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
g.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from([0,0,127,0,0,127,0,0,127]),3,true));
g.setAttribute('tone',new THREE.BufferAttribute(Uint8Array.from([80,0,0,5,80,0,1,5,208,0,0,5]),4,true));
g.setAttribute('facadePhase',new THREE.Float32BufferAttribute([0,.5,1],1));
g.setAttribute('facadeReliefKind',new THREE.Float32BufferAttribute([80,80,80],1));
g.setAttribute('facadeSourcePlane',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
g.setAttribute('facadeParentNormal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
g.setIndex([0,1,2]);
for(const [name,phase,relief] of (reliefOnly?[['relief-basic',false,false],['relief-procedural',false,false]]:useUniform?[['phase80-uniform-tag',true,true]]:[['stock',false,false],['phase80',true,true]])){
 const palette=[0xffffff,0x9f9b92,0x9d947d,0x886747];
 const m=reliefOnly?(name==='relief-basic'?new THREE.MeshBasicNodeMaterial({color:0x777777}):reliefMaterial(palette,bakeNoise)):cityWalls(palette,float(.55),undefined,phase,relief);
 const o=new THREE.Mesh(g,m),b=new THREE.WGSLNodeBuilder(o,renderer);
 b.scene=scene;b.camera=camera;b.material=m;b.context.material=m;
 b.build();
 writeFileSync(out+'/'+name+'.wgsl',b.fragmentShader);
 writeFileSync(out+'/'+name+'-vertex.wgsl',b.vertexShader);
 console.log(name,b.fragmentShader.length,b.vertexShader.length);
}
