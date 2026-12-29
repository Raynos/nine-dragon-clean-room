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

registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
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
 const r=next(url,ctx);
 if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){
   let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();
   if(url.endsWith('/src/zone/city/district.ts')){
      const cards=git('ls-tree','-r','--name-only',commit,'src/districts').trim().split('\n').filter(x=>/^src\/districts\/[^/]+\/card\.ts$/.test(x));
      const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
      assert.equal(s.split(needle).length,2);
      const rel=p=>'../../'+p.slice(4);
      s = cards.map((p,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__roofCard'+i).join(',')+'}');
   }
   return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});

assert.equal(commit, '049726043ac62e634b1e81867733ae8253763554', 'pin source checkout');
assert.equal(git('status','--porcelain','--untracked-files=no'), '', 'clean tracked checkout required');
const from=p=>import(pathToFileURL(join(root,p)).href);
const {KINDS,thing,standing,thingsOf}=await from('src/zone/city/roofs.ts');
const {EVERY}=await from('src/zone/city/district.ts');
const {things,clothes,SHAPED}=await from('src/zone/city/roof-shapes.ts');
const {cellsOf}=await from('src/zone/city/roof-near.ts');
const {showsFar,THIN_PHONE}=await from('src/far/far.ts');
const {ROWS}=await from('src/districts/mill-roofs/shapes.ts');
const now=JSON.parse(git('show',commit+':pages/city/now.json'));
const source='src/zone/city/roofs/'+now.city+'.json';
const raw=JSON.parse(git('show',commit+':'+source));
assert.equal(EVERY.length,132);
assert.equal(new Set(raw.map(r=>JSON.stringify(r))).size,raw.length);
const live=standing(raw,EVERY), beforeCards=standing(raw,[]), withCards=new Set(live), baseline=new Set(beforeCards);
const bykind=Object.fromEntries(KINDS.map(k=>[k.name,{baked:0,retained:0,filteredByFixedClearance:0,filteredByDistrictCards:0,coarseParts:0,eligibleFarParts:0,eligiblePhoneFarParts:0,nearTriangles:0,clothTriangles:0,millPlacements:0}]));
const tris=(build,row)=>{const g=build([row]);const n=(g.index?.count??0)/3;assert(Number.isSafeInteger(n));g.dispose();return n};
const rows=raw.map((r,i)=>{
 const kind=KINDS[r[0]].name,k=bykind[kind];k.baked++;
 const status=withCards.has(r)?'retained':baseline.has(r)?'district-cards':'fixed-clearance';
 if(status!=='retained'){k[status==='district-cards'?'filteredByDistrictCards':'filteredByFixedClearance']++;return {i,kind,status,row:r};}
 k.retained++;
 const parts=thing(r,()=>0),far=parts.filter(b=>showsFar(b)),phone=parts.filter(b=>showsFar(b,THIN_PHONE)),n=tris(things,r),c=kind==='washing'?tris(clothes,r):0;
 assert.equal(n>0,SHAPED.includes(kind)); k.coarseParts+=parts.length;k.eligibleFarParts+=far.length;k.eligiblePhoneFarParts+=phone.length;k.nearTriangles+=n;k.clothTriangles+=c;
 return {i,kind,status,row:r,parts:parts.length,farParts:far.length,phoneFarParts:phone.length,nearTriangles:n,clothTriangles:c};
});
const mill=ROWS.map((r,i)=>{const kind=KINDS[r[0]].name;bykind[kind].millPlacements++;return {i,kind,row:r,collisionParts:thing(r,()=>0).length,detailTriangles:tris(things,r)}});
const cells=cellsOf(live), partition=cells.flatMap(c=>c.rows);
assert.equal(new Set(partition).size,live.length);
assert.equal(partition.length,live.length);
const sum=(rr,key)=>rr.reduce((a,x)=>a+(x[key]??0),0);
const coarse=thingsOf(live,undefined);
assert.equal(sum(rows,'parts'),coarse.length);
assert.equal(sum(rows,'farParts'),coarse.filter(x=>showsFar(x)).length);
assert.equal(sum(rows,'clothTriangles'),tris(clothes,live[0])+(()=>{const g=clothes(live.slice(1));const n=(g.index?.count??0)/3;g.dispose();return n;})());
const refs=new Map(live.map(r=>[r,rows[raw.indexOf(r)]]));
const cellRows=cells.map(c=>({id:c.id,n:c.rows.length,nearTriangles:sum(c.rows.map(r=>refs.get(r)),'nearTriangles'),low:c.low.toArray(),high:c.high.toArray()}));
for(const c of cells.filter((_,i)=>i%23===0)){const g=things(c.rows);assert.equal((g.index?.count??0)/3,cellRows.find(x=>x.id===c.id).nearTriangles);g.dispose();}
const schema=['id','kind','status','kind_index','x','y','z','yaw','seed','length','coarse_parts','eligible_far_parts','eligible_phone_far_parts','near_triangles','cloth_triangles'];
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'roof-placements.csv'),schema.join(',')+'\n'+rows.map(v=>[v.i,v.kind,v.status,...v.row.slice(0,6),v.row[6]??'',v.parts??'',v.farParts??'',v.phoneFarParts??'',v.nearTriangles??'',v.clothTriangles??''].join(',')).join('\n')+'\n');
const report={commit,city:now.city,source,cards:EVERY.length,farPreCullHalfThreshold:{desktop:.12, phone:THIN_PHONE},counts:{baked:raw.length,live:live.length,removed:raw.length-live.length,coarseParts:coarse.length,eligibleFarParts:sum(rows,'farParts'),eligiblePhoneFarParts:sum(rows,'phoneFarParts'),nearTriangles:sum(rows,'nearTriangles'),clothTriangles:sum(rows,'clothTriangles'),cells:cells.length,millPlacements:mill.length},bykind,mill,largestNearCells:cellRows.sort((a,b)=>b.nearTriangles-a.nearTriangles||a.id.localeCompare(b.id)).slice(0,15)};
writeFileSync(join(out,'summary.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({counts:report.counts,bykind,largest:report.largestNearCells[0]},null,2));
