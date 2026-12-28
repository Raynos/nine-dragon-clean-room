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

const patchFile=p=>p;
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
 const r=next(url,ctx);if(url.startsWith(pathToFileURL(root+"/").href) && url.endsWith(".ts")){let s=typeof r.source==="string"?r.source:Buffer.from(r.source??[]).toString();if(url.endsWith('/look/catalogue/catalogue.ts')){
      const i=s.indexOf('  let opened: Promise<Props<K>>');
      const e=s.indexOf('\n}\nexport const openProps',i);
      if(i<0||e<i)throw Error('unexpected opener source');
      s=s.slice(0,i)+'  return async (...names: readonly K[]) => (globalThis as any).__placementProbe(facts, bin, names);'+s.slice(e);
    }return {...r,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g, "({DEV:false,BASE_URL:'/'} )")}}return r;
}});

const T=await import(pathToFileURL(join(three,'build','three.webgpu.js')).href);
const rows = new WeakMap();
const rd = (numbers) => Array.from(numbers, x=>Math.round(x*1e6)/1e6);
let hits=0, errors=[];
globalThis.__placementProbe = (facts,bin,names) => {
 const name=new URL(bin).pathname.split('/').at(-1).replace(/\.bin$/,'');
 for(const n of names)assert.ok(Object.hasOwn(facts,n),'unknown open '+name+'/'+n);
 return {
   put(g,key,o={}){
     const p=facts[key];assert.ok(p,'unresolved key '+name+'/'+key);
     assert.ok(o.paint===undefined||p.paints.includes(o.paint),'unresolved paint '+name+'/'+key);
     const pick=(i)=>p.near[i===2?p.near.length-1:Math.min(i,p.near.length-1)];
     const a=rows.get(g)??(rows.set(g,[]),rows.get(g));hits++;
     assert.ok(g.m?.elements,'Green transform changed');
     a.push({bank:name,id:key,m:g.m.elements.slice(),selected:o.near??2,
       start:o.near??null, nearTriangles:pick(2).triangles, lowTriangles:pick(0).triangles,
       selectedTriangles:pick(o.near??2).triangles, paint:o.paint??null, size:p.size,
       wall:p.wall,hang:p.hang??false});
     return pick(o.near??2).triangles;
   },
   mesh(g){const m=new T.Mesh();m.userData.placementRows=rows.get(g)??[];return m;},
   geometry(){throw Error('geometry() route not instrumented');},
   get picture(){return new T.Texture();}
 };
};
const target=[
 ['hanging-village','things','things'],['cloud-gardens','things','things'],
 ['coffin-row','things','things'],['kite-roofs','things','stood'],
 ['floating-market','things','things'],['four-towers','things','things'],
 ['riverside','things','things'],['station-road','things','furniture'],
 ['dragon-gate','props','props'],['dragon-gate','art','artThings'],
 ['ring-above','props','props'],['ring-below','props','things'],['ring-foot','props','things'],
 ['sparrow-town','props','props'],['temple-street','props','props'],
];
mkdirSync(out,{recursive:true});
const placements=[], coverage=[],noRows=[];
for(const [district,file,exportName] of target){
 const start=hits, input='src/districts/'+district+'/'+file+'.ts';
 const seen=new Map();
 try{
   const mod=await import(pathToFileURL(join(root,input)).href);
   const result=await mod[exportName]();
   if(district==='kite-roofs')result.draw(0); // frames cloned animated kites at t=0
   for(const object of result.things??result){
     object.updateMatrixWorld(true);
     object.traverse(node=>{
       for(const {m,...p} of node.userData.placementRows??[]){
         const matrix=rd(new T.Matrix4().multiplyMatrices(node.matrixWorld,new T.Matrix4().fromArray(m)).elements);
         const row={district,path:input, ...p, matrix};
         const key=JSON.stringify([p.bank,p.id,p.paint,matrix]);
         const old=seen.get(key);
         if(!old)seen.set(key,{...row,origin:matrix.slice(12,15),tiers:[p.selected],records:1});
         else{old.records++;if(!old.tiers.includes(p.selected))old.tiers.push(p.selected);}
       }
     });
   }
   if(!seen.size){noRows.push({district,input,reason:'no tracked Props.put rows in returned meshes'});continue;}
   coverage.push({district,input,exportName,placementRows:seen.size,putCalls:hits-start});
   placements.push(...seen.values());
 }catch(e){errors.push({district,error:e.message});console.warn(district,e.message);}
}
const csv=(xs)=>xs.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',');
writeFileSync(join(out,'locations.csv'),[
 csv(['district','authoring_path','bank','asset_key','x_m','y_m','z_m','width_m','height_m','depth_m','selected_forms','paint','near_triangles','far_triangles','draw_records_including_alternates','matrix_col_major']),
 ...placements.map(p=>csv([p.district,p.path,p.bank,p.id,...p.origin,...p.size,p.tiers.join('/'),p.paint,p.nearTriangles,p.lowTriangles,p.records,p.matrix.join(' ')]))
].join('\n')+'\n');
const keys=new Set(placements.map(x=>x.bank+'/'+x.id));
writeFileSync(join(out,'coverage.json'),JSON.stringify({commit,coverage,errors,noRows,placementRows:placements.length,bankQualifiedPropKeys:keys.size},null,2)+'\n');
console.log(coverage,'placements='+placements.length,'keys='+keys.size,'errors='+JSON.stringify(errors));
