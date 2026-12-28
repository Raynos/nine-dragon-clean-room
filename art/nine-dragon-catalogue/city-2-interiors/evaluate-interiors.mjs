import {registerHooks,createRequire} from 'node:module';
import {existsSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
const root=resolve(process.argv[2] ?? '.'), out=resolve(process.argv[3] ?? './out');
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
const commit=git('rev-parse','HEAD').trim();
const files=git('ls-tree','-r','--name-only',commit).split('\n').filter(Boolean);
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix))return next(pathToFileURL(p+suffix).href,ctx);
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
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){const s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const doorModules=files.filter(p=>/^src\/districts\/[^/]+\/indoors\.ts$/.test(p));
const {lookOf,stands}=await import(pathToFileURL(join(root,'src/zone/rooms/shell.ts')).href);
const {sizeOf}=await import(pathToFileURL(join(root,'src/look/things/all.ts')).href);
const {placeIn}=await import(pathToFileURL(join(root,'src/zone/rooms/card.ts')).href);
const rooms=[],pieces=[],interactions=[],errors=[],keys=new Map();
const pos=a=>a.map(x=>Number(x.toFixed(5)));
for(const path of doorModules){
 const district=path.split('/')[2];
 try{
  const {indoors}=await import(pathToFileURL(join(root,path)).href);
  if(!Array.isArray(indoors))throw new TypeError('indoors export is not an array');
  for(const r of indoors){
   if(typeof r.id!=='string'||!r.door?.at||!Array.isArray(r.pieces))throw new TypeError('unexpected card shape');
   const id=district+':'+r.id;
   if(rooms.some(a=>a.id===id))throw new Error('duplicate room '+id);
   const source=path;
   rooms.push({id,district,name:r.name,kind:r.kit?.kind??'bespoke',door_xyz:pos(r.door.at),door_yaw_radians:r.door.out,room_wdh:r.size,street:!!r.street,shut:!!r.shut,slots:r.pieces.length,source});
   for(const [i,v] of r.pieces.entries()){
    const coding=typeof v.it==='string'?'named-look':'inline-look';
    const key=typeof v.it==='string'?v.it:v.it?.name;
    if(typeof key!=='string'||!v.at?.every(Number.isFinite))throw new TypeError(id+' malformed slot '+i);
    const w=placeIn(r,...v.at,v.up??0);
    pieces.push({id:id+':'+(i+1),room:id,key,coding,local_xz:pos(v.at),local_yaw_degrees:v.turn??0,local_up:v.up??0,world_xyz:pos([w.x,w.y,w.z]),size_wdh:sizeOf(lookOf(v.it)),floor_solid:stands(v),source});
    keys.set(key,(keys.get(key)??0)+1);
   }
   for(const d of r.does??[])if(d.hands)
     interactions.push({room:id,id:d.id,label:d.word,hand_anchor_xyz:pos(d.hands.at),local_yaw_degrees:d.hands.turn??0,source});
  }
 }catch(e){errors.push({path,error:String(e).slice(0,400)});}
}
function csv(name,rows){
 const tags=Object.keys(rows[0]??{});
 const col=x=>'"'+(x===null||x===undefined?'':Array.isArray(x)?JSON.stringify(x):String(x)).replaceAll('"','""')+'"';
 writeFileSync(join(out,name),tags.join(',')+'\n'+rows.map(row=>tags.map(k=>col(row[k])).join(',')).join('\n')+'\n');
}
mkdirSync(out,{recursive:true});
csv('rooms.csv',rooms);csv('room-prop-slots.csv',pieces);csv('hand-anchors.csv',interactions);
csv('room-prop-families.csv',[...keys].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en')).map(([name,slots])=>({name,slots})));
const report={commit,doorModules:doorModules.length,errors,roomDefinitions:rooms.length,handAnchors:interactions.length,propSlots:pieces.length,distinctLookNames:keys.size,counts:{named:pieces.filter(p=>p.coding==='named-look').length,inline:pieces.filter(p=>p.coding==='inline-look').length}};
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(errors.length) process.exitCode=1;
