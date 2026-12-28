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
const files=git('ls-tree','-r','--name-only',commit).split('\n').filter(Boolean);
const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

const over=join(dirname(fileURLToPath(import.meta.url)),'overlay');
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix)||existsSync(join(over,relative(root,p+suffix))))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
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
 const alt=url.startsWith(pathToFileURL(root+'/').href) && url.endsWith('.ts') ? join(over,relative(root,fileURLToPath(url))) : '';
 if(alt && existsSync(alt) && (process.env.REFIT==='1'||alt.endsWith('/drying-prints.ts'))) return {format:'module-typescript',source:readFileSync(alt,'utf8'),shortCircuit:true};
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){const s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const imp=(p)=>import(pathToFileURL(join(root,'src',p)).href);
const {Shape}=await imp('look/parts/shape.ts');
const {thing,stands,faults}=await imp('zone/rooms/shell.ts');
const {indoors}=await imp('districts/west-market/indoors.ts');
const {placeIn}=await imp('zone/rooms/card.ts');
const room=indoors.find(r=>r.id==='darkroom');
assert.ok(room);
const fixture={commit, variant:process.env.REFIT==='1'?'refit':'original', rooms:indoors.map(r=>r.id),
  room:{size:room.size,door:room.door, lamps:room.lamps, lives:room.lives,
  pieces:room.pieces.map(p=>({...p,it:typeof p.it==='string'?p.it:{name:p.it.name,size:p.it.size,use:p.it.use},stands:stands(p)})),
  does:room.does.map(({hands,...d})=>({...d,hands:hands&&{at:hands.at,turn:hands.turn,name:hands.what.name}}))}, faults:faults(room), lines:[]};
mkdirSync(out,{recursive:true});
for(const [i,w,h,z,x] of [[5,3.2,1.72,-1.35,0],[6,2.8,1.95,-.35,.1]]) {
 const p=room.pieces[i];
 assert.deepEqual(p.at,[x,z]);assert.equal(p.up,h);assert.equal(stands(p),false);
 assert.deepEqual(p.it.size,[w,.06,.3]);
 const s=new Shape();
 thing(room,s,i);
 const g=s.build(), pos=g.getAttribute('position').array, idx=g.index.array;
 assert.ok(idx.length>0 && idx.length/3<10000);
 for(let j=0;j<pos.length;j+=3) {
  assert.ok(Number.isFinite(pos[j]+pos[j+1]+pos[j+2]));
  assert.ok(Math.abs(pos[j]-x)<=w/2+.003 && Math.abs(pos[j+2]-z)<=.03 && pos[j+1]>=h && pos[j+1]<=h+.3);
 }
 for(const a of idx) assert.ok(a>=0 && a<g.attributes.position.count);
 const hash=createHash('sha256');
 for(const a of [...Object.values(g.attributes),g.index]) hash.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));
 const world=placeIn(room,...p.at,h);
 fixture.lines.push({slot:i+1,world:[world.x,world.y,world.z],vertices:pos.length/3,triangles:idx.length/3,sha256:hash.digest('hex')});
 const data={positions:Array.from(pos),indices:Array.from(idx),attributes:Object.fromEntries(Object.entries(g.attributes).filter(([k])=>k!=='position').map(([k,a])=>[k,{size:a.itemSize,normalized:a.normalized,type:a.array.constructor.name, values:Array.from(a.array)}]))};
 writeFileSync(join(out,`line-${i+1}.json`),JSON.stringify(data));
}
writeFileSync(join(out,'fixture.json'),JSON.stringify(fixture,null,2)+'\n');
console.log(fixture.variant, fixture.lines.map(({slot,vertices,triangles})=>({slot,vertices,triangles})));
