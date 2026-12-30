import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {root} from './hooks.mjs';
import {makeHangingModels} from './hanging-models.mjs';
const from=p=>import(pathToFileURL(join(root,p)));
const {Shape}=await from('src/look/parts/shape.ts');
const {house,luck}=await from('src/districts/hanging-village/houses.ts');
const model=makeHangingModels({Shape,luck});
const out=process.argv[4], current=process.argv[5];
const e=JSON.parse(readFileSync(process.argv[3],'utf8'));
const hs=e.hs, orig=e.origin;
const a=x=>Array.from(x),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const mins=g=>{g.computeBoundingBox();return [g.boundingBox.min.toArray(),g.boundingBox.max.toArray()]};
const data=g=>{
 const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.aTint.array,s=g.attributes.aSurf.array,N=g.attributes.position.count;
 const norm=[],color=[];for(let j=0;j<N;j++){const k=j*g.attributes.normal.itemSize,v=[n[k],n[k+1],n[k+2]],l=Math.hypot(...v)||1;norm.push(...v.map(x=>x/l));color.push(Math.min(1,c[j*4]/127.5),Math.min(1,c[j*4+1]/127.5),Math.min(1,c[j*4+2]/127.5),1);}
 const index=a(g.index.array);assert(index.every(i=>i>=0&&i<N));assert(a(p).every(Number.isFinite));assert.equal(index.length%3,0);
 return {pos:a(p),norm,color,index,surf:a(s),wet:a(c).filter((_,i)=>i%4===3),bounds:mins(g)};
};
const git=(dir,...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',maxBuffer:20*1024*1024}).trim();
const paths=['src/districts/hanging-village/where.ts','src/districts/hanging-village/second.ts','src/districts/hanging-village/houses.ts','src/districts/hanging-village/card.ts','src/districts/hanging-village/shapes.ts','src/districts/hanging-village/look.ts','src/districts/hanging-village/cliff.json','src/far/far.ts','src/zone/city/stream.ts','src/zone/city/land/878defec.raised.json','src/zone/city/cuts/878defec.json','src/page/cells.ts','src/zone/city/undress.ts','src/zone/city/bodies.ts'];
const checked=paths.map(p=>{ const A=git(root,'rev-parse','HEAD:'+p), B=git(current,'rev-parse','HEAD:'+p);return {path:p,sourceBlob:A,currentBlob:B,same:A===B}; });
const reports=[], assets=[];
const representatives={'timber-aperture-shell':'v63','split-tin-roof-crown':'v33','gallery-edge-joists':'b0h0','long-suspension-cradle':'v63','short-suspension-bracket':'b0h0'};
const combined=new Shape(),farCombined=new Shape();
for(const h of hs){
 const local={...h,x:0,z:0,turn:0,y:0}, near=new Shape();house(near,local,true);
 const native=data(near.build()), nearB=native.bounds;
 const q=e.match.find(m=>m.id===h.id);assert(q);
 const localReports=[];
 for(const group of Object.keys(model.groups)){
   const long=h.foot>3;if(group==='long-suspension-cradle'&&!long||group==='short-suspension-bracket'&&long)continue;
   const g=model.local(local,group),d=data(g);let over=Math.max(0,...nearB[0].map((x,i)=>x-d.bounds[0][i]),...nearB[1].map((x,i)=>d.bounds[1][i]-x));
   assert(over<.01,h.id+' '+group+' '+over+' near '+JSON.stringify(nearB)+' new '+JSON.stringify(d.bounds));
   const item={group,triangles:d.index.length/3,bounds:d.bounds,nativeNearEnvelopeOverhangM:over,sha256:hash(d)};
   const fd=data(model.local(local,group,true));const fover=Math.max(0,...nearB[0].map((x,i)=>x-fd.bounds[0][i]),...nearB[1].map((x,i)=>fd.bounds[1][i]-x));
   assert(fover<.01,h.id+' '+group+' far envelope '+fover);
   item.farTriangles=fd.index.length/3;item.farBounds=fd.bounds;item.farOverhangM=fover;item.farSha256=hash(fd);
   localReports.push(item);
   if(representatives[group]===h.id){writeFileSync(join(out,group+'.json'),JSON.stringify(d));writeFileSync(join(out,group+'-far.json'),JSON.stringify(fd));assets.push({design:group,file:group+'.glb',representative:h.id,authoredHouse:local,triangles:item.triangles,localBounds:d.bounds,farFile:group+'-far.glb',farTriangles:item.farTriangles,farBounds:fd.bounds});}
 }
 model.draw(combined,{...h,x:h.x-orig[0],y:h.y-orig[1],z:h.z-orig[2]});
 model.draw(farCombined,{...h,x:h.x-orig[0],y:h.y-orig[1],z:h.z-orig[2]},true);
 reports.push({house:h,owner:q.owner,floorRow:q.floorRow,exactPackedRows:q.rows.map(r=>({row:r.row,center:r.center,half:r.half,rot:r.rot,paint:r.paint,cover:r.cover,cell:r.cell,desktopFar:r.far,phoneFar:r.phoneFar,room:r.room,was:r.was})),nearNativeTriangles:native.index.length/3,nearNativeEnvelope:nearB,doorWindowApertures:model.holes(h),groups:localReports});
}
assert.equal(assets.length,5);writeFileSync(join(out,'candidate.json'),JSON.stringify(data(combined.build())));
writeFileSync(join(out,'far-candidate.json'),JSON.stringify(data(farCombined.build())));
writeFileSync(join(out,'stock.json'),JSON.stringify(e.mesh));
const cliff=JSON.parse(git(root,'show','HEAD:src/districts/hanging-village/cliff.json'));
const C=new Shape();
const at=(y,z)=>{const {y:[y0,dy],z:[z0,dz],x}=cliff,a=Math.min(x.length-1.001,Math.max(0,(y-y0)/dy)),b=Math.min(x[0].length-1.001,Math.max(0,(z-z0)/dz)),i=Math.floor(a),j=Math.floor(b),t=a-i,u=b-j;
 const p=(x[i][j]*(1-u)+x[i][j+1]*u)*(1-t)+(x[i+1][j]*(1-u)+x[i+1][j+1]*u)*t;
 return [p-orig[0],y-orig[1],z-orig[2]];
};
for(let y=324;y<366;y++)for(let z=-172;z<-88;z++){
 const v=.85+.12*luck('cliff-model',y*131+z), tint=[.24*v,.23*v,.2*v];
 C.quad(at(y,z),at(y+1,z),at(y+1,z+1),at(y,z+1),{scan:'plain',tint,grime:.6});
}
writeFileSync(join(out,'context.json'),JSON.stringify(data(C.build())));
const recipe=reports.map(r=>r.groups.reduce((sum,x)=>sum+x.triangles,0));
const stockRows=reports.flatMap(r=>r.exactPackedRows);
const receipt={sourcePin:git(root,'rev-parse','HEAD'),currentSource:git(current,'rev-parse','HEAD'),releaseSha256:'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c',sourceCompatibility:checked,sourcePlanRanks:[8,49],sourceRefs:['src/districts/hanging-village/where.ts: HOUSES, topOf','src/districts/hanging-village/second.ts: SECOND','src/districts/hanging-village/houses.ts: house, under, roofLid, galleryRail','src/districts/hanging-village/card.ts: covers, gone, unpainted','src/zone/city/stream.ts: CityGround far make / bareIn and changing','src/far/far.ts: showsFar (desktop 0.12m half, phone 0.3m)'],origin:orig,assets,reports,counts:{assetFamilies:assets.length,glbRepresentatives:assets.length*2,farVariants:assets.length,measuredExistingHouseAddresses:reports.length,apertureVisuals:reports.reduce((sum,r)=>sum+r.doorWindowApertures.length,0),existingDesktopFarRows:stockRows.filter(r=>r.desktopFar).length,existingPhoneFarRows:stockRows.filter(r=>r.phoneFar).length,rowsWithNativeHangingVillageFullCover:stockRows.filter(r=>r.cover>=0).length,rowsWithoutCover:stockRows.filter(r=>r.cover<0).length,uniqueSourceRowIds:new Set(stockRows.map(r=>r.row)).size,totalCandidateTriangles:recipe.reduce((s,x)=>s+x,0),farCandidateTriangles:reports.reduce((sum,r)=>sum+r.groups.reduce((x,g)=>x+g.farTriangles,0),0),originalFarTriangles:e.mesh.index.length/3,totalNativeNearTriangles:reports.reduce((s,r)=>s+r.nearNativeTriangles,0),maximumOverhangM:Math.max(...reports.flatMap(r=>r.groups.map(g=>g.nativeNearEnvelopeOverhangM)))}};
writeFileSync(join(out,'catalogue.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt.counts);
