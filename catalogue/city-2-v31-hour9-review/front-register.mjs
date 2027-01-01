// Native V3.1 housing address register; exact current Git bytes, stock city release.
// Resolve the verified public tree; use fresh sparse files/pin/cache only when their blob matches.
// No gameplay, live visibility or apartment count claim.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {gunzipSync,gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,join,relative} from 'node:path';
const pin=resolve(process.argv[2]),treePath=resolve(process.argv[3]),cache=resolve(process.argv[4]),out=resolve(process.argv[5]),fresh=resolve(process.argv[6]),film=resolve(process.argv[7]);
const current='1b237f686e71caf396917d14fcdac81e65257424',three=resolve(process.env.CITY2_THREE_DIR);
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
 if(existsSync(join(fresh,p)))buf=readFileSync(join(fresh,p));
 else if(existsSync(loc))buf=readFileSync(loc);
 else if(old.get(p)===want&&existsSync(join(pin,p)))buf=readFileSync(join(pin,p));
 else {
   console.error('fetch',p);
   buf=execFileSync('curl',['-fLsS','--retry','2','--max-time','25','https://raw.githubusercontent.com/Raynos/nine-dragon-clean-room/'+current+'/'+p],{maxBuffer:128*1024*1024});
   writeFileSync(loc,buf);
 }
 assert.equal(sum(buf),want,p+' blob SHA');
 files.set(p,buf);return buf;
}
// No inaccessible file reads: virtual paths map to verified public raw bytes.
// Existing dependencies such as Three are installed in the authorized scratch.
const virt=pathToFileURL(pin+'/').href, isAsset=p=>/\.(webp|png|jpg|mp3|wav|bin|ktx2|glb|svg|ogg|webm|css)$/.test(p);
function rel(url){return relative(pin,fileURLToPath(url));}
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith(virt) && currentMap.has(rel(spec))) return {url:spec,shortCircuit:true};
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
 if(p.endsWith('.json'))return {format:'module',source:'export default '+JSON.stringify(JSON.parse(source(p).toString('utf8'))),shortCircuit:true};
 if(!p.endsWith('.ts'))return next(url,ctx);
 let s=source(p).toString('utf8');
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
const {EVERY,CARDS,settle,whose,inside,spread}=await mod('src/zone/city/district.ts');
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {household,leafWidth}=await mod('src/fronts/households.ts');
const {inCity}=await mod('src/fronts/form.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {solidsOf}=await mod('src/page/pieces.ts');
const now=JSON.parse(source('pages/city/now.json').toString('utf8'));
assert.equal(now.city,'878defec');assert.ok(now.file.includes('7f242b7d'));
const input=readFileSync(film),releaseSHA256=createHash('sha256').update(input).digest('hex');assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const unpacked=gunzipSync(input),packed=isPacked(unpacked)?unpackCity(unpacked):JSON.parse(unpacked.toString()),pieces=packed.city.pieces;
const frontPath='src/zone/city/fronts/'+now.city+'.fronts',cutPath='src/zone/city/cuts/'+now.city+'.json';
const fronts=new CityFronts(gunzipSync(source(frontPath))), cuts=JSON.parse(source(cutPath).toString('utf8')).map(roomOfRow);
const sills=EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})));
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'sills.json'),JSON.stringify({sourceCommit:current,cuts:cuts.length,cards:EVERY.length,sills},null,2)+'\n');
if(process.env.SILLS_ONLY==='1')process.exit(0);
const passages=new Passages(cuts,sills);
settle(()=>true);
const owners=new Map(),groups=new Map(),housing=[];
const count=(row,k,n=1)=>{row[k]=(row[k]??0)+n;};
const round=x=>Math.round(x*10000)/10000;
function g(id){if(!groups.has(id))groups.set(id,{id,sourcePieces:0,housingBlocks:0,windowViews:0,facadeFaces:0,facadeAreaM2:0,coveredHousing:0,bands:{},locations:{},types:{}});return groups.get(id);}
const masks=CARDS.flatMap(c=>[...c.covers??[],...c.gone??[]].map(box=>[c.id,box]));
for(const [i,p] of pieces.entries()){
 const [x,y,z]=p.c,key=nameOf({x,y,z});const list=owners.get(key)??[];list.push({piece:p.id,group:p.g,shape:p.shape});owners.set(key,list);
 const q=g(p.g);q.sourcePieces++;
 if(p.shape!=='homes')continue;
 q.housingBlocks++;const s=solidsOf(p,i);assert.equal(s.length,1);const b=s[0],bounds=spread(b);
 const cov=[...new Set(masks.filter(([,a])=>inside(bounds,a)).map(([k])=>k))];
 if(cov.length)q.coveredHousing++;
 const pitch=b.paint?.as>=64&&b.paint?.as<80?3:b.paint?.as===80?3.2:0;const phase=pitch===3?(b.paint.as-64)/4:0,lower=b.y-b.hy,upper=b.y+b.hy;
 for(let j=pitch?Math.floor((lower-phase+1e-7)/pitch):0;;j++){
  const at=pitch?phase+j*pitch:lower,end=pitch?at+pitch:upper,low=round(Math.max(lower,at)),high=round(Math.min(upper,end));if(high>low)count(q.bands,pitch?(high-low>=2.16?'storey':'trim'):'unknown');if(end>=upper-1e-7)break;
 }
 const loc=whose({x,y,z},null)?.id??'unassigned';count(q.locations,loc);
 housing.push([p.id,p.g,p.c,p.size,p.yaw,b.paint?.as??null,loc,cov]);
}
const stats={sourceCommit:current,releaseSHA256,frontBlob:currentMap.get(frontPath),cutBlob:currentMap.get(cutPath),pieces:pieces.length,sourceGroups:groups.size,housingBlocks:housing.length,cuts:cuts.length,cards:EVERY.length,workerCells:fronts.cells.length,faces:0,rawBays:0,clippedBays:0,privateViews:0,viewKinds:{},behind:{},householdPartitions:{},pairs:0,singles:0,custom:0,ownership:{},duplicateFaceKeys:0,duplicateViewKeys:0,facesWithPrivateViews:0,types:{},byCard:{},fitFamilies:{},attachmentCounts:{},privateHoleAreaM2:0,sourceFaceAreaM2:0};
const manifests=[],duplicateFaces=new Map(),viewKeys=new Set(),faceSummary=[],cellStats={};
const typeKey=b=>b.fill.is==='window'?'window.'+b.fill.kind:b.fill.is==='balcony'?'balcony.'+b.fill.rail:b.fill.is;
for(const cell of fronts.cells){
 const rows=fronts.in(cell),output=[],cs={faces:0,privateViews:0,uniqueMatches:0,ambiguousMatches:0,unmatched:0,viewKinds:{}};
 for(const f of rows){
  const key=keyOf(f),src=owners.get(key)??[],original=src.length===1?src[0]:null;
  const ownerStatus=src.length===1?'unique':src.length>1?'ambiguous':'unmatched';
  count(stats.ownership,ownerStatus);count(cs,ownerStatus==='unique'?'uniqueMatches':ownerStatus==='ambiguous'?'ambiguousMatches':'unmatched');
  stats.faces++;cs.faces++;stats.rawBays+=f.bays.length;
  const faceKey=String(cell)+'|'+f.id,ordinal=duplicateFaces.get(faceKey)??0;duplicateFaces.set(faceKey,ordinal+1);if(ordinal)stats.duplicateFaceKeys++;
  const bands=passages.bands(f),bays=passages.bays(f);
  stats.clippedBays+=bays.length;
  const mid=inCity(f,[f.wide/2,f.high/2,f.before??0]);const c=whose({x:mid[0],y:mid[1],z:mid[2]},null);
  const loc=c?.id??'unassigned',rootId=c?.partOf??c?.id??'unassigned';
  const district=stats.byCard[rootId]??={faces:0,privateViews:0,holeArea:0,uniqueMatches:0,unmatched:0,ambiguous:0};
  district.faces++;count(district,ownerStatus==='unique'?'uniqueMatches':ownerStatus);const area=f.wide*f.high;stats.sourceFaceAreaM2+=area;
  const q=original?g(original.group):null;if(q){q.facadeFaces++;q.facadeAreaM2+=area;}
  const viewRows=[],flats=new Map();let faceArea=0;
  for(const b of bays){
   count(stats.types,b.fill.is);for(const h of b.hung)count(stats.attachmentCounts,h.is);
   const h=b.hole,fill=b.fill;
   if(!h||(fill.is!=='window'&&fill.is!=='balcony'))continue;
   const family=typeKey(b),v=fill.behind,plan=household(b);
   const id=faceKey+'|'+ordinal+'|'+b.row+'|'+b.col+'|'+b.seed;
   if(viewKeys.has(id))stats.duplicateViewKeys++;else viewKeys.add(id);
   stats.privateViews++;cs.privateViews++;district.privateViews++;count(stats.viewKinds,family);count(cs.viewKinds,family);count(stats.behind,v.home);
   const area=h.wide*h.high;faceArea+=area;stats.privateHoleAreaM2+=area;district.holeArea+=area;
   if(q){q.windowViews++;count(q.types,family);}
   if(plan){
    count(stats.householdPartitions,plan.partition);
    const k=b.row+'/'+plan.flat,f=flats.get(k);
    if(f){assert.equal(f.finish,plan.finish);assert.notEqual(f.side,plan.side);assert.equal(f.count,1);f.count++;}
    else flats.set(k,{finish:plan.finish,side:plan.side,count:1});
   }else stats.custom++;
   const fit=stats.fitFamilies[family]??={count:0,minW:Infinity,maxW:-Infinity,minH:Infinity,maxH:-Infinity,bins:{},partitions:{}};
   fit.count++;fit.minW=Math.min(fit.minW,h.wide);fit.maxW=Math.max(fit.maxW,h.wide);fit.minH=Math.min(fit.minH,h.high);fit.maxH=Math.max(fit.maxH,h.high);count(fit.bins,Math.round(h.wide*4)/4+'x'+Math.round(h.high*4)/4);count(fit.partitions,plan?.partition??'custom');
   // Compact exact address, local dimensions, original seed, household treatment, nominal depth and hung types; world transform is in parent.
   viewRows.push([b.row,b.col,b.seed,family,v.home,round(b.x),round(b.y),round(b.wide),round(b.high),round(h.x),round(h.y),round(h.wide),round(h.high),b.walk?1:0,plan?.flat??null,plan?.finish??null,plan?.partition??null,plan?.side??null,round(v.lit),round(v.curtain),v.somebody?1:0,round(b.deep??f.deep??0),b.hung.map(h=>h.is)]);
  }
  for(const f of flats.values())count(stats,f.count===2?'pairs':'singles');
  if(viewRows.length)stats.facesWithPrivateViews++;
  faceSummary.push([String(cell),f.id,ordinal,original?.group??'',original?.piece??'',ownerStatus,rootId,loc,...f.at.map(round),round(f.turn),round(f.wide),round(f.high),viewRows.length,round(faceArea),bands.length]);
  output.push({f:[f.id,ordinal,...f.at.map(round),round(f.turn),round(f.wide),round(f.high),round(f.before??0),round(f.deep??0),rootId,loc],o:src.map(p=>[p.group,p.piece,p.shape]),c:bands.map(b=>b.id),v:viewRows});
 }
 cellStats[String(cell)]=cs;manifests.push({cell:String(cell),rows:output});
}
const groupRows=[...groups.values()].filter(q=>q.housingBlocks||q.facadeFaces);
const topGroups=groupRows.filter(q=>q.housingBlocks&&q.facadeFaces).sort((a,b)=>b.facadeAreaM2-a.facadeAreaM2||b.windowViews-a.windowViews);
stats.housingGroups=groupRows.filter(q=>q.housingBlocks).length;
stats.housingGroupsWithoutMatchedFace=groupRows.filter(q=>q.housingBlocks&&!q.facadeFaces).length;
stats.groupsWithFacesButNoHousing=groupRows.filter(q=>!q.housingBlocks&&q.facadeFaces).length;
stats.housingCoveredAny=groupRows.reduce((s,q)=>s+q.coveredHousing,0);
stats.bands=groupRows.reduce((o,q)=>{for(const [k,v] of Object.entries(q.bands))count(o,k,v);return o;},{});
stats.privateHoleAreaM2=round(stats.privateHoleAreaM2);stats.sourceFaceAreaM2=round(stats.sourceFaceAreaM2);
stats.verifiedSourceDependencyCount=files.size;
assert.equal(stats.privateViews,stats.pairs*2+stats.singles+stats.custom);
assert.equal(stats.faces,Object.values(stats.ownership).reduce((x,y)=>x+y,0));
assert.equal(stats.privateViews,Object.values(stats.viewKinds).reduce((x,y)=>x+y,0));
assert.equal(stats.privateViews,Object.values(stats.behind).reduce((x,y)=>x+y,0));
assert.equal(stats.duplicateViewKeys,0);
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'register-summary.json'),JSON.stringify(stats,null,2)+'\n');
writeFileSync(join(out,'cells.json'),JSON.stringify(cellStats)+'\n');
const quote=v=>typeof v==='number'?String(v):'"'+String(v??'').replace(/"/g,'""')+'"';
const csv=rows=>rows.map(r=>r.map(quote).join(',')).join('\n')+'\n';
writeFileSync(join(out,'top-housing-groups.csv'),csv([['source_group','blocks','all_original_source_pieces','matched_faces','private_views','source_face_area_m2','covered_or_gone_candidate_blocks','location_cues','aperture_types','nominal_bands'],...topGroups.slice(0,100).map(q=>[q.id,q.housingBlocks,q.sourcePieces,q.facadeFaces,q.windowViews,round(q.facadeAreaM2),q.coveredHousing,JSON.stringify(q.locations),JSON.stringify(q.types),JSON.stringify(q.bands)])]));
writeFileSync(join(out,'groups.json.gz'),gzipSync(JSON.stringify(groupRows),{level:9}));
writeFileSync(join(out,'housing-blocks.json.gz'),gzipSync(JSON.stringify(housing),{level:9}));
writeFileSync(join(out,'face-register.csv.gz'),gzipSync(csv([['cell','face','ordinal','source_group','source_piece','source_match','root_location_cue','card_location_cue','world_x','world_y','world_z','yaw_deg','wide','high','private_views','holes_area_m2','cut_bands'],...faceSummary]),{level:9}));
// Split by consecutive streamed cells to bound file size and support per-cell download.
let parts=[];
for(let start=0,i=0;start<manifests.length;start+=12,i++){
 const chunk=manifests.slice(start,start+12),name='view-addresses-'+String(i).padStart(2,'0')+'.json.gz';
 const buf=gzipSync(JSON.stringify(chunk),{level:9});
 writeFileSync(join(out,name),buf);parts.push({file:name,cells:chunk.map(x=>x.cell),faces:chunk.reduce((n,c)=>n+c.rows.length,0),views:chunk.reduce((n,c)=>n+c.rows.reduce((s,f)=>s+f.v.length,0),0),bytes:buf.length,sha256:createHash('sha256').update(buf).digest('hex')});
}
assert.equal(parts.reduce((n,p)=>n+p.views,0),stats.privateViews);assert.equal(parts.reduce((n,p)=>n+p.faces,0),stats.faces);
writeFileSync(join(out,'view-manifest.json'),JSON.stringify({schema:{f:['face_id','ordinal','x','y','z','yaw','wide','high','before','deep','root_location_cue','local_card_location_cue'],o:['source_group','source_piece','shape'],c:'room cut IDs',v:['row','col','seed','family','room_use','bay_x','bay_y','bay_w','bay_h','hole_x','hole_y','hole_w','hole_h','walk','household_flat_seed','finish','partition','side','light','curtain','somebody','depth','hung_types']},parts},null,2)+'\n');
console.log(JSON.stringify({...stats,byCard:undefined,fitFamilies:Object.fromEntries(Object.entries(stats.fitFamilies).map(([k,v])=>[k,{count:v.count,minW:v.minW,maxW:v.maxW,minH:v.minH,maxH:v.maxH}]))},null,2));
