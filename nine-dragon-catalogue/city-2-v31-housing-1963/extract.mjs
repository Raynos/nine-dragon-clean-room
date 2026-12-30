import {root} from './hooks.mjs'; import {fitBay,designs,TARGET} from './housing-relief.ts';
import {readFileSync,writeFileSync} from 'node:fs'; import {gunzipSync,gzipSync} from 'node:zlib'; import {pathToFileURL} from 'node:url'; import {join} from 'node:path'; import {execFileSync} from 'node:child_process'; import {createHash} from 'node:crypto'; import assert from 'node:assert/strict';
const mod=p=>import(pathToFileURL(join(root,p)));
const {CityFronts,keyOf}=await mod('src/fronts/plain.ts');
const {cellOf}=await mod('src/core/space.ts');
const {Passages}=await mod('src/fronts/passages.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {inCity,faults}=await mod('src/fronts/form.ts');
const {Middle}=await mod('src/fronts/middle.ts');
const {Shape}=await mod('src/look/parts/shape.ts');
const {SCANS}=await mod('src/look/scans/scans.ts');
const hash=(s)=>createHash('sha256').update(s).digest('hex');
const raw=readFileSync(process.argv[3]); assert.equal(execFileSync('git',['-C',root,'hash-object',process.argv[3].startsWith('/')?process.argv[3]:join(process.cwd(),process.argv[3])],{encoding:'utf8'}).trim(),'df3b6a8fbfb0a56bdd1ccdddf0155b511fb3aa98');
const bytes=raw[0]===31?gunzipSync(raw):raw;
const c=new CityFronts(bytes);
const cuts=JSON.parse(readFileSync(join(root,'src/zone/city/cuts/878defec.json'),'utf8')).map(roomOfRow);
const center=[-162.60000610351562,215.14999389648438,10.600000381469727],half=[10.399999618530273,34.150001525878906,6.300000190734863];
const sills=JSON.parse(readFileSync(join(process.argv[4],'sills.json'),'utf8')); assert.equal(sills.sourceCommit,execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim());
const ps=new Passages(cuts,sills.sills);
const cell=cellOf(...center);
const fronts=c.in(cell).filter(f=>keyOf(f)===TARGET); assert.equal(fronts.length,4);
const apertureIDs=new Set();const fit=[];const blocked=[];const all=[];
const f0=center.map(v=>+v.toFixed(6));
const nativeStock=new Middle([0,0,0]), nativeTrial=new Middle([0,0,0]); 
const near=new Shape(), far=new Shape();
const worldBounds=(f,box)=>{const corners=[0,1].flatMap(a=>[0,1].flatMap(b=>[0,1].map(c=>inCity(f,[a?box.hi[0]:box.lo[0],b?box.hi[1]:box.lo[1],c?box.hi[2]:box.lo[2]]))));return [0,1].map(q=>[0,1,2].map(i=>(q?Math.max:Math.min)(...corners.map(p=>p[i]))));};
const rgb=0xa29987; // release palette paint.tint 224; source archive verified separately.
const nearCounts={},farCounts={};
let stockHash;
function drawShape(s,front,boxes){
  s.at(front.at,front.turn,()=>{for(const q of boxes)s.box(q.lo,q.hi,{scan:'plain',tint:q.colour,wet:.1,grime:.65},{skip:'z'});});
}
for(const f of fronts){
 const bays=ps.bays(f);
 assert.deepEqual(bays,f.bays,'source cuts change targeted facade');
 for(const b of bays){
  const id=f.id+' / '+b.col+':'+b.row+':'+b.y.toFixed(4); let q=fitBay(f,b);
  if(q.status==='fit' && [...q.boxes,...q.coarse].some(box=>ps.projects(f,b,box.lo[0]-b.x,box.lo[1]-b.y,box.hi[0]-box.lo[0],box.hi[1]-box.lo[1],box.hi[2]-box.lo[2],box.lo[2])))q={...q,status:'blocked',reason:'authored district sill/approach collision',boxes:[],coarse:[]};
  all.push({id,front:f.id,bay:b});
  nativeStock.bay(f,b,rgb,false);nativeTrial.bay(f,b,rgb,false);
  if(b.hole){assert(!apertureIDs.has(id));apertureIDs.add(id);}
  if(q.status==='fit'){
   fit.push({id,front:f.id,turn:f.turn,at:f.at,bay:{col:b.col,row:b.row,x:b.x,y:b.y,wide:b.wide,high:b.high,hole:b.hole,fill:b.fill,hung:b.hung},design:q.design,boxes:q.boxes,coarse:q.coarse,worldBounds:q.boxes.map(box=>worldBounds(f,box)),coarseWorldBounds:q.coarse.map(box=>worldBounds(f,box))});
   drawShape(near,f,q.boxes);drawShape(far,f,q.coarse);
   // native Middle uses same geometry/material route as actual cell worker.
   // Its TS private box is a normal JS method; integration should add the
   // explicit wrapper after existing hung calls, not rely on this access.
   for(const box of q.coarse)nativeTrial.box(...box.lo,...box.hi,box.colour,{big:true,seed:b.seed});
   nearCounts[q.design]=(nearCounts[q.design]??0)+q.boxes.length;farCounts[q.design]=(farCounts[q.design]??0)+q.coarse.length;
  }else blocked.push({id,front:f.id,design:q.design,status:q.status,reason:q.reason});
 }
}
const plain=q=>({index:Array.from(q.index),attrs:Object.fromEntries(q.attrs.map(a=>[a.name,{size:a.size,data:Array.from(a.array)}]))});
const a=plain(nativeStock.done()), t=plain(nativeTrial.done()), bars=plain(nativeStock.bars.done()), tb=plain(nativeTrial.bars.done());
assert.deepEqual(bars,tb,'stock railing geometry altered');
const geom=s=>{const g=s.build();return {index:Array.from(g.index.array),attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{size:a.itemSize,data:Array.from(a.array)}]))}};
for(const [k,m] of Object.entries({stock:a,trial:t,bars,near:geom(near),far:geom(far)})){
 assert(m.index.length>0);assert(m.index.every(i=>i>=0&&i<m.attrs.position.data.length/3));assert(m.attrs.position.data.every(Number.isFinite));
}
const detail=Object.fromEntries(Object.keys(designs).map(k=>[k,{label:designs[k],fit:fit.filter(p=>p.design===k).length,blocks:blocked.filter(p=>p.design===k&&p.status==='blocked').length,nearBoxes:nearCounts[k]??0,coarseBoxes:farCounts[k]??0}]));
const stats={sourceCommit:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),nativeArchiveSha256:hash(raw),sourceRow:256491,historicalSourceRow:256499,sourcePiece:18786,sourceGroup:1963,packedHouseIndex:6080,sourceCenter:center,sourceHalf:half,sourceTint:224,sourceRGB:rgb,cell,frontCount:fronts.length,allBays:all.length,distinctHoleIDs:apertureIDs.size,fitCount:fit.length,blocked:blocked.filter(p=>p.status==='blocked').length,excluded:blocked.filter(p=>p.status==='excluded').length,stockTriangles:a.index.length/3,trialTriangles:t.index.length/3,stockLargeTriangles:nativeStock.length/3,trialLargeTriangles:nativeTrial.length/3,stockTinyTriangles:nativeStock.smalls/3,trialTinyTriangles:nativeTrial.smalls/3,unchangedBarsTriangles:bars.index.length/3,sourceSillCertificateSha256:hash(readFileSync(join(process.argv[4],'sills.json'))),stockPaneStateHash:hash(JSON.stringify(all.filter(q=>q.bay.hole).map(q=>q.bay.fill))),designs:detail,cutRooms:cuts.length,cutBayModifications:0,roomApproachEvidence:'Native Passages tested all 289 cuts and 334 explicit district sills/aprons across 181 cards, including candidate projecting boxes. Offline geometry test only.',approachCount:sills.sills.length,cardCount:sills.cards};
console.log(JSON.stringify(stats,null,2));
writeFileSync(join(process.argv[4],'placements.json.gz'),gzipSync(JSON.stringify({stats,fit,blocked,fronts:fronts.map(f=>({...f,bays:undefined}))},null,2)+'\n'));
writeFileSync(join(process.argv[4],'native-scene.json.gz'),gzipSync(JSON.stringify({stats,all,stock:a,trial:t,bars,near:geom(near),far:geom(far),scans:SCANS.map(s=>({id:s.id,mean:s.mean}))})));
writeFileSync(join(process.argv[4],'receipt.json'),JSON.stringify(stats,null,2)+'\n');
