import {cells,city,nativeInfo,mod,showsFar,currentHashes,gitRead} from './native-current.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [out,...names]=process.argv.slice(4);const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const allCams=JSON.parse(readFileSync(join(out,'current-cameras.json'))).rows,buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const receipts=[],physical=new Map();
for(const name of names){if(global.gc)global.gc();const data=JSON.parse(gunzipSync(readFileSync(join(out,name+'.json.gz'))));assert(data.nativeInfo.source===nativeInfo.source);const c=allCams.find(x=>x.id.replace('/','-')===name);assert.deepEqual(c.eyes,data.camera.eye);assert.deepEqual(c.target,data.camera.target);assert.equal(c.fov,data.camera.fov);
 const eye=Object.fromEntries(['x','y','z'].map((k,i)=>[k,c.eyes[i]])),near=new CellStream({}, {has:id=>cells.has(id)}).wanted(c.hero,{x:0,y:0,z:0}),risk=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(eye,x.box),away(c.hero,x.box))<=130);
 let originalBytes=0,originalTris=0,tagged=0,nonTag=0,allNear=0;const details=[];
 for(const r of data.rows){
  const isNear=near.has(r.id);assert.equal(isNear,r.near);if(isNear)allNear++;
  const absent=b=>(!isNear&&!showsFar(b))||risk.some(x=>coveredBy(b.was??b,x.covers))||coveredBy(b.was??b,skylineCard.covers);
  const m=cells.make(r.id,absent).mesh,sourceSolid=cells.solid(r.id);
  assert.deepEqual(m.at,r.stock.at);for(const k of ['pos','nrm','paint','idx']){const actual=buf(m[k]??new Uint8Array());assert(actual.equals(Buffer.from(r.stock[k]??'','base64')),r.id+' absolute source buffer mismatch '+k);originalBytes+=actual.length;}
  originalTris+=m.idx.length/3;
  // new Buffer array copy avoids pooled-buffer offsets.
  const mb=r.mask?Buffer.from(r.mask,'base64'):null,ma=mb?new Float32Array(mb.buffer,mb.byteOffset,mb.byteLength/4):new Float32Array(m.pos.length/3);
  assert.equal(ma.length,m.pos.length/3);const expect=new Float32Array(ma.length);let ct=0;
  const retained=sourceSolid.boxes.filter(b=>!absent(b)).length;
  for(let i=0;i<m.idx.length;i+=3){
   const v=[m.idx[i],m.idx[i+1],m.idx[i+2]];assert(ma[v[0]]===ma[v[1]]&&ma[v[1]]===ma[v[2]],'partial triangle mask');
   if(i<retained*36){assert(v.every(z=>z<retained*24));nonTag++;continue;}
   assert(v.every(z=>z>=retained*24&&(m.nrm[z*4+3]&127)===4),'source native LAND appended identity failure');
   const [a,b,d]=v.map(z=>Array.from(m.pos.subarray(z*3,z*3+3))),u=b.map((x,q)=>x-a[q]),w=d.map((x,q)=>x-a[q]);const area=.5*Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);
   if(!isNear&&area>=.01&&v.every(z=>Math.abs(m.nrm[z*4+1])<=57)){v.forEach(z=>expect[z]=1);ct++;physical.set(r.id+':'+((i-retained*36)/3),area);}
   else nonTag++;
  }
  assert(buf(expect).equals(buf(ma)),r.id+' geometric mask not exact');assert.equal(r.target,ct>0);tagged+=ct;
  details.push({id:r.id,near:isNear,originalVertices:m.pos.length/3,triangles:m.idx.length/3,tagged:ct});
 }
 receipts.push({name,exactOriginalBytes:originalBytes,originalTris,tagged,nonTag,nearCells:allNear,exactOriginalCells:data.rows.length,details});console.log(name,originalBytes,tagged,nonTag);
}
writeFileSync(join(out,'independent-native-source-mask-verification.json'),JSON.stringify({source:nativeInfo.source,scope:'Independent fresh Cells.make re-extraction and byte equality of every original cell and all position/normal/paint/index arrays. Per-triangle mask exactly rebuilt from source append boundary, original LAND4 tone, packed steep face normal, area and native near admission; zero mask on all boxes/non-steep/near. No geometry changed.',receipts,uniquePhysicalOriginalLandPrimitives:physical.size,uniquePhysicalArea:[...physical.values()].reduce((a,b)=>a+b,0)},null,2)+'\n');
