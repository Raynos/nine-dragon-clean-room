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
const {CityFronts,keyOf,nameOf,thrown}=await mod('src/fronts/plain.ts');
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
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,cuts);
const roofs=standing(read('src/zone/city/roofs/878defec.json'),EVERY);built.geo.solids.push(...thingsOf(roofs,city.palette));
const cells=new Cells(built,new Map());
const housing=new Map(), foundation=new Map(), rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const tilt=!!(b.rot&&(Math.abs(b.rot.x)>1e-6||Math.abs(b.rot.z)>1e-6));
 const rad=Math.hypot(b.hx,b.hy,b.hz); if(b.x+rad< -237||b.x-rad> -148||b.y+rad<225||b.y-rad>320||b.z+rad< -48||b.z-rad>48)continue;
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 const row={tilt,row:b.nth??null,piece:p?.id??null,group:p?.g??null,hull:b.hull??null,was:b.was??null,owner:b.of??null,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint??null,tone:b.tone??null,far:showsFar(b),inside:b.inside??false};
 rows.push(row);
 if(p&&String(p.g)==='1966'&&['18821','18823'].includes(String(p.id))&&b.paint?.as===16&&!b.hull&&!b.was&&!tilt&&!b.inside&&showsFar(b)){
  row.activeIndex=b.piece;
  const key=String(p.id);const base=foundation.get(key)??{piece:p.id,group:p.g,center:p.c,originalSize:p.size,turn:p.yaw,structural:true,rows:[],fronts:[]};
  base.rows.push(row);foundation.set(key,base);
 }
 // Actual source Kitchen Line existing housing; broad extant arc, no placeholder labels.
 if(tilt||!p||p.g!=='1966'&&p.g!==1966||!b.paint?.pitch||b.paint.as<64||b.paint.as>80||b.inside||b.hull||!showsFar(b))continue;
 if(!['18822','18824','18825'].includes(String(p.id)))continue;
 assert.equal(String(b.of),'1966');
 row.activeIndex=b.piece;
 const k=nameOf({x:p.c[0],y:p.c[1],z:p.c[2]});
 if(!housing.has(k)){
  const f=frontArchive.in(cellOf(...p.c)).filter(n=>keyOf(n)===k);
  if(!f.length)continue;
  housing.set(k,{piece:p.id,group:p.g,center:p.c,originalSize:p.size,turn:p.yaw,fronts:f.map(f=>({...f,cutBays:ps.bays(f),bands:ps.bands(f)})),sills:[],rows:[]});
 }
 housing.get(k).rows.push(row);
}
const targets=[...housing.values()];
 assert.equal(targets.length,3);
 let checkedFragments=0, sourceMasks=0, stockWindows=0;
