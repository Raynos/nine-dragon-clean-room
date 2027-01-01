import {root,accessed} from './hooks.mjs';import {DESIGN,candidates,checks,over} from './modules.mjs';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));const dir=process.argv[5],reg=process.argv[4];
const {CityFronts,nameOf,keyOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {inCity}=await mod('src/fronts/form.ts');const {Middle}=await mod('src/fronts/middle.ts');const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');const {builtCity}=await mod('src/page/city-file.ts');const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');const {cutRooms}=await mod('src/zone/city/cut.ts');const {Cells}=await mod('src/page/cells.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');const {showsFar,THIN_PHONE}=await mod('src/far/far.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {Matrix4,Quaternion,Vector3}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
function git(...a){return execFileSync('git',['-C',root,...a],{maxBuffer:48e6,encoding:'utf8'}).trim()}
const pin=git('rev-parse','HEAD'),current='6918843a7f12cf77fc128d400de2a045e9885719',prev='1ff66fe307719e5b73676a0d892389c37bbbfe28';
const mapTree=c=>new Map(git('ls-tree','-r',c).split('\n').map(line=>{const [meta,p]=line.split('\t');return [p,meta.split(' ')[2]]}));
const currentTree=mapTree(current),prevTree=mapTree(prev);
const read=p=>{accessed.add(p);return JSON.parse(execFileSync('git',['-C',root,'show',pin+':'+p],{maxBuffer:48e6,encoding:'utf8'}))};
const raw=readFileSync(process.argv[3]);assert.equal(createHash('sha256').update(raw).digest('hex'),'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const u=gunzipSync(raw),city=isPacked(u)?unpackCity(u):JSON.parse(u.toString()),pieces=city.city.pieces;
const housing=JSON.parse(gunzipSync(readFileSync(join(reg,'housing-blocks.json.gz')))).filter(x=>x[1]==='4931');
assert.equal(housing.length,418);
const srcByName=new Map(),regById=new Map(housing.map(x=>[x[0],x]));const pieceIndex=new Map();
pieces.forEach((p,i)=>{if(p.g!=='4931'||p.shape!=='homes')return;const key=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});assert(!srcByName.has(key));srcByName.set(key,p);pieceIndex.set(p.id,i)});
const frontBlob=execFileSync('git',['-C',root,'show',pin+':src/zone/city/fronts/878defec.fronts'],{maxBuffer:3e6});accessed.add('src/zone/city/fronts/878defec.fronts');
const c=new CityFronts(gunzipSync(frontBlob));
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);
const sills=EVERY.flatMap(k=>(k.interiors??[]).map(s=>({card:k.id,...s})));
const ps=new Passages(cuts,sills);
undress(city);const activePieces=city.city.pieces;const activeIndexById=new Map(activePieces.map((p,i)=>[p.id,i]));city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
built.geo.solids.push(...thingsOf(standing(read('src/zone/city/roofs/878defec.json'),EVERY),city.palette));
const cells=new Cells(built,new Map());
const nativeFragment=new Map();
for(const id of cells.ids)for(const b of cells.solid(id).boxes){if(b.of==='4931'&&Number.isInteger(b.piece)){const p=activePieces[b.piece];if(p?.shape==='homes'&&p.g==='4931'){
 const a=nativeFragment.get(p.id)??[];a.push({row:b.nth,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],paint:b.paint,rot:b.rot,inside:b.inside,farEligible:showsFar(b),phoneEligible:showsFar(b,THIN_PHONE)});nativeFragment.set(p.id,a);
 }}}
