import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,relative,join} from 'node:path';
const arm=process.argv[2];
assert.ok(['stock','off','on'].includes(arm));
if(arm==='on') globalThis.location={search:'?coffin-bunk-control=rack45'};
const pin=resolve('pin'), overlay=resolve('overlay'), three=resolve(process.env.CITY2_THREE_DIR||'../capture-runtime/deps/node_modules/three');
function src(path){
 const other=join(overlay,relative(pin,path));
 return arm!=='stock'&&existsSync(other)?other:path;
}
registerHooks({
 resolve(id,ctx,next) {
  if(id==='three/webgpu')return next(pathToFileURL(join(three,'build/three.webgpu.js')).href,ctx);
  if(id.startsWith('three/examples/'))return next(pathToFileURL(join(three,id.slice(6))).href,ctx);
  if(id.startsWith('.')&&ctx.parentURL?.startsWith(pathToFileURL(pin).href)){
    const u=new URL(id,ctx.parentURL);
    if(u.pathname.endsWith('.json'))return {url:u.href,shortCircuit:true};
    if(existsSync(src(fileURLToPath(u)+'.ts')))return {url:u.href+'.ts',shortCircuit:true};
  }
  return next(id,ctx);
 },
 load(url,ctx,next){
  if(!url.startsWith(pathToFileURL(pin).href))return next(url,ctx);
  const p=fileURLToPath(url);
  if(p.endsWith('.json'))return {format:'module',source:'export default '+readFileSync(p,'utf8'),shortCircuit:true};
  if(!p.endsWith('.ts'))return next(url,ctx);
  let s=readFileSync(src(p),'utf8');
  // Real authored rack/bunk and mesh code. Only replace renderer material, fetch and unrelated market.
  if(p.endsWith('/catalogue/catalogue.ts')){
   const end=s.indexOf('/** where the things of each place');
   assert.ok(end>0);
   s=s.slice(0,end).split('\n').filter(l=>!l.startsWith('import ')||l.includes('three')||l.startsWith('import type')).join('\n')
    .replace('= list.props as unknown as','= {} as unknown as');
  }
  if(p.endsWith('/catalogue/coffin-row.ts')){
   const v=s.match(/export const BULB = .*$/m)?.[0];assert.ok(v);
   s='export const openCoffinRow = () => globalThis.__coffin;\n'+v;
  }
  if(p.endsWith('/coffin-row/stalls.ts'))s='export const wares=()=>({market:globalThis.__coffin,shop:globalThis.__coffin});';
  return {format:'module-typescript',source:s,shortCircuit:true};
 }
});
const T=await import('three/webgpu');
const {MeshoptDecoder}=await import('three/examples/jsm/libs/meshopt_decoder.module.js');await MeshoptDecoder.ready;
const {Props}=await import(pathToFileURL(join(pin,'src/look/catalogue/catalogue.ts')).href);
const bank=join(pin,'src/look/catalogue/coffin-row');
const data=JSON.parse(readFileSync(bank+'.json')).props;
const rows=[];
const hash=(x)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const inspect=(g,a,b,c,d)=>[g.p.slice(3*a,3*b),g.n.slice(3*a,3*b),g.t.slice(2*a,2*b),g.c.slice(4*a,4*b),g.w.slice(4*a,4*b),g.index.slice(c,d).map(i=>i-a)];
class Traced extends Props {
 material(){return new T.MeshStandardMaterial();}
 put(g,id,op={}){
   const a=g.points,i=g.triangles*3;
   const m=g.m.elements.map(n=>Math.round(n*1e6)/1e6);
   const count=super.put(g,id,op);
   const end=Math.max(...g.index.slice(i,i+count*3))+1;
   const full=hash(inspect(g,a,end,i,i+count*3));
   if(op.near===undefined && data[id].near.length>1)assert.ok(g.points>end);
   const farForm=data[id].near.length>1 && op.near===undefined?0:(op.near??2);
   // Compare normalized vertex data at the actual stored far block, not just the metadata.
   const stone=data[id].near[Math.min(farForm,data[id].near.length-1)];
   const light=farForm===0?hash(inspect(g,g.points-stone.corners,g.points,0,0).slice(0,5)):full;
   rows.push({id,m,counts:[count,stone.triangles],full,light,trial:!!op.detail});
   return count;
 }
}
globalThis.__coffin=new Traced(data,Uint8Array.from(readFileSync(bank+'.bin')),new T.Texture());
const {things}=await import(pathToFileURL(join(pin,'src/districts/coffin-row/things.ts')).href);
const meshes=(await things()).filter(m=>m.name.startsWith('coffin row '));
const batch=meshes.map(m=>{
 const g=m.geometry, forms=g.userData.forms;
 const index=g.index.array;
 // Compare expanded light triangles in exact order (indices are rebased after additional close vertices).
 const hashes=[createHash('sha256')];
 const names=Object.keys(g.attributes).sort();
 if(forms) for(const i of index.subarray(forms.full)) for(const k of names){
  const at=g.attributes[k],start=at.itemSize*i;
  const raw=at.array.subarray(start,start+at.itemSize);
  hashes[0].update(Buffer.from(raw.buffer,raw.byteOffset,raw.byteLength));
 }
 return {name:m.name, full:g.drawRange.count===Infinity?index.length/3:g.drawRange.count/3, light:(forms?.light??0)/3, lightHash:hashes[0].digest('hex')};
});
writeFileSync('batch-'+arm+'.json',JSON.stringify({rows,batch},null,2)+'\n');
console.log(arm,rows.length,'stock authored rack draws',batch.length,'rack batches',rows.filter(r=>r.trial).map(r=>[r.id,r.m.slice(12,15),...r.counts]));
process.exit(0);
