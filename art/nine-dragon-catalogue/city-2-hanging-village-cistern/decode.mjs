import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
const root=resolve(process.argv[2] ?? '.'), out=resolve(process.argv[3] ?? './out');
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
const commit=git('rev-parse','HEAD').trim();

const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

const overlay=join(dirname(fileURLToPath(import.meta.url)),'overlay');
const patchFile=p=>join(overlay,relative(root,p));
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix)||existsSync(patchFile(p+suffix)))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build) return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 if(isAsset(new URL(url).pathname))return {format:"module",source:"export default "+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith(".json")){const path=relative(root,fileURLToPath(url));const s=git("show",commit+":"+path);return {format:"module",source:"export default "+JSON.stringify(JSON.parse(s)),shortCircuit:true}}
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const cat=join(root,'src/look/catalogue');
const { Props }=await import(pathToFileURL(join(cat,'catalogue.ts')).href);
const T=await import(pathToFileURL(join(three,'build/three.webgpu.js')).href);
const {MeshoptDecoder}=await import(pathToFileURL(join(three,'examples/jsm/libs/meshopt_decoder.module.js')).href);
const data=git('show',commit+':src/look/catalogue/hanging-village.json');
const bytes=execFileSync('git',['-C',root,'show',commit+':src/look/catalogue/hanging-village.bin']);
await MeshoptDecoder.ready;
const props=new Props(JSON.parse(data).props,new Uint8Array(bytes),new T.Texture());
const pack={commit,assets:{}};
for (const name of ['cistern','turbine']) {
  const set=[];
  for(const form of [0,1]) {
    const m=props.geometry(name,form);
    const pos=Array.from(m.attributes.position.array), index=Array.from(m.index.array), normal=Array.from(m.attributes.normal.array), uv=Array.from(m.attributes.uv.array);
    assert.ok(pos.every(Number.isFinite));assert.ok(index.every(i=>i>=0&&i<m.attributes.position.count));assert.ok(normal.every(Number.isFinite));assert.ok(uv.every(Number.isFinite));
    m.computeBoundingBox();
    set.push({form,triangles:index.length/3,bounds:[m.boundingBox.min.toArray(),m.boundingBox.max.toArray()],pos,index,normal,uv,paint:Array.from(m.attributes.paint.array)});
  }
  pack.assets[name]=set;
}
assert.deepEqual(pack.assets.cistern.map(x=>x.triangles),[216,2516]);
assert.deepEqual(pack.assets.turbine.map(x=>x.triangles),[203,1740]);
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'native-meshes.json'),JSON.stringify(pack)+'\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(pack.assets).map(([k,v])=>[k,v.map(x=>[x.form,x.triangles,x.bounds])])),null,2));
