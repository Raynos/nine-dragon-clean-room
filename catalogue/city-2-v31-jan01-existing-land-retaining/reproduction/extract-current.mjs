import {cells,city,nativeInfo,mod,currentHashes,showsFar,gitRead} from './native-current.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const [out,...lensNames]=process.argv.slice(4);const req=createRequire(join(process.argv[2],'package.json'));const THREE=await import('three/webgpu');
const {CellStream}=await mod('src/core/stream.ts'), {CARDS,settle,away}=await mod('src/zone/city/district.ts'), {coveredBy}=await mod('src/zone/city/blocks.ts'), {skylineCard}=await mod('src/zone/city/skyline.ts');
settle(()=>true);
const cameras=JSON.parse(readFileSync(join(out,'current-cameras.json'))).rows;
const bb=m=>{const box=new THREE.Box3();const q=new THREE.Vector3(),o=new THREE.Vector3(...m.at);for(let i=0;i<m.pos.length;i+=3)box.expandByPoint(q.fromArray(m.pos,i).add(o));return box;};
const buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),hash=m=>createHash('sha256').update(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.paint??new Uint8Array()),buf(m.idx)])).digest('hex');
const b64=x=>buf(x).toString('base64');
const width=640,height=400;
const receipts=[],globalTags=new Map();
for(const c of cameras.filter(x=>lensNames.includes(x.id)||lensNames.length===0)){
 if(global.gc)global.gc();
 const lens=c.id.replace('/','-'); const e={x:c.eyes[0],y:c.eyes[1],z:c.eyes[2]},hero=c.hero;
 const near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0}),risk=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(e,x.box),away(hero,x.box))<=130);
 const covered=b=>risk.some(x=>coveredBy(b.was??b,x.covers)),sky=b=>coveredBy(b.was??b,skylineCard.covers);
 const camera={eye:c.eyes,target:c.target,fov:c.fov,near:c.near??.1,scope:'current authored '+c.id+' conservative source FAR subset geometry, near context unchanged; not full game'};
 const cam=new THREE.PerspectiveCamera(camera.fov,width/height,camera.near,2400);cam.position.fromArray(camera.eye);cam.lookAt(new THREE.Vector3(...camera.target));cam.updateMatrixWorld();const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const rows=[], detail=[];let tagged=0,areaTotal=0,landTris=0,excluded={nearCells:0,coverRows:0,skylineRows:0,notFarRows:0,offFrustumCells:0,emptyCells:0},nearTriangles=0;
 for(const id of cells.ids){
  const isNear=near.has(id);
  const keep=[];const absent=b=>{if(!isNear&&!showsFar(b)){excluded.notFarRows++;return true;}if(covered(b)){excluded.coverRows++;return true;}if(sky(b)){excluded.skylineRows++;return true;}keep.push(b);return false;};
  const m=cells.make(id,absent).mesh;if(!m.idx.length){excluded.emptyCells++;continue;}
  if(!frustum.intersectsBox(bb(m))){excluded.offFrustumCells++;continue;}
  const mask=new Float32Array(m.pos.length/3);const landStart=keep.length*24;assert(landStart<=mask.length&&keep.length*36<=m.idx.length);
  // Original LAND vertices are exactly append-only, three distinct vertices per triangle after all stock boxes.
  let cellTagged=0,cellArea=0,landCount=0;
  for(let i=keep.length*36;i<m.idx.length;i+=3){
   landCount++;const ids=Array.from(m.idx.subarray(i,i+3));assert(ids.every(z=>z>=landStart&&(m.nrm[z*4+3]&127)===4),'LAND provenance failed '+id);
   if(isNear||ids.some(z=>Math.abs(m.nrm[z*4+1])>Math.floor(127*.45)))continue;
   const a=new THREE.Vector3(...m.pos.subarray(ids[0]*3,ids[0]*3+3)),b=new THREE.Vector3(...m.pos.subarray(ids[1]*3,ids[1]*3+3)),d=new THREE.Vector3(...m.pos.subarray(ids[2]*3,ids[2]*3+3));
   const ar=b.sub(a).cross(d.sub(a)).length()*.5;if(ar<.01)continue;
   ids.forEach(z=>mask[z]=1);cellTagged++;cellArea+=ar;globalTags.set(id+':'+(i-keep.length*36)/3,ar);
  }
  if(isNear){excluded.nearCells++;nearTriangles+=m.idx.length/3;}
  const originalHash=hash(m);tagged+=cellTagged;areaTotal+=cellArea;landTris+=landCount;
  rows.push({id,stockHash:originalHash,stockRoom:{vertices:m.pos.length/3,indices:m.idx.length},triangles:m.idx.length/3,near:isNear,target:cellTagged>0,stock:{pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at},mask:cellTagged>0?b64(mask):null});
  detail.push({id,near:isNear,stockHash:originalHash,vertices:m.pos.length/3,triangles:m.idx.length/3,boxes:keep.length,landTriangles:landCount,taggedTriangles:cellTagged,area:cellArea,maskHash:cellTagged?createHash('sha256').update(buf(mask)).digest('hex'):null});
 }
 const output={nativeInfo,camera,viewOffset:{virtualWidth:width,virtualHeight:height,x:0,y:0,width,height},palette:city.palette,compactContext:false,rows,admitted:detail.filter(x=>x.taggedTriangles>0),held:[],excluded};
 const path=join(out,lens+'.json.gz');writeFileSync(path,gzipSync(Buffer.from(JSON.stringify(output)),{level:5}));
 receipts.push({lens,camera,hero,stockCells:rows.length,nearContextCells:excluded.nearCells,nearTriangles,landTris,tagged,areaTotal,geometryTriangles:rows.reduce((n,x)=>n+x.triangles,0),targetCells:output.admitted.length,excluded,detail});
 console.log(lens,rows.length,'original tris',receipts.at(-1).geometryTriangles,'land tagged',tagged,'area',areaTotal,'near context',excluded.nearCells,nearTriangles);
}
for(const f of ['pages/city/look.ts','pages/city/facade.ts','src/draw/whole.ts','src/page/draw.ts'])gitRead(f);
writeFileSync(join(out,'current-native-land-proof.json'),JSON.stringify({scope:'Original current Cells.make stock geometry real authored frusta. Only original append-only LAND4 triangles with |packed ny|<=57/127 in non-near cells get binary optional material mark. Entire near context retained unmodified; no new geometry, no collision, no roof, tree or facade owner tags. Exact original source mesh/cell hashes recorded. Visible pixel coverage to be separately verified, physical primitive scope only.',nativeInfo,sourceHashes:currentHashes(),receipts,uniqueLandPrimitiveScope:globalTags.size,uniqueLandArea:[...globalTags.values()].reduce((a,b)=>a+b,0)},null,2)+'\n');
