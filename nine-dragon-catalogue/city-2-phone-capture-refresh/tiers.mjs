import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {Fronts}=await mod('src/zone/city/painters/fronts.ts');
const {Maker}=await mod('src/fronts/make.ts');
const {CityFronts,packFronts}=await mod('src/fronts/plain.ts');
const house=x=>({x,y:26,z:16,hx:6,hy:6.5,hz:6,paint:{as:64,tint:1,pitch:2.9}});
const units=[house(10),house(40)], id='4,0,4', street={x:26,y:19.75,z:26,hx:30,hy:.25,hz:4,paint:{as:18,tint:1}};
const box=units.map((b,no)=>({no,kind:'house',cell:id,x:b.x,y:b.y,z:b.z,tint:0x9a8f7c,boxes:[b]}));
const results={};
for(const phone of [true,false]) for(const flag of ['','phone','flat','far']){
 globalThis.location={search:flag?'?fronts='+flag:''};
 const maker=new Maker(new CityFronts(packFronts([...units,street])),phone);
 const inbox=[], messages=[];
 const port={onmessage:null,onerror:null,terminate(){},postMessage(w){
   const op=['open','stands','digs','flat','far','near','dug'].find(k=>Object.hasOwn(w,k));assert.ok(op);messages.push(op);
   if(op==='open')return;
   if(op==='stands'){maker.stands(w.stands,w.houses);return}
   const a={n:w.n,ms:0};
   if(op==='flat')a.flat=maker.flat(w.flat,w.at,w.rest);
   else if(op==='digs')a.tiles=[];
   else a.made=maker[op](w[op]);
   inbox.push(a);
 }};
 const scene=new THREE.Scene(), mat=new THREE.MeshBasicMaterial();
 const painter=new Fronts({scene,phone,plain:mat},'',{walls:mat,leaves:mat,washing:mat,awnings:mat,goods:mat},mat,{solid:mat,bars:mat},{atlas:{rect:()=>[0,0,1,1],get:()=>[0,0,1,1]},mat},port);
 painter.stands(id,box);painter.near(id,true);
 const path=[];
 for(const z of [90,60,40,30,27,25,40,90]){
   const eye=new THREE.Vector3(40,22,z);
   for(let k=0;k<45;k++){painter.draw(eye);for(const data of inbox.splice(0))port.onmessage({data});}
   path.push({eyeZ:z,...painter.stats});
 }
 assert.ok(path.every(t=>t.flat+t.near>0));assert.equal(path.at(-1).near,0);
 results[(phone?'phone':'desktop')+'/'+(flag||'stock')]={messages,path};
 painter.end();
}
for(const tier of ['phone','desktop']){
 const a=results[tier+'/stock'], flat=results[tier+'/flat'], far=results[tier+'/far'];
 assert.deepEqual(a,results[tier+'/phone']);
 assert.ok(a.messages.includes('near')&&a.messages.includes('far'));
 assert.ok(!flat.messages.includes('far')&&!flat.messages.includes('near'));
 assert.ok(far.messages.includes('far')&&!far.messages.includes('near'));
}
writeFileSync(process.argv[3],JSON.stringify({scope:'CPU fixture of two synthetic houses, current Fronts class with a simulated worker transport and pinned Maker, not a game render or device benchmark',results},null,2)+'\n');
console.log(Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{maxDetail:Math.max(...v.path.map(t=>t.near)),types:[...new Set(v.messages)]}])));
