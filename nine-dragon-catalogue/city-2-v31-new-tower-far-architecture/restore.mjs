import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {root} from './hooks.mjs';import {families,form} from './tower-forms.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await mod('src/look/parts/shape.ts');const {SCANS}=await mod('src/look/scans/scans.ts');
const d=JSON.parse(gunzipSync(readFileSync(process.argv[3]))),old=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),out=process.argv[5];
const equal=(a,b,e=.011)=>Math.abs(a-b)<e,rad=r=>Math.hypot(r.center[0]-120,r.center[2]-140),yaw=r=>2*Math.atan2(r.rot.y,r.rot.w)*180/Math.PI;
function design(r){if(r.far||!r.explicitNear||r.owner||r.piece||!r.row||r.hull||r.inside||Math.abs(r.rot.x)>1e-6||Math.abs(r.rot.z)>1e-6||rad(r)<41||rad(r)>47)return null;const [x,y,z]=r.half,a=r.paint?.as,cy=r.center[1];
 if(a===16&&equal(x,.55)&&equal(z,.75)&&y>75&&cy>335&&r.paint.tint===56)return '01-blade-rib';
 if(a===16&&equal(x,4.47)&&equal(y,.15)&&equal(z,.15)&&cy>=259.4&&cy<=465&&r.paint.tint===56)return '02-floor-course';
 if(a===16&&equal(x,4.48)&&equal(y,.60)&&equal(z,.50)&&cy>405&&cy<466&&r.paint.tint===56)return '03-capital';
 if(a===16&&equal(x,4.51)&&equal(y,.25)&&equal(z,2.25)&&equal(cy,244.7))return '04-foot-ledge';
 if(a===29&&equal(x,4.46)&&equal(y,.40)&&equal(z,.12)&&equal(cy,258.6))return '05-light-slit';
 return null;}