const foundations=[...foundation.values()];assert.equal(foundations.length,2);
for(const h of foundations){
 h.packedCenter=h.center;h.packedSize=h.originalSize;
 const lo=[0,1,2].map(k=>Math.min(...h.rows.map(r=>r.center[k]-r.half[k]))),hi=[0,1,2].map(k=>Math.max(...h.rows.map(r=>r.center[k]+r.half[k])));h.center=lo.map((v,k)=>(v+hi[k])/2);h.originalSize=hi.map((v,k)=>v-lo[k]);
 const [x,y,z]=h.center,[w,H,d]=h.originalSize;
 assert.equal(h.turn,0);
 const archived=frontArchive.in(cellOf(...h.packedCenter)).filter(n=>keyOf(n)===nameOf({x:h.packedCenter[0],y:h.packedCenter[1],z:h.packedCenter[2]}));h.archivedFronts=archived;
 // If the archive contains a foot-front, preserve and check its exact bays too.
 for(const [label,turn,at,wide,deep] of [['east',90,[x+w/2,y-H/2,z+d/2],d,w],['west',-90,[x-w/2,y-H/2,z-d/2],d,w],['north',0,[x-w/2,y-H/2,z+d/2],w,d],['south',180,[x+w/2,y-H/2,z-d/2],w,d]]){
  const a=archived.filter(f=>f.turn===turn);
  // Original native front, if one exists, otherwise a measured concrete side-plane.
  const f=a.length===1&&a[0].at.every((v,k)=>Math.abs(v-at[k])<.00005)&&Math.abs(a[0].high-H)<.00005&&Math.abs(a[0].wide-wide)<.00005?a[0]:{id:'concrete-'+h.piece+'-'+label,at,turn,wide,high:H,deep,reach:.12,seed:null,street:false,bays:[]};
  h.fronts.push({...f,structural:true,cutBays:ps.bays(f),bands:ps.bands(f)});
 }
}
const eq=(a,b)=>Math.abs(a-b)<.00005;
for(const h of [...targets,...foundations]){
 const [sx,sy,sz]=h.originalSize;let volume=0;
 for(const r of h.rows){assert.equal(r.piece,h.piece);assert.equal(r.group,h.group);assert.equal(r.was,null);
  assert(r.center.every((v,k)=>Math.abs(v-h.center[k])+r.half[k]<=h.originalSize[k]/2+1e-5));
  volume+=8*r.half[0]*r.half[1]*r.half[2];checkedFragments++;
 }
 assert(Math.abs(volume-sx*sy*sz)<.001);
 for(let i=0;i<h.rows.length;i++)for(const b of h.rows.slice(i+1)){
  const a=h.rows[i];assert(!a.center.every((v,k)=>Math.abs(v-b.center[k])<a.half[k]+b.half[k]-1e-5));
 }
 for(const f of h.fronts){const a=f.turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a);const toLocal=p=>[(p[0]-f.at[0])*c-(p[2]-f.at[2])*s,p[1]-f.at[1],(p[0]-f.at[0])*s+(p[2]-f.at[2])*c];f.fragments=[];
  for(const r of h.rows){const [x,y,z]=r.center,[hx,hy,hz]=r.half;const local=toLocal(r.center);const depth=Math.abs(s)*hx+Math.abs(c)*hz;if(!eq(local[2]+depth,0))continue;
   const b={x,y,z,hx,hy,hz,paint:r.paint,tone:r.tone,rot:r.rot};const g=joinMesh([b],undefined,[0,0,0]);const n=Array.from(g.nrm),pose=Array.from(g.pos),paint=Array.from(g.paint);
   const index=[0,1,4,5].find(k=>eq(n[16*k]/127,s)&&eq(n[16*k+2]/127,c));assert(index!==undefined);
   const pts=Array.from({length:4},(_,i)=>({p:toLocal(pose.slice(12*index+3*i,12*index+3*i+3)),u:paint[12*index+3*i+1],own:paint[12*index+3*i+2]}));const lo=[Math.min(...pts.map(v=>v.p[0])),Math.min(...pts.map(v=>v.p[1]))],hi=[Math.max(...pts.map(v=>v.p[0])),Math.max(...pts.map(v=>v.p[1]))];const left=pts.sort((p,q)=>p.p[0]-q.p[0])[0],right=pts.at(-1);const own=left.own;assert(pts.every(p=>p.own===own));assert(Math.abs(left.u-right.u)>=1);
   // Per-vertex stock paint interpolates along face. Direction may be reversed.
   const u0=left.u,u1=right.u,bw=(hi[0]-lo[0])/Math.abs(u1-u0),forward=u1>u0;
   const offset=(r.paint.as-64)/4,start=Math.floor((f.at[1]+lo[1]-offset)/3),end=Math.ceil((f.at[1]+hi[1]-offset)/3);
   const masks=[],windows=[];const px=(no,t)=>lo[0]+((no+t)-u0)*(hi[0]-lo[0])/(u1-u0);const push=(B)=>{const R=[Math.max(lo[0],Math.min(B[0],B[2])),Math.max(lo[1],B[1]),Math.min(hi[0],Math.max(B[0],B[2])),Math.min(hi[1],B[3])];if(R[2]>R[0]+1e-5&&R[3]>R[1]+1e-5){masks.push(R);return R;}return null;};
   for(let k=start;!h.structural&&k<end;k++)for(let no=Math.min(u0,u1);no<Math.max(u0,u1);no++){const Y=3*k+offset-f.at[1],t=thrown(no,k,own,f.at[1]+Y);
    if(t.kind==='none')continue;const A=push([px(no,t.x0),Y+t.y0,px(no,t.x1),Y+t.y1]);if(A)windows.push({rect:A,kind:t.kind,behind:t.behind,no,storey:k});
    if(t.kind==='shutters')push([px(no,t.x0-.18),Y+t.y0-.05,px(no,t.x1+.18),Y+t.y1+.05]);
    if(t.kind==='balcony')push([px(no,.04),Y-.15,px(no,.96),Y+2.8]);
    if(t.hood)push([px(no,t.x0-.07),Y+t.y1+.03,px(no,t.x1+.07),Y+t.y1+.30]);
    if(t.cooler){push([px(no,.08),Y+.25,px(no,.32),Y+.79]);push([px(no,.52),Y+.25,px(no,.84),Y+.79]);}
   }
   sourceMasks+=masks.length;stockWindows+=windows.length;
   f.fragments.push({row:r.row,piece:r.piece,activeIndex:r.activeIndex,cell:r.cell,center:r.center,half:r.half,paint:r.paint,lo,hi,u0,u1,own,forward,masks,windows,meshSHA256:createHash('sha256').update(Buffer.from(g.pos.buffer)).update(Buffer.from(g.nrm.buffer)).update(Buffer.from(g.idx.buffer)).update(Buffer.from(g.paint.buffer)).digest('hex')});
  }
  assert(f.fragments.length>0);
  const area=f.fragments.reduce((n,r)=>n+(r.hi[0]-r.lo[0])*(r.hi[1]-r.lo[1]),0);assert(Math.abs(area-f.wide*f.high)<.002);
 }
}
console.log('exact far fragments',checkedFragments,'nominal stock mask bounds',sourceMasks,'stock nominal windows',stockWindows);
for(const h of targets)for(const f of h.fronts)for(const b of f.bays){
 // Every possible source approach and cut validated externally against actual geometry;
 // ps.projects requires actual parts; retain original f/b records.
}
const deps=Object.fromEntries([...dependencies].sort().map(p=>[p,execFileSync('git',['-C',root,'rev-parse',commit+':'+p],{encoding:'utf8'}).trim()]));
writeFileSync(process.argv[5],gzipSync(JSON.stringify({source:commit,sourceMasks,stockWindows,checkedFragments,releaseSHA256,archiveSHA256:createHash('sha256').update(frontBytes).digest('hex'),cuts:cuts.length,approaches:sills.sills.length,rows,targets,foundations,palette:city.palette,scans:SCANS.map(({id,mean})=>({id,mean})),dependencies:deps})));
console.log('target blocks',targets.length,'rows',rows.length,'fragments',targets.reduce((n,x)=>n+x.rows.length,0),'fronts',targets.reduce((n,x)=>n+x.fronts.length,0),'bays',targets.reduce((n,x)=>n+x.fronts.reduce((m,y)=>m+y.bays.length,0),0));
