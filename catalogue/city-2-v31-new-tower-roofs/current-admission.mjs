// Verify all selected roof tuples against exact latest public Git source, without
// a checkout or modifications. Resolve source by current tree, use pin bytes
// where git blob SHA matches, fetch only changed dependencies, validate each SHA.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join,relative} from 'node:path';
const pin=resolve(process.argv[2]),treePath=resolve(process.argv[3]),cache=resolve(process.argv[4]),out=resolve(process.argv[5]);
const current='04354e3fa60338ec7eea738f8dc48cedbb977d62',three=resolve(process.env.CITY2_THREE_DIR);
mkdirSync(cache,{recursive:true});
const tree=JSON.parse(readFileSync(treePath,'utf8')); assert.equal(tree.sha,current);assert.equal(tree.truncated,false);
const currentMap=new Map(tree.tree.filter(r=>r.type==='blob').map(r=>[r.path,r.sha]));
const raw=execFileSync('git',['-C',pin,'ls-tree','-r','HEAD'],{encoding:'utf8',maxBuffer:32*1024*1024});
const old=new Map(raw.trim().split('\n').map(s=>{const [a,p]=s.split('\t');return [p,a.split(' ')[2]]}));
const files=new Map();
const sum=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
function source(p){
 const want=currentMap.get(p);assert(want,p);
 const loc=join(cache,want);
 if(files.has(p))return files.get(p);
 let buf;
 if(existsSync(loc))buf=readFileSync(loc);
 else if(old.get(p)===want&&existsSync(join(pin,p)))buf=readFileSync(join(pin,p));
 else {
   console.error('fetch',p);
   buf=execFileSync('curl',['-fLsS','--retry','2','--max-time','25','https://raw.githubusercontent.com/Raynos/nine-dragon-clean-room/'+current+'/'+p],{maxBuffer:128*1024*1024});
   writeFileSync(loc,buf);
 }
 assert.equal(sum(buf),want,p+' blob SHA');
 const text=buf.toString('utf8');files.set(p,text);return text;
}
// No inaccessible file reads: virtual paths map to verified public raw bytes.
// Existing dependencies such as Three are installed in the authorized scratch.
const virt=pathToFileURL(pin+'/').href, isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm|css)$/.test(p);
function rel(url){return relative(pin,fileURLToPath(url));}
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&ctx.parentURL?.startsWith(virt)){
   const v=new URL(spec,ctx.parentURL).href,p=rel(v);
   for(const q of [p,p+'.ts',p+'/index.ts'])if(currentMap.has(q))return {url:pathToFileURL(join(pin,q)).href,shortCircuit:true};
   if(isAsset(p))return {url:v,shortCircuit:true};
 }
 if(spec==='three'||spec.startsWith('three/')) {
   const builds={'three/webgpu':'three.webgpu.js','three/tsl':'three.tsl.js','three':'three.module.js'};
   if(builds[spec])return next(pathToFileURL(join(three,'build',builds[spec])).href,ctx);
   return next(pathToFileURL(join(three,spec.replace('three/addons/','examples/jsm/').replace(/^three\//,''))).href,ctx);
 }
 return next(spec,ctx)
},load(url,ctx,next){
 if(!url.startsWith(virt))return next(url,ctx);
 const p=rel(url);
 if(isAsset(p))return {format:'module',source:'export default '+JSON.stringify(url),shortCircuit:true};
 if(p.endsWith('.json'))return {format:'module',source:'export default '+JSON.stringify(JSON.parse(source(p))),shortCircuit:true};
 if(!p.endsWith('.ts'))return next(url,ctx);
 let s=source(p);
 if(p==='src/zone/city/district.ts'){
 const cards=[...currentMap.keys()].filter(x=>/^src\/districts\/[^/]+\/card\.ts$/.test(x));
 const needle="import.meta.glob<Card>('../../districts/*/card.ts', { eager: true, import: 'card' })";
 assert.equal(s.split(needle).length,2);
 const rp=p=>'../../'+p.slice(4);
 s=cards.map((p,i)=>'import {card as __currentCard'+i+'} from '+JSON.stringify(rp(p))+';').join('\n')+'\n'+s.replace(needle,'{'+cards.map((p,i)=>JSON.stringify(rp(p))+':__currentCard'+i).join(',')+'}');
 }
 return {format:'module-typescript',source:s.replace(/import\.meta\.glob/g,"((..._args) => ({}))").replace(/import\.meta\.env/g,"({DEV:false,BASE_URL:'/'})"),shortCircuit:true};
}});
const mod=p=>import(pathToFileURL(join(pin,p)).href);
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,KINDS}=await mod('src/zone/city/roofs.ts');
const rows=JSON.parse(source('src/zone/city/roofs/878defec.json')), live=standing(rows,EVERY);
const wanted=[637,644,645,652,653,654,664,1742,676];
const proof=wanted.map(i=>({currentIndex:i,row:rows[i],kind:KINDS[rows[i][0]].name,admitted:live.includes(rows[i])}));
const region={x:[75,117],y:[450,480],z:[98,146]}, regional=live.filter(r=>r[1]>=region.x[0]&&r[1]<=region.x[1]&&r[2]>=region.y[0]&&r[2]<=region.y[1]&&r[3]>=region.z[0]&&r[3]<=region.z[1]);
const activeByKind=Object.fromEntries(KINDS.map((k,i)=>[k.name,live.filter(r=>r[0]===i).length]));
const result={commit:current,cards:EVERY.length,rows:rows.length,activeRows:live.length,activeByKind,regionalActiveRows:regional.length,regionalRows:regional,targets:proof,verifiedSourceDependencyCount:files.size,allTargetsAdmitted:proof.every(p=>p.admitted)};
writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({commit:current,cards:result.cards,rows:result.rows,activeRows:result.activeRows,regionalActiveRows:result.regionalActiveRows,targets:result.targets,verifiedSourceDependencyCount:files.size,allTargetsAdmitted:result.allTargetsAdmitted},null,2));
assert(result.allTargetsAdmitted);