const originalRows=d.rows.filter(r=>design(r));assert.equal(originalRows.length,new Set(originalRows.map(r=>r.row)).size,'duplicate original source row');
const fm=new Map(d.fronts.map(v=>[v.front.id,v.front]));const proofs=old.houses;
const byFront=new Map(proofs.map(q=>[q.front,q]));const hazards=d.fronts.map(v=>({front:v.front,q:byFront.get(v.front.id)??{piece:v.piece,stockFarHazards:[]}}));
function transform(r,a){const A=yaw(r)*Math.PI/180,c=Math.cos(A),s=Math.sin(A);return [r.center[0]+a[0]*c+a[2]*s,r.center[1]+a[1],r.center[2]-a[0]*s+a[2]*c]}
function projection(r,f){const [hx,hy,hz]=r.half,pts=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>transform(r,[x*hx,y*hy,z*hz]))));const A=f.turn*Math.PI/180,c=Math.cos(A),s=Math.sin(A),dist=pts.map(p=>[(p[0]-f.at[0])*c-(p[2]-f.at[2])*s,p[1]-f.at[1],(p[0]-f.at[0])*s+(p[2]-f.at[2])*c]);const lo=[0,1,2].map(i=>Math.min(...dist.map(x=>x[i]))),hi=[0,1,2].map(i=>Math.max(...dist.map(x=>x[i])));if(hi[2]<-.03||lo[2]>1.3||hi[0]<0||lo[0]>f.wide||hi[1]<0||lo[1]>f.high)return null;return [lo[0],lo[1],hi[0],hi[1]]}
const ov=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>.015&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>.015;
// Existing long ribs are split only at measured worker aperture projections. Each
// accepted segment inherits the exact source row and remains in its original envelope.
const splitStats={sourceRibs:0,sourceRibsWithSegments:0,ribSegments:0,excludedShortSegments:0};
const srcs=[];
for(const r of originalRows){
 const id=design(r);if(id!=='01-blade-rib'){srcs.push({...r,designId:id,originCenter:r.center,originHalf:r.half});continue;}
 splitStats.sourceRibs++; const cuts=[];
 for(const {front:f,q} of hazards){
  const rect=projection(r,f);if(!rect)continue;
  for(const b of f.bays.filter(b=>b.hole)){const h=b.hole,q=[b.x+h.x,b.y+h.y,b.x+h.x+h.wide,b.y+h.y+h.high];if(ov(rect,q))cuts.push([Math.max(-r.half[1],f.at[1]+q[1]-r.center[1]-.05),Math.min(r.half[1],f.at[1]+q[3]-r.center[1]+.05)]);}
 }
 const intervals=[...cuts].sort((a,b)=>a[0]-b[0]);let y=-r.half[1],segments=[];
 for(const [a,b] of intervals){if(a>y)segments.push([y,a]);y=Math.max(y,b);}if(y<r.half[1])segments.push([y,r.half[1]]);
 let k=0;for(const [a,b] of segments){if(b-a<1.15){splitStats.excludedShortSegments++;continue;}srcs.push({...r,center:[r.center[0],r.center[1]+(a+b)/2,r.center[2]],half:[r.half[0],(b-a)/2,r.half[2]],designId:id,originCenter:r.center,originHalf:r.half,segment:k++});}
 if(k)splitStats.sourceRibsWithSegments++;splitStats.ribSegments+=k;
}
const cOf=r=>{const c=d.palette[r.paint.tint]??0x9b9489;return [16,8,0].map(k=>Math.max(.04,Math.min(.8,(((c>>k)&255)/255)**2*1.2)))}
const G=s=>{const g=s.build();return {index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,{stride:v.itemSize,array:Array.from(v.array)}]))}}
const counts={},selected=[],held=[],native=[],whole=new Shape(),nearFaces=new Set();let apertureChecks=0,maskChecks=0,maxOutside=0,degenerate=0;
for(const r of srcs){const id=r.designId,color=cOf(r),c=counts[id]??{candidates:0,accepted:0,heldActualOpenings:0,paintMaskCrossings:0,farTriangles:0,phoneTriangles:0,stockNativeNearTriangles:0};counts[id]=c;c.candidates++;
 let actual=0,far=0,faces=[];
 for(const {front:f,q} of hazards){if(Math.abs(r.center[1]-(f.at[1]+f.high/2))>r.half[1]+f.high/2+.02)continue;
  const rect=projection(r,f);if(!rect)continue;
  const holes=f.bays.filter(b=>b.hole).map(b=>[b.x+b.hole.x,b.y+b.hole.y,b.x+b.hole.x+b.hole.wide,b.y+b.hole.y+b.hole.high]);apertureChecks+=holes.length;maskChecks+=q.stockFarHazards.length;
  const a=holes.filter(b=>ov(rect,b)).length,b=q.stockFarHazards.filter(h=>ov(rect,h)).length;actual+=a;far+=b;if(a||b)faces.push({piece:q.piece,front:f.id,actual:a,nominalPaintMask:b,projection:rect});
 }
 // Conservatively withhold near structural forms that overlap a true existing archive hole.
 // The remaining source near forms may occlude nominal painted far fixture masks;
 // report that explicitly, not as a new physical aperture loss.
 if(actual){c.heldActualOpenings++;held.push({id,row:r.row,cell:r.cell,reason:'native original near shape projects over actual worker aperture; no candidate',actual,far,faces:faces.filter(f=>f.actual)});continue;}
 if(far)c.paintMaskCrossings++;
 const m={strictNominalPaintClear:far===0,id,row:r.row,cell:r.cell,center:r.center,half:r.half,rot:r.rot,turn:yaw(r),paint:r.paint,originalCenter:r.originCenter,originalHalf:r.originHalf,segment:r.segment??null,color,near:true,farStock:false,actualOpeningOverlap:0,paintMaskCrossings:far,fronts:faces};selected.push(m);c.accepted++;c.stockNativeNearTriangles+=12;
 for(const tier of ['far','phone']){const s=new Shape();form(s,id,r.half,color,tier);const g=G(s),a=g.attrs.position.array,ix=g.index;assert(a.every(Number.isFinite)&&ix.every(i=>i>=0&&i<a.length/3));for(let i=0;i<a.length;i++)maxOutside=Math.max(maxOutside,Math.abs(a[i])-r.half[i%3]);for(let i=0;i<ix.length;i+=3){const [a0,b0,c0]=ix.slice(i,i+3).map(j=>a.slice(3*j,3*j+3)),u=b0.map((v,k)=>v-a0[k]),v=c0.map((v,k)=>v-a0[k]);if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-9)degenerate++}assert.equal(degenerate,0);m[tier+'VertexCount']=a.length/3;m[tier+'TriangleCount']=g.index.length/3;c[tier+'Triangles']+=g.index.length/3; if(!native.some(x=>x.id===id&&x.tier===tier))native.push({id,title:families[id],tier,row:r.row,...g});}
 whole.at(r.center,yaw(r),()=>form(whole,id,r.half,color,'far'));
}
assert(maxOutside<.00002);assert(Object.keys(counts).length===5);for(const row of selected){assert(Math.abs(row.center[1]-row.originalCenter[1])+row.half[1]<=row.originalHalf[1]+1e-7)}
for(const [id,c] of Object.entries(counts)){c.acceptedOriginalRows=new Set(selected.filter(p=>p.id===id).map(p=>p.row)).size;c.stockNativeNearTriangles=c.acceptedOriginalRows*12;c.strictClearSegments=selected.filter(p=>p.id===id&&p.strictNominalPaintClear).length;}
const receipt={source:d.receipt.source,releaseSHA256:d.receipt.releaseSHA256,originalOuterHousingFacesAudited:d.receipt.outerFaces,originalClosedViewsAudited:d.receipt.closedViews,nativeNearOnlySourceCandidates:originalRows.length,nativeCandidateSegments:srcs.length,splitStats,acceptedOriginalRows:new Set(selected.map(r=>r.row)).size,accepted: selected.length,strictClearSegments:selected.filter(p=>p.strictNominalPaintClear).length,nominalPaintConditional:selected.filter(p=>!p.strictNominalPaintClear).length,held:held.length,counts,distinctDesigns:Object.values(counts).filter(x=>x.accepted).length,representativeGLBs:native.length,originalStockFarTriangles:0,newFarTriangles:Object.values(counts).reduce((n,x)=>n+x.farTriangles,0),phoneTriangles:Object.values(counts).reduce((n,x)=>n+x.phoneTriangles,0),maxOriginalEnvelopeOverrunM:maxOutside,degenerate,apertureProjectionChecks:apertureChecks,paintMaskProjectionChecks:maskChecks,nativeOriginalSourceSolidsChanged:false,sourceAperturesChanged:false,scope:'Existing drawn near-only structural architecture; exact current original row, native bounds, existing source physical geometry retained. Render proxy only. Stock far nominal painted mask overlap reported separately. No live shader, game integration, lighting/state or cost certification.'};
console.log(JSON.stringify(receipt,null,2));
writeFileSync(join(out,'restoration-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
writeFileSync(join(out,'restoration-mounts.json.gz'),gzipSync(JSON.stringify({receipt,selected,held,stockWindows:old.stockWindows}),{level:9}));
writeFileSync(join(out,'native-models.json'),JSON.stringify({scans:SCANS.map(({id,mean})=>({id,mean})),native}));
writeFileSync(join(out,'far-native-shape.json.gz'),gzipSync(JSON.stringify(G(whole)),{level:9}));
