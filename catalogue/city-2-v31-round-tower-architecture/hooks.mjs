import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {existsSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
export const root=resolve(process.argv[2]),gitRoot=resolve(process.env.CITY2_GIT_ROOT);
export const pin='6918843a7f12cf77fc128d400de2a045e9885719';
const three=resolve(process.env.CITY2_THREE_DIR);
const git=(...args)=>execFileSync('git',['-C',gitRoot,...args],{maxBuffer:64*1024*1024});
assert.equal(git('rev-parse',pin).toString().trim(),pin);
export const tracked={};
const expected=Object.fromEntries(git('ls-tree','-r',pin).toString().trim().split('\n').map(l=>{const [h,p]=l.split('\t');return [p,h.split(' ')[2]];}));
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const blob=(p)=>{const b=git('show',pin+':'+p);assert.equal(sha(b),expected[p],p);tracked[p]=sha(b);return b};
export const track=(p)=>{const b=readFileSync(join(root,p));assert.equal(sha(b),expected[p],p);tracked[p]=sha(b);};
const asset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm)$/.test(p);
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:')){
 const u=new URL(spec,ctx.parentURL),p=fileURLToPath(u);
 if(p.endsWith('.json')||asset(p))return {url:u.href,shortCircuit:true};
 for(const suffix of ['.ts','/index.ts'])if(existsSync(p+suffix))return {url:pathToFileURL(p+suffix).href,shortCircuit:true};
 }
 if(spec==='@dimforge/rapier3d-compat')return next(pathToFileURL(resolve(process.env.CITY2_RAPIER_FILE)).href,ctx);
 if(spec==='three'||spec.startsWith('three/')){
 const build={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'}[spec];
 if(build)return next(pathToFileURL(join(three,'build',build)).href,ctx);
 return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }return next(spec,ctx);
},load(url,ctx,next){
 if(asset(new URL(url).pathname))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
 if(url.endsWith('.json')){const p=relative(root,fileURLToPath(url));return {format:'module',source:'export default '+JSON.stringify(JSON.parse(blob(p))),shortCircuit:true};}
 const r=next(url,ctx);
 if(url.startsWith(pathToFileURL(root+'/').href)&&url.endsWith('.ts')){
 const p=relative(root,fileURLToPath(url));track(p);
 let s=typeof r.source==='string'?r.source:Buffer.from(r.source??[]).toString();
 if(url.endsWith('/src/zone/city/district.ts')){
 const cards=Object.keys(expected).filter(x=>/^src\/districts\/[^/]+\/card\.ts$/.test(x));
 const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
 assert.equal(s.split(needle).length,2);
 const rel=p=>'../../'+p.slice(4);
 s=cards.map((p,i)=>'import {card as __card'+i+'} from '+JSON.stringify(rel(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rel(p))+':__card'+i).join(',')+'}');
 }
 return {...r,source:s.replace(/import\.meta\.glob/g,'((..._args) => ({}))').replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})")};
 }
 return r;
}});
