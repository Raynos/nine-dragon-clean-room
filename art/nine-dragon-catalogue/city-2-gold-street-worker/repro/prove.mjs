import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker as NodeWorker } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { root } from './hooks.mjs';
const messages=[], receipts=[], phase=process.argv[2];
assert.ok(phase==='stock'||phase==='patched');
const aborted=[];
globalThis.Worker = class {
  constructor(url) {
    this.w = new NodeWorker(new URL('./worker.mjs',import.meta.url), {workerData:{url:url.href}});
    this.w.on('message', (data) => {
      receipts.push({number:data.n,error:data.wrong??null,across:data.made?.cut.find(x=>x.name==='village-across')?.triangles??null});
      this.onmessage?.({data});
    });
    this.w.on('error', e => { aborted.push(e.message); this.onerror?.({message:e.message}); });
  }
  postMessage(data, transfers) {messages.push(structuredClone(data)); this.w.postMessage(data,transfers);}
  terminate() { void this.w.terminate(); }
};
const {shapesOf,forgetsShapes} = await import(pathToFileURL(resolve(root,'src/zone/city/shapes.ts')).href);
const hash=x=>createHash('sha256').update(JSON.stringify(x)??"undefined").digest('hex');
const geoHash = (s) => {
 const h=createHash('sha256');
 for(const g of s.tiles??[s.build()]){
   const index=g.index?.array;
   if(index)h.update(Buffer.from(index.buffer,index.byteOffset,index.byteLength));
   for(const [name,a] of Object.entries(g.attributes).sort(([a],[b])=>a.localeCompare(b))){
     h.update(name);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
   }
 }
 return h.digest('hex');
};
const summary = ({look, ...rest})=>{
 const groups={...look.shapes,...Object.fromEntries(Object.entries(look).filter(([k,s])=>k!=='shapes'&&s&&typeof s.build==='function'))};
 return {look:Object.fromEntries(Object.entries(groups).map(([k,s])=>[k,{triangles:s.triangles,panes:hash(s.panes),boards:hash(s.boards),bills:hash(s.bills),shape:geoHash(s)}])), rest:hash(rest), lens:hash(look.lens)};
};
function setQuery(search){globalThis.window={location:{search}};globalThis.location=window.location;}
const id='hanging-village';
const before = ()=>[messages.length,receipts.length];
const off=async(id,search,phone=false)=>{setQuery(search);return shapesOf(id,{phone,breaks:false});};
const a=await off(id,'');
if(phase==='stock'){
 assert.equal(receipts.length,1);
 writeFileSync('stock.json',JSON.stringify({data:summary(a),messages,receipts},null,2)+'\n');
}else{
 const beforeTrial=before();
 const b=await off(id,'?gold-rear-control=courses');
 assert.notEqual(b,a,'the cached baseline must not be the trial');
 assert.deepEqual(before(),beforeTrial.map(x=>x+1),'the trial must send and receive one valid request');
 assert.equal(await off(id,'?gold-rear-control=courses'),b,'hot trial must be cached');
 assert.deepEqual(before(),beforeTrial.map(x=>x+1));
 const c=await off(id,'?gold-rear-control=bad');
 assert.notEqual(c,b);
 const d=await off('mill-roofs','?gold-rear-control=courses');
 assert.deepEqual(messages.map(m=>m.goldRearCourses),[undefined,true,undefined,undefined]);
 assert.deepEqual(aborted,[]);
 assert.equal(receipts.length,4);
 assert.ok(receipts.every(x=>x.error===null));
 assert.deepEqual(receipts.map(x=>x.across),[a.look.shapes['village-across'].triangles,b.look.shapes['village-across'].triangles,c.look.shapes['village-across'].triangles,null]);
 const aw=summary(a),bw=summary(b),cw=summary(c);
 assert.deepEqual(aw,cw);
 function onlyAcross(stock,trial){
   const name='village-across', A=stock.look[name], B=trial.look[name];
   assert.equal(B.triangles-A.triangles,270);
   assert.notEqual(A.shape,B.shape);
   assert.deepEqual({...B,shape:A.shape,triangles:A.triangles},A);
   assert.deepEqual({...trial,look:{...trial.look,[name]:A}},stock);
 }
 onlyAcross(aw,bw);
 // Force the production page fallback, then compare the raw, un-tiled geometry independently.
 forgetsShapes(id);
 delete globalThis.Worker;
 const f0=summary(await off(id,''));
 const f1=summary(await off(id,'?gold-rear-control=courses'));
 onlyAcross(f0,f1);
 assert.equal(f0.look['village-across'].triangles,aw.look['village-across'].triangles);
 assert.equal(f1.look['village-across'].triangles,bw.look['village-across'].triangles);
 assert.equal(f0.look['village-across'].panes,aw.look['village-across'].panes);
 assert.equal(f1.look['village-across'].panes,bw.look['village-across'].panes);
 writeFileSync('patched.json',JSON.stringify({off:aw,on:bw,messages,receipts,fallback:{off:f0,on:f1},otherDistrictShapes:Object.keys(d.look.shapes)},null,2)+'\n');
 console.log('Worker receipt',receipts,'fallback across',f0.look['village-across'].triangles,f1.look['village-across'].triangles);
}
