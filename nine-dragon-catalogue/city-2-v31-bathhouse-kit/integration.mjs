// Test the actual patch's roomOf call on real source imports. Overlay only the two
// patched sources; all other dependencies remain the exact pinned checkout.
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {root} from './hooks.mjs';
const overlay=process.env.BATH_OVERLAY_DIR ? resolve(process.env.BATH_OVERLAY_DIR) : '';
const mod=p=>import(pathToFileURL(join(root,p)));
if(overlay)registerHooks({
 resolve(spec,ctx,next){
  if(spec==='./bath-kit'&&ctx.parentURL===pathToFileURL(join(root,'src/zone/rooms/kinds.ts')).href)
   return {url:pathToFileURL(join(resolve(process.argv[3]),'bath-kit.ts')).href,shortCircuit:true};
  return next(spec,ctx);
 },
 load(url,ctx,next){
  const r=next(url,ctx);
  if(url===pathToFileURL(join(root,'src/zone/rooms/kinds.ts')).href){
   const s=readFileSync(join(overlay,'src/zone/rooms/kinds.ts'),'utf8');
   return {...r,source:s};
  }
  return r;
 }
});
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
globalThis.window={location:{search:process.argv[4]??''}};
const {Shape}=await mod('src/look/parts/shape.ts');
const {thing,solids,lookOf}=await mod('src/zone/rooms/shell.ts');
const {sizeOf}=await mod('src/look/things/all.ts');
const districts=['cloud-gardens','the-well','dyers-hall','goodnight-bridge-west','station-road','four-towers','stair-to-red-door','foundry','sparrow-town','black-streets'];
function hash(g){const h=createHash('sha256');for(const a of [g.index,...Object.values(g.attributes)])h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));return h.digest('hex');}
const result={};
for(const district of districts){
 const {indoors}=await mod('src/districts/'+district+'/indoors.ts');
 for(const c of indoors){
  const key=district+'/'+c.id;
  const pieces=c.pieces.map((p,i)=>{const s=new Shape();thing(c,s,i);return {name:lookOf(p.it).name,size:sizeOf(lookOf(p.it)),hash:hash(s.build()),at:p.at,up:p.up??0,turn:p.turn??0};});
  result[key]={metadata:{...c,pieces:undefined},pieces,solids:solids(c)};
 }
}
writeFileSync(process.argv[5],JSON.stringify(result));
console.log('actual roomOf results',Object.keys(result).length,'flag',process.argv[4],'overlay',!!overlay);
