import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root,commit,dependencies} from './hooks.mjs';
const mod = p=>import(pathToFileURL(join(root,p)));
const {Cells,joinMesh}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {CityFronts,keyOf,nameOf,thrown,ownOf}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {cellOf}=await mod('src/core/space.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf}=await mod('src/zone/city/roofs.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const readBytes=p=>{dependencies.add(p);return execFileSync('git',['-C',root,'show',commit+':'+p],{maxBuffer:32*1024*1024})};
const read=p=>JSON.parse(readBytes(p));
const cityFile=readFileSync(process.argv[3]); const releaseSHA256=createHash('sha256').update(cityFile).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const bytes=gunzipSync(cityFile),city=isPacked(bytes)?unpackCity(bytes):JSON.parse(bytes.toString());
const frontBytes=readBytes('src/zone/city/fronts/878defec.fronts'), frontArchive=new CityFronts(gunzipSync(frontBytes));
const cuts=read('src/zone/city/cuts/878defec.json').map(roomOfRow);
const prior=JSON.parse(readFileSync(process.argv[4])); const sills={sills:EVERY.flatMap(c=>(c.interiors??[]).map(s=>({card:c.id,partOf:c.partOf??null,...s})))}; console.log("current approaches",sills.sills.length);
const ps=new Passages(cuts,sills.sills);
const original=city.city.pieces.filter(p=>String(p.g)==='2634');
console.log('original group',original.length);
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);built.geo.solids.push(...thingsOf(roofs,city.palette));
const cells=new Cells(built,new Map());
const housing=new Map(), rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const tilt=!!(b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6));
 const rad=Math.hypot(b.hx,b.hy,b.hz); if(b.x+rad<95||b.x-rad>180||b.y+rad<228||b.y-rad>350||b.z+rad<-135||b.z-rad>-50)continue;
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const row={tilt,row:b.nth??null,piece:p?.id??null,pieceIndex:b.piece??null,kind:p?.kind??null,group:p?.g??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),inside:b.inside??false};
 rows.push(row);
 // Actual source Drowned Market arc lower housing; broad extant arc, no placeholder labels.
 if(tilt||!p||String(p.g)!=='2634'||!b.paint?.pitch||b.paint.as<64||b.paint.as>80||b.inside||b.hull||!showsFar(b))continue;
 if(p.shape!=='homes')continue;
 const k=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 if(!housing.has(k)){
  const f=frontArchive.in(cellOf(...p.c)).filter(n=>keyOf(n)===k);
  if(!f.length)continue;
  housing.set(k,{piece:p.id,group:p.g,center:p.c,originalHalf:p.h,turn:p.r,fronts:f.map(f=>({...f,cutBays:ps.bays(f),bands:ps.bands(f)})),sills:[],rows:[]});
 }
 housing.get(k).rows.push(row);
}
const targets=[...housing.values()];
const camera=[3.8,281,132];
const sideIndex={'x+':0,'x-':1,'z+':4,'z-':5};
for(const h of targets)for(const f of h.fronts){
 const r=h.rows[0],g=joinMesh([{x:r.center[0],y:r.center[1],z:r.center[2],hx:r.half[0],hy:r.half[1],hz:r.half[2],rot:r.rot,paint:r.paint,tone:r.tone}],undefined,[0,0,0]);
 const side=f.id.slice(-2),i=sideIndex[side],a=f.turn*Math.PI/180,c=Math.cos(a),si=Math.sin(a),forward=side==='x-'||side==='z+';
 const corners=[...Array(4)].map((_,j)=>Array.from(g.pos.slice((i*4+j)*3,(i*4+j)*3+3)));
 const phases=Array.from({length:4},(_,j)=>g.paint[(i*4+j)*3+1]),own=g.paint[(i*4)*3+2],n=Math.max(...phases);
 const local=corners.map(p=>[(p[0]-f.at[0])*c-(p[2]-f.at[2])*si,p[1]-f.at[1],(p[0]-f.at[0])*si+(p[2]-f.at[2])*c]);
 const err=Math.max(...local.map(([x,y,z])=>Math.max(Math.min(Math.abs(x),Math.abs(x-f.wide)),Math.min(Math.abs(y),Math.abs(y-f.high)),Math.abs(z))));
 const phaseErr=Math.max(...local.map(([x,y,z],j)=>Math.abs(phases[j]-(forward?x/f.wide:1-x/f.wide)*n)));
 const candidates=[],hazards=[],bw=f.wide/n,base=f.at[1],phase=(r.paint.as-64)/4,start=Math.floor((base-phase)/3);
 for(let col=0;col<n;col++)for(let storey=start;storey*3+phase<base+f.high;storey++){
  const y0=storey*3+phase-base, t=thrown(forward?col:n-1-col,storey,own,base+y0),x=col*bw;
  if(t.kind==='none')continue;const q=(l,r,b,t)=>forward?[x+l*bw,y0+b,x+r*bw,y0+t]:[x+(1-r)*bw,y0+b,x+(1-l)*bw,y0+t];
  // Nominal far arithmetic mask, conservatively include trim and painted fixtures.
  hazards.push(q(t.x0,t.x1,t.y0,t.y1));
  if(t.kind==='shutters')hazards.push(q(t.x0-.17,t.x1+.17,t.y0-.03,t.y1+.03));
  if(t.kind==='balcony')hazards.push(q(.04,.96,-.02,2.75));
  if(t.hood)hazards.push(q(t.x0-.06,t.x1+.06,t.y1+.06,t.y1+.24));
  if(t.cooler)hazards.push(q(.52,.80,-.05,.76));
  const [a,b,c,d]=q(t.x0,t.x1,t.y0,t.y1),clip=[Math.max(a,0),Math.max(b,0),Math.min(c,f.wide),Math.min(d,f.high)];
  if(clip[2]-clip[0]>.03&&clip[3]-clip[1]>.03)candidates.push({rect:clip,kind:t.kind,solid:t.solid,...t.behind});
 }
 f.stock={corners,own,phase:phases,faceCornerError:err,phaseError:phaseErr,hazards,nominalWindows:candidates};
 f.cameraFacing=(camera[0]-f.at[0])*si+(camera[2]-f.at[2])*c>0;
}

for(const h of targets)for(const f of h.fronts)for(const b of f.bays){
 // Every possible source approach and cut validated externally against actual geometry;
 // ps.projects requires actual parts; retain original f/b records.
}
const deps=Object.fromEntries([...dependencies].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[5],gzipSync(JSON.stringify({source:commit,releaseSHA256,archiveSHA256:createHash('sha256').update(frontBytes).digest('hex'),cuts:cuts.length,approaches:sills.sills.length,rows,targets,original,palette:city.palette,scans:SCANS.map(({id,mean})=>({id,mean})),dependencies:deps})));
console.log('target blocks',targets.length,'rows',rows.length,'fragments',targets.reduce((n,x)=>n+x.rows.length,0),'fronts',targets.reduce((n,x)=>n+x.fronts.length,0),'bays',targets.reduce((n,x)=>n+x.fronts.reduce((m,y)=>m+y.bays.length,0),0));
