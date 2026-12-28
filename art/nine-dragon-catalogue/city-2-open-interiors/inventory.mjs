import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
const root=resolve(process.argv[2] ?? '.'), out=resolve(process.argv[3] ?? './out');
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
const commit=git('rev-parse','HEAD').trim();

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
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();if(url.endsWith('/dragon-gate/rooms-open.ts')) s += '\nexport const auditRooms = () => ALL.map(q => ({ ...q, turn }));\n';return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const imp=p=>import(pathToFileURL(join(root,'src',p)).href);
const {streetRooms,ringRooms}=await imp('districts/the-well/rooms-open.ts');
const {auditRooms}=await imp('districts/dragon-gate/rooms-open.ts');
const own=(await imp('look/things/all.ts'));
const {STEP,faults,ROOMS_ON_PHONE}=await imp('zone/rooms/open/room.ts');
const {Shape}=await imp('look/parts/shape.ts');
const {dice}=await imp('look/stand/street.ts');
const districts=[['the-well',streetRooms()],['dragon-gate',auditRooms()]];
assert.deepEqual(districts[0][1].filter(q=>q.made.line.kind!=='card').map(q=>q.made.line.id),ringRooms());
assert.equal(ROOMS_ON_PHONE,false);
const rooms=[], props=[], uses=[], lamps=[], warnings=[], countBy={};
const num=x=>{assert.ok(Number.isFinite(x));return +x.toFixed(6);};
const vec=xs=>xs.map(num);
const keys=new Set();
const hashArrays=arrays=>{const h=createHash('sha256');for(const a of arrays)h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));return h.digest('hex');};
for(const [district,list] of districts) for(const {made:m,foot,turn} of list){
 const l=m.line, rid=district+':'+l.id, q=turn*Math.PI/180, c=Math.cos(q), s=Math.sin(q);
 const world=([x,y,z])=>vec([foot[0]+c*x+s*z,foot[1]+y,foot[2]-s*x+c*z]);
 const source='src/districts/'+district+'/rooms-open.ts';
 assert.ok(!keys.has(rid));keys.add(rid);
 const seenFaults=faults(m); for(const f of seenFaults) warnings.push({room:rid,existing_fault:f});
 rooms.push({id:rid,kind:l.kind,source,seed:l.seed,foot_xyz:vec(foot),yaw:turn,
   size_wdh:vec([l.wide,l.deep,m.high]),front_wh:vec([l.hole.wide,l.hole.high]),
   overlap_with_card_list:l.kind==='card',phone_route:district==='the-well'&&l.kind!=='card'?'painted ring front':'verify device',
   fixtures:m.pieces.length, uses:m.uses.length,lights:m.lamps.length,collider_boxes:m.solids.length,shade_boxes:m.shade.length,existing_faults:seenFaults.length});
 countBy[district+':'+l.kind]=(countBy[district+':'+l.kind]??0)+1;
 for(const [i,p] of m.pieces.entries()){
   const look=p.it, size=own.sizeOf(look), sh=new Shape();
   look.draw(sh,dice(p.seed),size);
   const g=sh.build(), pos=g.attributes.position, a=pos.array, ii=g.index.array;
   for(const n of a) assert.ok(Number.isFinite(n),rid+':'+(i+1));
   for(const n of ii) assert.ok(n>=0&&n<pos.count,rid+':'+(i+1));
   const shape=hashArrays([a,ii]);
   const material=hashArrays([g.attributes.aTint.array,g.attributes.aSurf.array]);
   props.push({id:rid+':'+(i+1),room:rid,kind:l.kind,raw_look:look.name,look_kind:look.kind,
     size_wdh:vec(size),local_draw_xyz:vec([p.x,STEP+p.up,p.z]),world_draw_xyz:world([p.x,STEP+p.up,p.z]),yaw:num(turn+p.turn),
     thin:p.thin,seed:p.seed,triangles:ii.length/3,vertices:pos.count,position_index_sha256:shape,paint_sha256:material,producer:l.kind==='card'?'open/card-room.ts':'open/kinds.ts'});
   g.dispose();
 }
 for(const a of m.uses) uses.push({room:rid,id:a.id,label:a.word,type:a.is,local_xyz:vec(a.at),yaw:num(turn+a.turn)});
 for(const a of m.lamps) lamps.push({room:rid,kind:a.is,colour:vec(a.colour),power:a.power,reach:a.reach,local_xyz:vec(a.at),world_xyz:world(a.at)});
}
const group={};
for(const p of props){const g=group[p.raw_look]??={rows:[],rooms:new Set(),skins:new Set(),geo:new Set(),sizes:new Set()};g.rows.push(p);g.rooms.add(p.room);g.skins.add(p.position_index_sha256+p.paint_sha256);g.geo.add(p.position_index_sha256);g.sizes.add(p.size_wdh.join(','));}
const families=Object.entries(group).map(([name,g])=>({look:name,placements:g.rows.length,rooms:g.rooms.size,dimension_variants:g.sizes.size,position_index_variants:g.geo.size,geometry_and_paint_variants:g.skins.size,min_triangles:Math.min(...g.rows.map(p=>p.triangles)),max_triangles:Math.max(...g.rows.map(p=>p.triangles))})).sort((a,b)=>b.placements-a.placements||a.look.localeCompare(b.look,'en'));
function csv(name,rows){
 const tags=Object.keys(rows[0]??{});const col=x=>'"'+(x===null||x===undefined?'':Array.isArray(x)?JSON.stringify(x):String(x)).replaceAll('"','""')+'"';
 writeFileSync(join(out,name),tags.join(',')+'\n'+rows.map(row=>tags.map(k=>col(row[k])).join(',')).join('\n')+'\n');
}
mkdirSync(out,{recursive:true});
csv('rooms.csv',rooms);csv('fixture-slots.csv',props);csv('fixture-families.csv',families);csv('uses.csv',uses);csv('lamps.csv',lamps);csv('existing-layout-warnings.csv',warnings);
const report={commit,rooms:rooms.length,ringRooms:ringRooms().length,authoredRoomOverlaps:rooms.filter(r=>r.overlap_with_card_list).length,
 props:props.length,nonCardProps:props.filter(r=>r.kind!=='card').length,rawLookLabels:families.length,uses:uses.length,lamps:lamps.length,
 baselineLayoutWarnings:warnings.length,roomsWithWarnings:new Set(warnings.map(w=>w.room)).size,
 packedBodiesNotIncluded:true,roomsOnPhone:ROOMS_ON_PHONE,byDistrictAndKind:countBy};
writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
