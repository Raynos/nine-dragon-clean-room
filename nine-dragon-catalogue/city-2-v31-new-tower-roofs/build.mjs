import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {root} from './hooks.mjs';
import {makeRoofModels} from './roof-models.mjs';
const from=p=>import(pathToFileURL(join(root,p)).href);
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {Shape}=await from('src/look/parts/shape.ts');
const {turned}=await from('src/look/things/make.ts');
const {KINDS,BARREL,TIN,WALL,CLOTH,TILE,of,standing,thingsOf}=await from('src/zone/city/roofs.ts');
const {things}=await from('src/zone/city/roof-shapes.ts');
const {EVERY}=await from('src/zone/city/district.ts');
const {showsFar}=await from('src/far/far.ts');
const {joinMesh}=await from('src/page/cells.ts');
const {isPacked,unpackCity}=await from('src/page/city-pack.ts');
const {builtCity}=await from('src/page/city-file.ts');
const {undress}=await from('src/zone/city/undress.ts');
const {hollows}=await from('src/zone/city/bodies.ts');
const {cutRooms}=await from('src/zone/city/cut.ts');
const {roomOfRow}=await from('src/zone/city/cuts.ts');
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const out=process.argv[4], currentPath=process.argv[5], admission=process.argv[6] ? JSON.parse(readFileSync(process.argv[6],'utf8')) : null; mkdirSync(out,{recursive:true});
const current=JSON.parse(readFileSync(currentPath,'utf8'));
const raw=read('src/zone/city/roofs/878defec.json'), live=standing(raw,EVERY), liveCur=standing(current,EVERY);
const model=makeRoofModels({Shape,turned,KINDS,BARREL,TIN,WALL,CLOTH,TILE,of});
const b=a=>Array.from(a);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const mins=(g)=>{g.computeBoundingBox();return [g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]};
const fromShape=g=>{
 const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.aTint.array,s=g.attributes.aSurf.array;
 const N=g.attributes.position.count;
 assert.equal(n.length,N*g.attributes.normal.itemSize);assert.equal(c.length,N*4);assert.equal(s.length,N*4);
 // Shape normal is signed normalized byte in the native asset format.
 const norm=[];for(let j=0;j<N;j++){
   const i=j*g.attributes.normal.itemSize,v=[n[i],n[i+1],n[i+2]], l=Math.hypot(...v)||1;norm.push(v[0]/l,v[1]/l,v[2]/l);
 }
 const color=[];for(let i=0;i<c.length;i+=4)color.push(Math.min(1,c[i]/127.5),Math.min(1,c[i+1]/127.5),Math.min(1,c[i+2]/127.5),1);
 const index=b(g.index.array);assert(index.every(i=>i>=0&&i<N));assert(b(p).every(Number.isFinite));assert.equal(index.length%3,0);
 return {pos:b(p),norm,color,index,surf:b(s),wet:b(c).filter((_,i)=>i%4===3),bounds:mins(g)};
};
const ids=[641,648,649,656,657,658,668,1766,680];
const chosen=ids.map(i=>raw[i]);
for(const r of chosen){assert(live.includes(r));assert(current.some(q=>JSON.stringify(q)===JSON.stringify(r)));assert(liveCur.some(q=>JSON.stringify(q)===JSON.stringify(r)));}
const seenKinds=new Set(), reports=[], assets=[];
for (const row of chosen) {
 const kind=KINDS[row[0]].name, localRow=[row[0],0,0,0,0,row[5],...(row.slice(6))], candidate=model.local(row[0],row[5]), near=things([localRow]);
 const data=fromShape(candidate), nearB=mins(near);
 // Render envelope is no larger than native close model plus tolerance for the
 // stock coarse collision boxes. The original actual solid is never altered.
 const coarse=thingsOf([localRow],undefined), coarseMesh=joinMesh(coarse,undefined,[0,0,0]), cb=new THREE.Box3();
 const p=coarseMesh.pos;for(let i=0;i<p.length;i+=3)cb.expandByPoint(new THREE.Vector3(p[i],p[i+1],p[i+2]));
 const low=[...nearB[0]].map((x,i)=>Math.min(x,cb.min.getComponent(i))),high=[...nearB[1]].map((x,i)=>Math.max(x,cb.max.getComponent(i)));
 const overhang=Math.max(0,...low.map((x,i)=>x-data.bounds[0][i]),...high.map((x,i)=>data.bounds[1][i]-x));
 const maxDelta=[low,high];
 assert(overhang<1e-6,kind+' envelope '+overhang+' '+JSON.stringify({data:data.bounds,maxDelta}));
 const report={kind,sourceIndex:raw.indexOf(row),currentIndex:current.findIndex(q=>JSON.stringify(q)===JSON.stringify(row)),row,localBounds:data.bounds,nativeNearBounds:nearB,nativeCoarseBounds:[cb.min.toArray(),cb.max.toArray()],combinedEnvelope:[low,high],envelopeOverhangM:overhang,stockCoarseTriangles:p.length/6,stockNearTriangles:near.index.count/3,modelTriangles:candidate.index.count/3,candidateHash:hash(data)};
 reports.push(report);
 if(!seenKinds.has(kind)) {
   seenKinds.add(kind);const name=kind.replaceAll(' ','-');
   writeFileSync(join(out,name+'.json'),JSON.stringify(data));assets.push({design:kind,file:name+'.glb',authoredSeed:row[5],sourceIndex:raw.indexOf(row),currentIndex:report.currentIndex,triangles:report.modelTriangles,localBounds:report.localBounds});
 }
 near.dispose();candidate.dispose();
}
assert.equal(seenKinds.size,5);
const bytes=gunzipSync(readFileSync(process.argv[3])), city=isPacked(bytes)?unpackCity(new Uint8Array(bytes)):JSON.parse(bytes.toString());
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids);cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const region={x:[75,117],y:[450,480],z:[98,146]}, origin=[94,465,127];
const centerIn=(s)=>s.x>=region.x[0]-s.hx&&s.x<=region.x[1]+s.hx&&s.y>=region.y[0]-s.hy&&s.y<=region.y[1]+s.hy&&s.z>=region.z[0]-s.hz&&s.z<=region.z[1]+s.hz;
const base=built.geo.solids.filter(s=>centerIn(s)&&!s.hollow&&showsFar(s));
const roofRows=admission?.regionalRows??liveCur.filter(r=>r[1]>=region.x[0]&&r[1]<=region.x[1]&&r[2]>=region.y[0]&&r[2]<=region.y[1]&&r[3]>=region.z[0]&&r[3]<=region.z[1]);
if(admission)assert(admission.allTargetsAdmitted);
const mapping=new Map(roofRows.map(r=>[JSON.stringify(r),r]));
const chosenCur=chosen.map(r=>mapping.get(JSON.stringify(r)));
assert(chosenCur.every(Boolean));
const stockAll=thingsOf(roofRows,city.palette).filter(s=>showsFar(s));
const selected=new Set(chosenCur);
const unchanged=thingsOf(roofRows.filter(r=>!selected.has(r)),city.palette).filter(s=>showsFar(s));
function coarseData(solids){
   const g=joinMesh(solids,undefined,origin),pos=b(g.pos),norm=[],color=[],surf=[],wet=[];
   // A subcentimetre draw epsilon for exactly coplanar intersecting native boxes
   // avoids Cycles self-occlusion artifacts (native game uses rasterization).
   // Same value for a box in both matched preview arms; never applied to GLBs
   // or collision or source receipts. No meaningful screen/fit displacement.
   for(let k=0;k<solids.length;k++) {
    const o=solids[k], key=hash([o.x,o.y,o.z,o.hx,o.hy,o.hz,o.rot,o.hull]),dy=(parseInt(key.slice(0,6),16)%97)/97*.008;
    for(let i=0;i<24;i++)pos[k*72+i*3+1]+=dy;
   }
   for(let i=0;i<g.nrm.length;i+=4){const v=b(g.nrm.slice(i,i+3)),l=Math.hypot(...v)||1;norm.push(...v.map(x=>x/l));const pi=i/4*3;let h=city.palette[g.paint?.[pi]??0]??0x8b8781;const mat=g.nrm[i+3]&127;let c=[h>>16&255,h>>8&255,h&255].map(v=>(v/255)**2*.86);if(!g.paint || mat<16)c=[.30,.28,.24];color.push(...c,1); const metal=mat===19||mat===38?.2:0;surf.push(255,100,0,Math.round(metal*255));wet.push(metal?.3*255:17);}
   return {pos,norm,color,index:b(g.idx),surf,wet};
}
const sg=new Shape();for(const r of chosenCur) {const [,x,y,z,turn,no,...other]=r;model.draw(sg,[r[0],x-origin[0],y-origin[1],z-origin[2],turn,no,...other]);}
writeFileSync(join(out,'context.json'),JSON.stringify(coarseData(base)));
writeFileSync(join(out,'stock.json'),JSON.stringify(coarseData(stockAll)));
writeFileSync(join(out,'unchanged.json'),JSON.stringify(coarseData(unchanged)));
writeFileSync(join(out,'upgrades.json'),JSON.stringify(fromShape(sg.build())));
const footholds=chosenCur.map(r=>{
 const [,x,y,z]=r, possible=base.filter(s=>Math.abs(s.y+s.hy-y)<.35&&Math.abs(s.x-x)<Math.hypot(s.hx,s.hz)&&Math.abs(s.z-z)<Math.hypot(s.hx,s.hz)).map(s=>({of:s.of,piece:s.piece,xyz:[s.x,s.y,s.z],half:[s.hx,s.hy,s.hz]}));
 return {row:current.findIndex(q=>JSON.stringify(q)===JSON.stringify(r)),possible:possible.slice(0,5)};
});
console.log('Context',base.length,stockAll.length,unchanged.length,'selected',chosenCur.length,'roof anchor proofs',JSON.stringify(footholds));
const receipt={sourcePin:'049726043ac62e634b1e81867733ae8253763554',currentRowsAt:'04354e3fa60338ec7eea738f8dc48cedbb977d62',geometrySourcePin:city.city.city,sourceDataSha256:createHash('sha256').update(readFileSync(process.argv[3])).digest('hex'),currentRoofRowsSha256:createHash('sha256').update(readFileSync(currentPath)).digest('hex'),scope:'Art-only candidate mid-distance asset group. Original native geometry/collision unchanged. Current exact rows matched by tuple; '+(admission?'current exact card admission verified for target and region.':'source pin card exclusions used.')+' Not live renderer or game integration.',assets,reports,context:{region,origin,baseSolids:base.length,stockRoofRows:roofRows.length,selectedInstances:chosenCur.length,stockRoofTriangles:stockAll.length*12,unchangedRoofTriangles:unchanged.length*12,upgradedRoofTriangles:unchanged.length*12+sg.triangles,owners:[...new Set(base.map(s=>s.of))],footholds},currentRows:current.length};
if(admission?.activeByKind){
 const families=['tank','tanks','hut','two huts','pavilion'];
 const potential=Object.fromEntries(families.map(k=>[k,admission.activeByKind[k]]));
 receipt.validatedCounts={distinctModelDesigns:assets.length,standaloneGLBs:assets.length,selectedCurrentAdmittedExistingPlacements:reports.length,potentialReuseExistingRowsByFamily:potential,potentialReuseCountNotTested:Object.values(potential).reduce((a,b)=>a+b,0),selectedStockNativeNearTriangles:reports.reduce((a,b)=>a+b.stockNearTriangles,0),selectedCandidateTriangles:reports.reduce((a,b)=>a+b.modelTriangles,0),selectedMaximumAABBOverhangM:Math.max(...reports.map(x=>x.envelopeOverhangM)),sourceAndDestinationCardVerification:admission.targets.length};
}
writeFileSync(join(out,'catalogue.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(assets,null,2));
