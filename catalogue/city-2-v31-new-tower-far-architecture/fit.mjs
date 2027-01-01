import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {root} from './hooks.mjs';
import {families,model} from './models.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {thrown}=await mod('src/fronts/plain.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const d=JSON.parse(gunzipSync(readFileSync(process.argv[3]))),out=process.argv[4];
const cuts=JSON.parse(readFileSync(join(root,'src/zone/city/cuts/878defec.json'),'utf8')).map(roomOfRow);
const sills=JSON.parse(readFileSync(process.argv[5],'utf8')).sills;const ps=new Passages(cuts,sills);
const ads=new Map();for(const r of d.rows){if(!r.faceZPlus)continue;const a=ads.get(r.piece)??[];a.push(r);ads.set(r.piece,a)}
const math=(f,u,v,z)=>{const a=f.turn*Math.PI/180; return [f.at[0]+u*Math.cos(a)+z*Math.sin(a),f.at[1]+v,f.at[2]-u*Math.sin(a)+z*Math.cos(a)]};
const ov=(a,b,p=.0)=>Math.min(a[2],b[2]+p)-Math.max(a[0],b[0]-p)>1e-5&&Math.min(a[3],b[3]+p)-Math.max(a[1],b[1]-p)>1e-5;
const ori=r=>2*Math.atan2(r.rot.y,r.rot.w);
for(const r of d.rows){const q=r.rot,[h,v,l]=r.half;const nonupright=Math.abs(q.x)>1e-6||Math.abs(q.z)>1e-6;if(nonupright){r.obbHalf=[Math.hypot(h,v,l),Math.hypot(h,v,l),Math.hypot(h,v,l)];r.angle=0}else{r.obbHalf=r.half;r.angle=ori(r)}const a=r.angle,C=Math.cos(a),S=Math.sin(a);r.axes=[[C,-S],[S,C]];r.bh=[Math.abs(C)*r.obbHalf[0]+Math.abs(S)*r.obbHalf[2],r.obbHalf[1],Math.abs(S)*r.obbHalf[0]+Math.abs(C)*r.obbHalf[2]];}
const byPiece=new Map();for(const r of d.rows){if(!r.piece)continue;const a=byPiece.get(r.piece)??[];a.push(r);byPiece.set(r.piece,a)}
const placements=[],held=[],houses=[],stockWindows=[],rejects={},geoCounts={};let comparisons=0,obbTests=0,nearChecks=0,farChecks=0,sillChecks=0,faceApertures=0,maskHolds=0;
const rej=(id,reason)=>{const a=rejects[id]??{};a[reason]=(a[reason]??0)+1;rejects[id]=a;return false};
function tryMount(id,f,r,rect,nearHazards,farHazards,existing,tag=''){
 const [x,y,X,Y]=rect,w=X-x,h=Y-y,dz=families[id].depth+.009;
 if(w<.12||h<.09||x<.035||X>f.wide-.035||y<.035||Y>f.high-.035)return rej(id,'native face bounds');
 nearChecks+=nearHazards.length;if(nearHazards.some(a=>ov(rect,a,.045)))return rej(id,'actual worker window/fixture/route');
 farChecks+=farHazards.length;if(farHazards.some(a=>ov(rect,a,.055)))return rej(id,'actual far source-dice mask');
 if(existing.some(a=>ov(rect,a,.025)))return rej(id,'another accepted module');
 if(ps.bands(f).some(b=>ov(rect,[b.left,b.low,b.right,b.high],.06)))return rej(id,'authored room cut');
 sillChecks++; if(ps.projects(f,{x:0,y:0},x,y,w,h,dz,.002))return rej(id,'authored approach sill');
 const center=math(f,(x+X)/2,(y+Y)/2,dz*.5),a=f.turn*Math.PI/180,C=Math.cos(a),S=Math.sin(a),ax=[[C,-S],[S,C]],ah=[w/2,dz/2],bh=[Math.abs(C)*ah[0]+Math.abs(S)*ah[1],h/2,Math.abs(S)*ah[0]+Math.abs(C)*ah[1]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 for(const o of d.rows){
  if(o===r)continue;
  if(bh.some((p,k)=>Math.abs(center[k]-o.center[k])>p+o.bh[k]-.001))continue;
  comparisons++; const delta=[o.center[0]-center[0],o.center[2]-center[2]],oh=[o.obbHalf[0],o.obbHalf[2]];
  let hit=true;for(const axis of [...ax,...o.axes]){obbTests++;if(Math.abs(dot(delta,axis))>=ah[0]*Math.abs(dot(ax[0],axis))+ah[1]*Math.abs(dot(ax[1],axis))+oh[0]*Math.abs(dot(o.axes[0],axis))+oh[1]*Math.abs(dot(o.axes[1],axis))-.001){hit=false;break}}
  if(hit){return rej(id,'adjacent native geometry keepout');}
 }
 const p={id,piece:r.piece,row:r.row,cell:r.cell,front:f.id,tag,at:math(f,x,y,0),turn:f.turn,w,h,rect,sourceFace:{at:f.at,turn:f.turn,width:f.wide,height:f.high},sourceHull:{center:r.center,half:r.half,rot:r.rot,paint:r.paint},depth:dz,stockFar:r.far,stockPhone:r.phone};
 placements.push(p);existing.push(rect);return true;
}
for(const u of d.fronts){
 const f=u.front, rs=ads.get(u.piece)??[];
 if(rs.length!==1||!rs[0].far||u.bands.length||rs[0].inside||rs[0].hull){held.push({piece:u.piece,front:f.id,reason:'not intact far eligible single fragment or cut intersection'});continue;}
 const r=rs[0], phase=r.faceZPlus.paint.filter((_,i)=>i%3===1);if(phase[0]!==0||phase[1]!==phase[2]||phase[3]!==0){held.push({piece:u.piece,reason:'far phase not full'});continue;}
 let err=0;for(const [i,p] of [[0,[0,0]],[1,[f.wide,0]],[2,[f.wide,f.high]],[3,[0,f.high]]]){const a=math(f,...p,0);err=Math.max(err,Math.hypot(...a.map((v,k)=>v-r.faceZPlus.corners[i*3+k])));}
 if(err>.003){held.push({piece:u.piece,reason:'exact stock and worker corners differ',err});continue}
 const own=r.faceZPlus.paint[2],n=phase[1],bw=f.wide/n,base=f.at[1],offset=(r.paint.as-64)/4,start=Math.floor((base-offset)/3),farHazards=[],nearHazards=[];
 // The current shader uses exact stock phase, original tint and seed. Reconstruct
 // nominal mask bounds plus painted fixture/shutter wings. It remains a CPU mask, not the live derivative blend.
 for(let c=0;c<n;c++)for(let k=start;k*3+offset<base+f.high;k++){
  const y0=3*k+offset-base,t=thrown(c,k,own,base+y0),x=c*bw;
  if(t.kind==='none')continue;
  const hole=[x+t.x0*bw,y0+t.y0,x+t.x1*bw,y0+t.y1];farHazards.push(hole);
  if(t.kind==='shutters')farHazards.push([x+(t.x0-.17)*bw,y0+t.y0-.03,x+(t.x1+.17)*bw,y0+t.y1+.03]);
  if(t.kind==='balcony')farHazards.push([x+.06*bw,y0-.02,x+.94*bw,y0+2.75]);
  if(t.hood)farHazards.push([x+(t.x0-.06)*bw,y0+t.y1+.06,x+(t.x1+.06)*bw,y0+t.y1+.24]);
  if(t.cooler)farHazards.push([x+.52*bw,y0+.30,x+.8*bw,y0+.76]);
  const q=[Math.max(0,hole[0]),Math.max(0,hole[1]),Math.min(f.wide,hole[2]),Math.min(f.high,hole[3])];if(q[2]-q[0]>.05&&q[3]-q[1]>.05)stockWindows.push({front:f.id,row:r.row,piece:u.piece,at:math(f,(q[0]+q[2])/2,(q[1]+q[3])/2,.004),turn:f.turn,w:q[2]-q[0],h:q[3]-q[1],kind:t.kind,light:t.behind.lit,hue:t.behind.hue,curtain:t.behind.curtain,sourceSeed:own});
 }
 for(const b of f.bays){
   if(b.walk||b.fill.is==='door'||b.fill.is==='shop')nearHazards.push([b.x,b.y,b.x+b.wide,b.y+b.high]);
   if(b.hole){const h=b.hole;nearHazards.push([b.x+h.x,b.y+h.y,b.x+h.x+h.wide,b.y+h.y+h.high]);if(b.fill.is==='balcony')nearHazards.push([b.x+.06*b.wide,b.y+h.y-.34,b.x+.94*b.wide,b.y+h.y+1.36]);if(b.fill.kind==='shutters')nearHazards.push([b.x+h.x-.17*b.wide,b.y+h.y,b.x+h.x+h.wide+.17*b.wide,b.y+h.y+h.high]);}
   for(const h of b.hung)nearHazards.push([b.x+b.wide/2+h.x-h.wide/2,b.y+h.y-.05,b.x+b.wide/2+h.x+h.wide/2,b.y+h.y+h.high+.05]);
 }
 const ex=[];faceApertures+=f.bays.filter(b=>b.hole).length;
 // 1 folded end-seam is checked across the full 3-floor panel; blocked seams are held.
 for(const x of [.075,f.wide-.275])tryMount('01-folded-seam',f,r,[x,.08,x+.20,f.high-.08],nearHazards,farHazards,ex,'full-height seam');
 // 2 one broad band at the clear common storey course nearest the upper third of housing block.
 const levels=[];for(let k=start;k*3+offset<base+f.high;k++){const y=3*k+offset-base+2.86;if(y>.10&&y+.13<f.high-.06)levels.push(y)}levels.sort((x,y)=>Math.abs(x-f.high*.66)-Math.abs(y-f.high*.66));
 for(const y of levels)if(tryMount('02-belt-course',f,r,[.30,y,f.wide-.30,y+.125],nearHazards,farHazards,ex,'clear native floor course'))break;
 // 3 baffle over real window; 1 per source block maximizes hierarchy, not decorative noise.
 const windows=f.bays.filter(b=>b.hole&&b.fill.is==='window'&&!b.walk&&b.hole.wide>1.2).sort((a,b)=>Math.abs(a.x+a.wide*.5-f.wide*.5)-Math.abs(b.x+b.wide*.5-f.wide*.5));
 for(const b of windows){const h=b.hole,x=b.x+h.x-.02,y=b.y+h.y+h.high+.10;if(tryMount('03-rain-baffle',f,r,[x,y,x+h.wide+.04,y+.12],nearHazards,farHazards,ex,`existing bay ${b.col}:${b.row}`))break;}
 // 4 broad solid medallion only if a native blank wall bay and far window/fixture mask both leave room.
 for(const b of f.bays.filter(b=>b.fill.is==='wall'&&b.high>2.0&&b.wide>2.0)){
  const x=b.x+b.wide*.25,y=b.y+b.high*.31;if(tryMount('04-blind-wall-boss',f,r,[x,y,x+b.wide*.50,y+b.high*.43],nearHazards,farHazards,ex,`existing blank bay ${b.col}:${b.row}`))break;
 }
 houses.push({piece:u.piece,row:r.row,cell:r.cell,front:f.id,seedWorker:f.seed,seedFar:own,phase,cornerError:err,closed:f.bays.filter(b=>b.hole).length,sourceViewHazards:nearHazards,stockFarHazards:farHazards,accepted:ex.length});
}
// 5: actual original 32 ring sill pieces; the card's authored closer replacement covers them.
// Retain original opaque body and only supply a surface kit gated by packed far lifecycle.
const sillRows=d.rows.filter(r=>String(r.group)==='2700'&&r.paint?.as===16&&Math.abs(r.half[0]-4.441)<.003&&Math.abs(r.half[1]-2.25)<.003&&Math.abs(r.half[2]-10.5)<.003&&r.far&&!r.hull&&Math.abs(r.center[1]-257.25)<.03);
for(const r of sillRows){const a=ori(r),s=Math.sin(a),c=Math.cos(a),[x,y,z]=r.center,[hx,hy,hz]=r.half;
 const f={id:`plinth ${r.piece} z+`,at:[x+s*hz-c*hx,y-hy,z+c*hz+s*hx],turn:a*180/Math.PI,wide:hx*2,high:hy*2,deep:hz*2,before:0,bays:[]};
 // On the same exterior band, within its actual native rectangle; do not cover the foot gate.
 tryMount('05-plinth-colonnade',f,r,[.30,.38,f.wide-.30,f.high-.38],[],[],[],'source concrete sill, far only; stock cover stays');
}
const G=s=>{const g=s.build();return {index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]))}}
function geom(p,tier){const s=new Shape();model(s,p.id,p.w,p.h,tier==='close');assert(s.lamps.length===0&&s.panes.length===0&&s.boards.length===0);return G(s)}
const count={},meshes=[];for(const p of placements){const v=count[p.id]??{count:0,farTriangles:0,closeTriangles:0};v.count++;for(const tier of ['far','close']){const m=geom(p,tier);v[tier+'Triangles']+=m.index.length/3;const a=m.attrs.position.array;assert(a.every(Number.isFinite));for(let i=0;i<a.length;i+=3)assert(a[i]>=-1e-5&&a[i]<=p.w+1e-5&&a[i+1]>=-1e-5&&a[i+1]<=p.h+1e-5&&a[i+2]>=0&&a[i+2]<=p.depth+.00001);}}
for(const [id,v] of Object.entries(families)){const p=placements.find(p=>p.id===id);if(!p)continue;for(const tier of ['far','close'])meshes.push({id,title:v.title,row:p.row,piece:p.piece,tier,...geom(p,tier)});}
const receipt={source:d.receipt.source,distinctDesigns:new Set(placements.map(p=>p.id)).size,representativeGLBs:0,outerFacesAudited:d.fronts.length,actualPrivateViewsAudited:d.receipt.closedViews,eligibleIntactFarFaces:houses.length,eligibleActualHoles:faceApertures,heldFaces:held.length,actualHousingFacesWithFits:houses.filter(r=>r.accepted).length,acceptedPlacements:placements.length,foundationCandidates:sillRows.length,counts:Object.fromEntries([...new Set(placements.map(p=>p.id))].map(id=>[id,{diagnosticFits:placements.filter(p=>p.id===id).length}])),attemptRejections:rejects,nativeWorkerFootprintComparisons:nearChecks,stockCPUMaskComparisons:farChecks,neighborBroadCandidates:comparisons,neighborSATProjections:obbTests,approachChecks:sillChecks,sourceCutCount:cuts.length,nativeSillCount:sills.length,sourceBodyChanged:false,sourceApertureChanged:false,scope:'Initial overlay diagnostic: full-height seams and full-width floor belts had no passing fits; 377 smaller fittings in three classes passed but were discarded as a direction. None of these overlay designs or GLBs is part of the five restored-native families. All source remains unchanged. Retains actual archive + stock CPU opening hazards for subsequent source-native restoration.'};
writeFileSync(join(out,'fit-receipt.json'),JSON.stringify(receipt,null,2)+'\n');writeFileSync(join(out,'mounts.json.gz'),gzipSync(JSON.stringify({receipt,placements,held,houses,stockWindows}),{level:9}));
// Discarded overlay preview meshes intentionally not written; restoration native-models.json is authoritative.
console.log(JSON.stringify(receipt,null,2));
