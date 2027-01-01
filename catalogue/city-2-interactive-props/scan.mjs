import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const pin='049726043ac62e634b1e81867733ae8253763554';
const files=execFileSync('git',['-C',root,'ls-tree','-r','--name-only',pin,'src/districts'],{encoding:'utf8'}).trim().split('\n').filter(p=>/^src\/districts\/[^/]+\/indoors\.ts$/.test(p));
const {Object3D}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {dice}=await mod('src/look/stand/street.ts');
const {placeIn}=await mod('src/zone/rooms/card.ts');
const {CARDS}=await mod('src/zone/city/district.ts');
const live=new Set(CARDS.map(c=>c.id));
globalThis.document??={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})}),fonts:{load:async()=>[]}};
const definitions=new Map();
function motion(config){
 const parts=new Map(Object.keys(config.parts).map(k=>[k,new Object3D()]));
 const get=k=>{assert.ok(parts.has(k),'undeclared part '+k); return parts.get(k);};
 const seen=new Map(), round=config.begins(dice(98119));
 function sample(t){
  round.shows(get,t);
  for(const [k,o] of parts){
   const data=[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),Number(o.visible)];
   assert.ok(data.every(Number.isFinite),k);
   const states=seen.get(k)??new Set(); if(states.size<2)states.add(data.join()); seen.set(k,states);
  }
 }
 sample(0);
 let ticks=0;
 for(;ticks<3600&&!round.done;ticks++) { round.tick(1/60,round.wise()); sample((ticks+1)/60); }
 return {sampledSeconds:ticks/60,completed:round.done,movingOrToggled:[...seen].filter(([,v])=>v.size>1).map(([k])=>k)};
}

for(const p of ['things-to-do','more-to-do','games']){
 const file='src/zone/rooms/'+p+'.ts', m=await mod(file), code=readFileSync(join(root,file),'utf8');
 for(const [key,value] of Object.entries(m)) if(value?.parts&&typeof value.begins==='function'){
  const lineno=code.split('\n').findIndex(s=>new RegExp('^export (?:const|let) '+key+'\\b').test(s))+1;
  assert.ok(lineno,[key,file]); definitions.set(value,{id:key,file,lineno,pieces:Object.keys(value.parts),lens:{from:value.from,to:value.to,fov:value.fov,half:value.half},motion:motion(value)});
 }
}
const rooms=[],actions=[],parts=[];
for(const file of files){
 const district=file.split('/')[2], {indoors}=await mod(file);
 for(const c of indoors){
  const path=[district,c.id].join('/'), state=!live.has(district)?'district-not-active':c.street?'street-card':c.shut?'dev-only':'public-door';
  rooms.push({path,state,title:c.name,file,size:c.size});
  for(const d of c.does) if(d.hands){
   const {what,at,turn=0}=d.hands, origin=placeIn(c,at[0],at[2],at[1]), def=definitions.get(what);
   assert.ok(def,'unknown definition: '+path+'/'+d.id);
   const record={path,state,action:d.id,word:d.word,roomSource:file,definition:def.id,definitionSource:def.file+':'+def.lineno,localXYZ:at,origin,worldTurnRadians:c.door.out+turn*Math.PI/180,parts:def.pieces.length,coins:d.coins??null};
   actions.push(record);
   for(const key of def.pieces)parts.push({path,state,action:d.id,definition:def.id,key});
  }
 }
}
assert.equal(new Set(rooms.map(r=>r.path)).size,rooms.length);
assert.equal(new Set(parts.map(x=>[x.path,x.action,x.key].join('|'))).size,parts.length);
assert.ok(actions.some(a=>a.path==='west-market/darkroom'&&a.action==='bath'&&a.state==='public-door'));
const perState={}; for(const state of [...new Set(rooms.map(r=>r.state))].sort())perState[state]={rooms:rooms.filter(r=>r.state===state).length,actions:actions.filter(r=>r.state===state).length,parts:parts.filter(r=>r.state===state).length,definitions:new Set(actions.filter(r=>r.state===state).map(a=>a.definition)).size};
const count={files:files.length,rooms:rooms.length,actions:actions.length,parts:parts.length,definitions:definitions.size,referencedDefinitions:new Set(actions.map(a=>a.definition)).size,perState};
const csv=(name,rows)=>writeFileSync(join(process.argv[3],name),[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(r=>r.map(v=>'"'+(v==null?'':typeof v==='object'?JSON.stringify(v):String(v)).replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
csv('actions.csv',actions); csv('part-slots.csv',parts);
csv('families.csv',[...definitions.values()].map(v=>{
 const uses=actions.filter(a=>a.definition===v.id);
 return {family:v.id,source:v.file+':'+v.lineno,distinctNamedSlots:v.pieces.length,authoredUses:uses.length,standardDoorUses:uses.filter(a=>a.state==='public-door').length,streetCardUses:uses.filter(a=>a.state==='street-card').length,movingOrToggled:v.motion.movingOrToggled.length,example:uses[0].path,lensFov:v.lens.fov};
}).sort((a,b)=>b.authoredUses-a.authoredUses||a.family.localeCompare(b.family)));
writeFileSync(join(process.argv[3],'summary.json'),JSON.stringify({pin,count,definitions:[...definitions.values()].sort((a,b)=>a.id.localeCompare(b.id))},null,2)+'\n');
console.log(count);
