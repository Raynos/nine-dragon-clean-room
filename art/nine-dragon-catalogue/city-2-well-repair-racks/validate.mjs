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
 if(process.env.REFIT==='1' && url.startsWith(pathToFileURL(root+'/').href) && url.endsWith('.ts')){
   const p=patchFile(fileURLToPath(url));
   if(existsSync(p)){
     let source=readFileSync(p,'utf8');
     if(url.endsWith('/dragon-gate/rooms-open.ts')) source+='\nexport const auditRooms = () => ALL.map(q => ({ ...q, turn }));\n';
     return {format:'module-typescript',source,shortCircuit:true};
   }
 }
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();if(url.endsWith('/dragon-gate/rooms-open.ts')) s += '\nexport const auditRooms = () => ALL.map(q => ({ ...q, turn }));\n';return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const imp=p=>import(pathToFileURL(join(root,'src',p)).href);
const {streetRooms}=await imp('districts/the-well/rooms-open.ts');
const {auditRooms}=await imp('districts/dragon-gate/rooms-open.ts');
const {sizeOf}=await imp('look/things/all.ts');
const {faults,ROOMS_ON_PHONE,drawRoom}=await imp('zone/rooms/open/room.ts');
const {Shape}=await imp('look/parts/shape.ts');
const {dice}=await imp('look/stand/street.ts');
const expected=['well -174.37','well -106.881','well -163.119 -33','well -52.758 0'];
const report={commit,mode:process.env.REFIT==='1'?'refit':'original',phoneRing:ROOMS_ON_PHONE,rooms:[],fixtures:[],geometry:[]};
assert.equal(ROOMS_ON_PHONE,false);
mkdirSync(out,{recursive:true});
const sum=(g)=>{
 const h=createHash('sha256');
 for(const a of [...Object.values(g.attributes),g.index])h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 return h.digest('hex');
};
let checked=[];
for(const [district,rooms] of [['the-well',streetRooms()],['dragon-gate',auditRooms()]]) for(const {made:m,foot,turn} of rooms){
 const fish=district==='the-well'&&expected.includes(m.line.id);
 if(fish)checked.push(m.line.id);
 report.rooms.push({district,foot,turn, line:m.line, cut:m.cut, front:m.front, solids:m.solids, shade:m.shade, uses:m.uses,
   lamps:m.lamps, stands:m.stands, steams:m.steams, faults:faults(m)});
 for(const [i,{it,...p}] of m.pieces.entries()){
  const sh=new Shape(),vs=sizeOf(it); it.draw(sh,dice(p.seed),vs); const g=sh.build();
  const hashes=sum(g);
  report.fixtures.push({district,room:m.line.id,slot:i+1,...p,look:it.name,size:vs,hashes});
  if(fish&&it.name==='shelves of televisions'){
   const a=g.attributes.position.array;
   const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(let k=0;k<a.length;k+=3)for(let j=0;j<3;j++){
    const v=a[k+j];assert.ok(Number.isFinite(v));
    box[j]=Math.min(box[j],v);box[j+3]=Math.max(box[j+3],v);
   }
   for(const n of g.index.array) assert.ok(n>=0&&n<g.attributes.position.count);
   assert.ok(box[0]>=-vs[0]/2-.003&&box[3]<=vs[0]/2+.003&&box[1]>=-.001&&box[4]<=vs[2]+.001&&box[2]>=-vs[1]/2-.001&&box[5]<=vs[1]/2+.001,JSON.stringify(box));
   const triangles=g.index.count/3;
   assert.ok(triangles<=4300, String(triangles));
   report.geometry.push({room:m.line.id,slot:i+1,size:vs,local:[p.x,p.up,p.z],turn:p.turn,seed:p.seed,triangles,aabb:box});
   if(m.line.id==='well -52.758 0' && i===5){
    const data={positions:Array.from(a),indices:Array.from(g.index.array),attributes:Object.fromEntries(Object.entries(g.attributes).filter(([k])=>k!=='position').map(([k,a])=>[k,{size:a.itemSize,normalized:a.normalized,type:a.array.constructor.name,values:Array.from(a.array)}]))};
    writeFileSync(join(out,'counter.json'),JSON.stringify(data));
    const own=new Shape(),near=new Shape(); drawRoom(own,m,false,near);
    const ph=new Shape(), pn=new Shape(); drawRoom(ph,m,true,pn);
    report.nativeRoomGeometry={fixed:own.triangles,near:near.triangles,phoneFixed:ph.triangles,phoneNear:pn.triangles};
   }
  }
 }
}
assert.deepEqual([...checked].sort(),[...expected].sort());
assert.equal(report.geometry.length,5);
writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(report.geometry.map(x=>[x.room,x.triangles]),report.nativeRoomGeometry);
