import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve, join, dirname, relative} from 'node:path';
export const root=resolve(process.argv[2] ?? '.');
const local=dirname(fileURLToPath(import.meta.url));
const three = process.env.CITY2_THREE_DIR ? resolve(process.env.CITY2_THREE_DIR) : dirname(dirname(createRequire(join(root,'package.json')).resolve('three')));
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024});
const base=git('rev-parse','HEAD').trim();
export const commit='6918843a7f12cf77fc128d400de2a045e9885719';
const changed=new Set(git('diff','--name-only',base,commit).trim().split('\n'));
const tracked=new Set(git('ls-tree','-r','--name-only',commit).trim().split('\n'));
export const used=new Map();

const isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);

registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
   const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
   if(p.endsWith('.json')||isAsset(p))return {url:u.href,shortCircuit:true};
   for(const suffix of ['.ts','/index.ts']) if(existsSync(p+suffix)||tracked.has(relative(root,p+suffix)))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='@dimforge/rapier3d-compat'&&process.env.CITY2_NODE_MODULES){return next(pathToFileURL(join(process.env.CITY2_NODE_MODULES,'@dimforge/rapier3d-compat/dist/rapier.mjs')).href,ctx)}
 if(spec==='three'||spec.startsWith('three/')){
  const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
  if(build) return next(pathToFileURL(join(three,'build',build)).href,ctx);
  return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 if(isAsset(new URL(url).pathname))return {format:"module",source:"export default "+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith('.json')){const path=relative(root,fileURLToPath(url));const s=git('show',commit+':'+path);used.set(path,createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex'));return {format:'module',source:'export default '+JSON.stringify(JSON.parse(s)),shortCircuit:true}}
 if(url.startsWith(pathToFileURL(root+'/').href) && new URL(url).pathname.endsWith('.ts')){
   const name=relative(root,fileURLToPath(url)), stock=new URL(url).searchParams.has('stock');
   let s=changed.has(name)||!existsSync(fileURLToPath(url))?git('show',commit+':'+name):readFileSync(fileURLToPath(url),'utf8');
   used.set(name,createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex'));
   if(name==='src/page/cells.ts'&&!stock&&existsSync(join(local,'cells-pilot.ts')))s=readFileSync(join(local,'cells-pilot.ts'),'utf8');
   if(url.endsWith('/src/zone/city/district.ts')){
      const cards=git('ls-tree','-r','--name-only',commit,'src/districts').trim().split('\n').filter(x=>/^src\/districts\/[^/]+\/card\.ts$/.test(x));
      const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
      assert.equal(s.split(needle).length,2);
      const rel=p=>'../../'+p.slice(4);
      s = cards.map((p,i)=>'import {card as __roofCard'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__roofCard'+i).join(',')+'}');
   }
   return {format:'module-typescript',shortCircuit:true,source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return next(url,ctx);
}});

assert.ok(['1ff66fe307719e5b73676a0d892389c37bbbfe28',commit].includes(base),'validated base checkout');
