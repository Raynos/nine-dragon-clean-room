import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {root} from './hooks.mjs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Cells}=await mod('src/page/cells.ts');
const {showsFar}=await mod('src/far/far.ts');
const {CellStream}=await mod('src/core/stream.ts');
const {cellOf}=await mod('src/core/space.ts');
const {toGeometry}=await mod('src/page/draw.ts');
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts');
const {builtCity}=await mod('src/page/city-file.ts');
const {undress}=await mod('src/zone/city/undress.ts');
const {hollows}=await mod('src/zone/city/bodies.ts');
const {unpackLand}=await mod('src/zone/city/land.ts');
const {cutRooms}=await mod('src/zone/city/cut.ts');
const {roomOfRow}=await mod('src/zone/city/cuts.ts');
const {EVERY}=await mod('src/zone/city/district.ts');
const {standing,thingsOf,KINDS,thing}=await mod('src/zone/city/roofs.ts');
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const compressed=readFileSync(process.argv[3]);
const releaseSHA256=createHash('sha256').update(compressed).digest('hex');
assert.equal(releaseSHA256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c');
const fileBytes=gunzipSync(compressed);
const city=isPacked(fileBytes)?unpackCity(new Uint8Array(fileBytes)):JSON.parse(fileBytes.toString());
undress(city);
city.raised=read('src/zone/city/land/878defec.raised.json');
const built=builtCity(city,read('pages/city/places.json')); hollows(built.geo.solids);
cutRooms(built.geo.solids,read('src/zone/city/cuts/878defec.json').map(roomOfRow));
const raw=read('src/zone/city/roofs/878defec.json'), roofs=standing(raw,EVERY), index=new Map(raw.map((row,i)=>[row,i]));
assert.equal(roofs.length,3277);
built.geo.solids.push(...thingsOf(roofs,city.palette));
const lb=readFileSync(join(root,'src/zone/city/land/878defec.land'));
const blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb;
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)));
const {TOWER,SILL,TOP,WIDE,face,ALL}=await mod('src/districts/new-tower/plan.ts');
const {CABINS}=await mod('src/zone/city/line-cabins.ts');
const {M}=await mod('src/metrics.ts');


const {joinMesh}=await mod('src/page/cells.ts');
const ring=[], others=[], rowSet=new Set();
for(const id of cells.ids) for(const b of cells.solid(id).boxes){
 const far=showsFar(b), dist=Math.hypot(b.x-120,b.z-140);
 if(!far||b.inside||b.hull||b.y+b.hy<250||b.y-b.hy>465)continue;
 if(b.of==="2700" && dist<60 && b.y>=250){ring.push(b);rowSet.add(b.nth);}
 else if(b.paint?.as>=64&&b.paint?.as<=79&&b.paint?.tint===115&&dist<55+Math.hypot(b.hx,b.hz))others.push(b);
}
const all=ring.concat(others), m=joinMesh(all,undefined,[0,0,0]);const g=toGeometry(m);
const pos=g.attributes.position,nrm=g.attributes.normal,tone=g.attributes.tone;
const selected=[],receipts={owner2700Samples:0,othersSamples:0,owner2700Rows:new Set(),othersRows:new Set(),outerFaces:0,otherFaceHits:0,ringRows:ring.length,otherCandidateBoxes:others.length};
const artGate=(p,n,k,tint)=>{const dx=p[0]-120,dz=p[2]-140,r=Math.hypot(dx,dz),norm=Math.hypot(...n);return k>=64&&k<=79&&tint===115&&Math.abs(n[1]/norm)<.5&&r>44.985&&r<45.26&&(n[0]*dx+n[2]*dz)/norm/Math.max(r,.01)>.985&&p[1]>259.52&&p[1]<464.98;};
for(let i=0;i<all.length;i++)for(let face=0;face<6;face++){
 const start=i*24+face*4;
 const P=Array.from({length:4},(_,k)=>[pos.getX(start+k),pos.getY(start+k),pos.getZ(start+k)]);
 const N=[nrm.getX(start),nrm.getY(start),nrm.getZ(start)];
 const T=Array.from({length:4},(_,k)=>[tone.getX(start+k),tone.getY(start+k),tone.getZ(start+k),tone.getW(start+k)].map(x=>Math.round(x*255)));
 const as=T[0][0]%128,tint=T[0][1];
 let hit=0;
 for(const u of [.01,.1,.25,.5,.75,.9,.99])for(const v of [.01,.1,.25,.5,.75,.9,.99]){
  const p=P[0].map((x,k)=>x*(1-u)*(1-v)+P[1][k]*u*(1-v)+P[2][k]*u*v+P[3][k]*(1-u)*v);
  if(artGate(p,N,as,tint)){hit++;if(i<ring.length)receipts.owner2700Samples++;else receipts.othersSamples++;}
 }
 if(hit&&i<ring.length){receipts.outerFaces++;receipts.owner2700Rows.add(all[i].nth);}
 if(hit&&i>=ring.length){receipts.otherFaceHits++;receipts.othersRows.add(all[i].nth);}
 if(i<ring.length)selected.push({row:all[i].nth,face,as,tint,tone:T,pos:P,n:N,gateSamples:hit});
}
const report={...receipts,owner2700Rows:[...receipts.owner2700Rows],othersRows:[...receipts.othersRows],sourceRingRows:rowSet.size,scope:'CPU sampled native stock far box faces; not live material binding, residency, shadows or passes. Ring-only previews omit environment.'};
console.log(JSON.stringify({...report,owner2700Rows:report.owner2700Rows.length},null,2));
assert.ok(report.outerFaces>400);assert.equal(report.othersSamples,0);
writeFileSync(process.argv[4],JSON.stringify({palette:city.palette,faces:selected,report}));
writeFileSync(process.argv[5],JSON.stringify(report,null,2)+'\n');