const context=[];
for(const b of built.geo.solids){
 if(Math.abs(b.x)>125+Math.hypot(b.hx,b.hz,b.hy)||Math.abs(b.z+140)>125+Math.hypot(b.hx,b.hz,b.hy)||b.y+b.hy<0||b.y-b.hy>400)continue;
 const r=b.rot??{x:0,y:0,z:0,w:1};const tilt=Math.abs(r.x)+Math.abs(r.z)>.00001;let x=b.x,z=b.z,y=b.y,hx=b.hx,hz=b.hz,hy=b.hy,ang=2*Math.atan2(r.y,r.w);
 if(tilt){const m=new Matrix4().makeRotationFromQuaternion(new Quaternion(r.x,r.y,r.z,r.w)).elements;const half=[hx,hy,hz];[hx,hy,hz]=[0,1,2].map(i=>Math.abs(m[i])*half[0]+Math.abs(m[i+4])*half[1]+Math.abs(m[i+8])*half[2]);ang=0;}
 const R=Math.hypot(hx,hz);
 context.push({piece:b.piece??null,row:b.nth??null,owner:b.of??null,x,y,z,hx,hy,hz,ang,R,paint:b.paint??null,hull:!!b.hull,tilt,inside:!!b.inside});
}
function obb(f,r){
 const [x,y,z]=inCity(f,r.lo.map((v,i)=>(v+r.hi[i])/2));const [hx,hy,hz]=r.lo.map((v,i)=>(r.hi[i]-v)/2);return {x,y,z,hx,hy,hz,ang:f.turn*Math.PI/180,R:Math.hypot(hx,hz)};
}
function overlap(a,b){
 if(Math.abs(a.y-b.y)>=a.hy+b.hy-.006||Math.hypot(a.x-b.x,a.z-b.z)>=a.R+b.R)return false;
 const half=(o,t)=>Math.abs(Math.cos(o.ang-t))*o.hx+Math.abs(Math.sin(o.ang-t))*o.hz;
 return ![a.ang,a.ang+Math.PI/2,b.ang,b.ang+Math.PI/2].some(t=>Math.abs((a.x-b.x)*Math.cos(t)-(a.z-b.z)*Math.sin(t))>=half(a,t)+half(b,t)-.006);
}
const receipt={pin,current,sourceGroup:'4931',housingBlocks:418,nativePieces:srcByName.size,stockMaskExcluded:housing.filter(x=>x[7].length).length,fronts:0,outward:0,nonMasked:0,viewCount:0,facesFitted:0,holesFitted:0,candidateCount:0,fit:0,rejections:{},designs:Object.fromEntries(Object.keys(DESIGN).map(k=>[k,{fitted:0,nearTriangles:0,farTriangles:0}])),neighborChecks:0,passageCuts:cuts.length,approachSills:sills.length};
const fits=[],faceOut=[],held=[];
const visEye=[3.8,281,132];const normalFacing=(f,p)=>{const a=f.turn*Math.PI/180; const R=Math.hypot(p.c[0],p.c[2]+140);return (Math.sin(a)*p.c[0]+Math.cos(a)*(p.c[2]+140))/R};
for(const cell of c.cells)for(const f of c.in(cell)){
 const p=srcByName.get(keyOf(f));if(!p)continue;
 receipt.fronts++;const bays=ps.bays(f);receipt.viewCount+=bays.filter(b=>b.hole&&(b.fill.is==='window'||b.fill.is==='balcony')).length;
 if(regById.get(p.id)[7].length||!nativeFragment.get(p.id)?.some(b=>b.farEligible))continue;receipt.nonMasked++;
 if(normalFacing(f,p)<.65||f.rock||f.before||f.wide<1.6)continue;receipt.outward++;
 const nearContext=context.filter(b=>b.piece!==activeIndexById.get(p.id)&&Math.abs(b.y-p.c[1])<b.hy+p.size[1]/2+.4&&Math.hypot(b.x-p.c[0],b.z-p.c[2])<b.R+Math.hypot(p.size[0],p.size[2])/2+.5);
 let prior=[],accepted=[];const rejects={};
 for(const b of bays){
  // prioritize crown and large plate; separate design, distinct module per bay, no overlapping structures.
  const ordered=candidates(f,b).sort((a,d)=>{const rank=id=>((Number(id.slice(0,2))+Math.abs(b.seed)%5)%5);return rank(a.id)-rank(d.id)});
  for(const q of ordered){
   receipt.candidateCount++;
   let reason=checks(f,b,q,bays,prior,ps);
   if(!reason){
    for(const r of q.near){const ob=obb(f,r);const blocker=nearContext.find(s=>{receipt.neighborChecks++;return overlap(ob,s)});if(blocker){reason='existing neighboring solid';break}}
   }
   if(reason){receipt.rejections[reason]=(receipt.rejections[reason]??0)+1;rejects[reason]=(rejects[reason]??0)+1;held.push({piece:p.id,front:f.id,bay:[b.col,b.row,b.x,b.y],design:q.id,reason});continue;}
   const key=f.id+'|'+b.col+'|'+b.row+'|'+b.x.toFixed(6)+'|'+b.y.toFixed(6)+'|'+q.id;const rec={key,piece:p.id,sourceIndex:pieceIndex.get(p.id),activeSourceIndex:activeIndexById.get(p.id),cell,front:f.id,turn:f.turn,at:f.at,design:q.id,bay:[b.col,b.row,b.x,b.y],sourceSeed:b.seed,near:q.near,far:q.far,opening:b.hole??null};
   accepted.push(rec);fits.push(rec);prior.push(...q.near);receipt.fit++;
   const x=receipt.designs[q.id];x.fitted++;x.nearTriangles+=q.near.length*10;x.farTriangles+=q.far.length*10;break;
  }
 }
 if(accepted.length){receipt.facesFitted++;receipt.holesFitted+=bays.filter(b=>b.hole).length}
 faceOut.push({piece:p.id,sourceIndex:pieceIndex.get(p.id),activeSourceIndex:activeIndexById.get(p.id),cell,front:{...f,bays},p:{id:p.id,c:p.c,size:p.size,yaw:p.yaw,look:p.look},fits:accepted.length,holes:bays.filter(b=>b.hole).length,fragments:nativeFragment.get(p.id),rejects});
}
const sum=Object.values(receipt.designs).reduce((a,q)=>a+q.fitted,0);assert.equal(sum,fits.length);assert.equal(new Set(fits.map(p=>p.key)).size,fits.length);
receipt.fittedPieces=new Set(fits.map(f=>f.piece)).size;receipt.activeFragmentCenterChecks=0;for(const q of faceOut){for(const b of q.fragments){assert.ok(Math.abs(b.center[1]-q.p.c[1])<=q.p.size[1]/2+.1);assert.ok(Math.hypot(b.center[0]-q.p.c[0],b.center[2]-q.p.c[2])<=Math.hypot(q.p.size[0],q.p.size[2])/2+.1);receipt.activeFragmentCenterChecks++;}}
receipt.verifiedFrontFitAreaM2=faceOut.filter(q=>q.fits).reduce((n,q)=>n+q.front.wide*q.front.high,0);
receipt.validatedOutwardHoles=faceOut.reduce((a,f)=>a+f.holes,0);
receipt.fittedSourcePieces=[...new Set(fits.map(f=>f.piece))];
receipt.housingRegisterBlob=git('rev-parse',pin+':src/zone/city/fronts/878defec.fronts');
const mismatches=[];
for(const p of [...accessed].sort()){let old=prevTree.get(p),newv=currentTree.get(p);if(old!==newv)mismatches.push({p,old,newv});}
receipt.accessedDeps=accessed.size;receipt.changedAccessedDeps=mismatches;
writeFileSync(join(dir,'placements.json.gz'),gzipSync(JSON.stringify({fits,held,faceOut:faceOut.map(q=>({...q,front:{...q.front,bays:undefined}}))}),{level:9}));writeFileSync(join(dir,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
writeFileSync(join(dir,'source-dependency-check.json'),JSON.stringify({previous:prev,current,accessed:[...accessed].sort().map(p=>({path:p,old:prevTree.get(p),current:currentTree.get(p)}))},null,2)+'\n');
const geom=s=>{const g=s.build();return {index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{size:a.itemSize,data:Array.from(a.array)}]))}};
const meshModels=[];
for(const [id,title] of Object.entries(DESIGN)){
 const p=fits.find(x=>x.design===id);assert(p,id);
 const origin=[p.bay[2],p.bay[3],0];
 for(const tier of ['near','far']){
  const shape=new Shape();for(const r of p[tier])shape.box(r.lo.map((v,i)=>v-origin[i]),r.hi.map((v,i)=>v-origin[i]),{scan:'plain',tint:r.color,wet:.08,grime:.55},{skip:'z'});
  const g=geom(shape);meshModels.push({id,tier,title,source:p.key,origin,...g});
 }
}
writeFileSync(join(dir,'native-models.json'),JSON.stringify({models:meshModels,scans:SCANS.map(({id,mean})=>({id,mean}))})+'\n');
// Pick the major set of visible south-facing ring apartment blocks; same review camera as stock.
// For each candidate house, evaluate actual source-facing panel relative to Canyon lens.
// Keep original context shells as well; omit obstructing entire city from isolated audit.
const chosen=faceOut.filter(q=>q.fits&&q.p.c[1]>=210&&q.p.c[1]<276&&q.p.c[2]>-143&&Math.abs(q.p.c[0])<35).sort((a,b)=>b.fits-a.fits).slice(0,40);
const selected=chosen.length>6?chosen:faceOut.filter(q=>q.fits&&q.p.c[2]>-143).sort((a,b)=>b.fits-a.fits).slice(0,35);
const a=new Middle([0,0,0]),t=new Middle([0,0,0]);
const sels=new Set(selected.map(q=>q.front.id));
for(const q of selected){
 const p=pieces[q.sourceIndex],palette=city.palette; const rgb=palette[p.look.tint];const color=typeof rgb==='number'?rgb:0xa29987;
 for(const b of q.front.bays){a.bay(q.front,b,color,false);t.bay(q.front,b,color,false)}
 for(const f of fits.filter(f=>f.front===q.front.id)){
  // Stock bay's last transform is the front transform. Each candidate is local native front.
  for(const r of f.far)t.box(...r.lo,...r.hi,r.color,{big:true,seed:f.sourceSeed});
 }
}
const plain=q=>({index:Array.from(q.index),attrs:Object.fromEntries(q.attrs.map(a=>[a.name,{size:a.size,data:Array.from(a.array)}]))});
const stock=plain(a.done()),trial=plain(t.done()),bars=plain(a.bars.done()),tb=plain(t.bars.done());assert.deepEqual(bars,tb);
const loc=[0,240,-140];const contextLimited=context.filter(q=>q.owner==='4931'&&Math.hypot(q.x,q.z+140)<45&&q.y+q.hy>205&&q.y-q.hy<280&&!q.tilt&&!q.hull&&!q.inside);
const selectedPieces=new Set(selected.map(q=>q.piece));
const renderMeta={stock,trial,bars,selected:selected.map(q=>({piece:q.piece,p:q.p,front:{id:q.front.id,at:q.front.at,turn:q.front.turn,wide:q.front.wide,high:q.front.high},fits:q.fits})),context:contextLimited,palette:city.palette,cityCenter:loc,eye:visEye,receipt:{stockTriangles:stock.index.length/3,trialTriangles:trial.index.length/3,selected:chosen.length,selectedPieces:selectedPieces.size,actualContext:contextLimited.length,selectedFits:fits.filter(f=>sels.has(f.front)).length}};
writeFileSync(join(dir,'native-scene.json.gz'),gzipSync(JSON.stringify(renderMeta),{level:9}));console.log(JSON.stringify({...receipt,scene:renderMeta.receipt},null,2));
