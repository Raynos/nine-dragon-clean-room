import {cells,city,mod,nativeInfo,currentHashes,showsFar,gitRead} from './native-current.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash,createHash as hash} from 'node:crypto';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(4);
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts'),{inOrder}=await mod('src/draw/whole.ts');
const THREE=await import('three/webgpu');
settle(()=>true);
const cameras=JSON.parse(readFileSync(join(out,'current-cameras.json'))), chosen=['golden/train-bridge','golden/tea-hill','zone/golden-carp','golden/whole-city'];
const buf=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength), sha=x=>createHash('sha256').update(x).digest('hex');
const arr=x=>buf(x).toString('base64');
const stockData=m=>({pos:arr(m.pos),nrm:arr(m.nrm),paint:m.paint?arr(m.paint):null,idx:arr(m.idx),at:m.at});
const nativeHash=m=>sha(Buffer.concat([buf(m.pos),buf(m.nrm),buf(m.paint??new Uint8Array()),buf(m.idx)]));
const nativeComp=m=>Object.fromEntries(['pos','nrm','paint','idx'].map(k=>[k,{sha256:sha(buf(m[k]??new Uint8Array())),bytes:buf(m[k]??new Uint8Array()).length}]));
mkdirSync(join(out,'data'),{recursive:true});
const receipts=[];
for (const shot of cameras.rows.filter(x=>chosen.includes(x.id))){
 const name=shot.id.replaceAll('/','-'), eye=shot.eyes,hero=shot.hero;
 const e={x:eye[0],y:eye[1],z:eye[2]}, near=new CellStream({}, {has:id=>cells.has(id)}).wanted(hero,{x:0,y:0,z:0});
 const risk=CARDS.filter(x=>x.open&&x.covers?.length&&Math.min(away(e,x.box),away(hero,x.box))<=130);const covered=b=>risk.some(x=>coveredBy(b.was??b,x.covers)),sky=b=>coveredBy(b.was??b,skylineCard.covers);
 const camera={eye,target:shot.target,fov:shot.fov,near:shot.near??.1,far:2400,id:shot.id,kind:shot.kind,hero};
 const viewOffset={virtualWidth:640,virtualHeight:400,x:0,y:0,width:640,height:400};
 const cam=new THREE.PerspectiveCamera(camera.fov,640/400,camera.near,camera.far);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...camera.target));cam.updateMatrixWorld();const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const rows=[],local=[],excluded={nearCells:0,emptyCells:0,offFrustum:0,riskCardIds:risk.map(x=>x.id),farThinRows:0,coverRows:0,skylineRows:0};
 for(const id of inOrder(cells.ids)){
  if(near.has(id)){excluded.nearCells++;continue;}
  const kept=[];const absent=b=>{if(!showsFar(b)){excluded.farThinRows++;return true;}if(covered(b)){excluded.coverRows++;return true;}if(sky(b)){excluded.skylineRows++;return true;}kept.push(b);return false;};
  const m=cells.make(id,absent).mesh;
  if(!m.idx.length){excluded.emptyCells++;continue;}
  const g=toGeometry(m);g.computeBoundingBox();const bounds=g.boundingBox.clone().translate(new THREE.Vector3(...m.at));if(!frustum.intersectsBox(bounds)){g.dispose();excluded.offFrustum++;continue;}g.dispose();
  const stockHash=nativeHash(m);const stockRoom={vertices:m.pos.length/3,indices:m.idx.length};const stock=stockData(m);
  // Per-box source owner identity is exact native stock order, with land appended. No new source surface.
  const owners=kept.map((b,i)=>{const p=city.city.pieces[b.piece];return {row:i,nativeVertexOffset:i*24,sourcePieceIndex:b.piece,piece:p?.id??null,group:p?.g??null,kind:b.paint?.as??null};});
  assert(kept.length*24<=stockRoom.vertices);assert(kept.length*36<=stockRoom.indices);
  rows.push({id,stockHash,stockRoom,triangles:m.idx.length/3,stock,owners,landTriangleCount:m.idx.length/3-kept.length*12});
  local.push({id,stockHash,componentBytes:nativeComp(m),vertices:stockRoom.vertices,triangles:m.idx.length/3,ownerRows:owners.length,landTriangleCount:m.idx.length/3-kept.length*12,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}});
 }
 const data={nativeInfo,camera,viewOffset,palette:city.palette,scope:'All current native source Cells.make FAR mesh cells intersecting original authored camera frustum. Current source near-cell exclusion and potential covered district/always-on skyline base-geometry exclusions, not their actual dressed replacements. Conservative stock context without active game dynamic admission/near dressing; not gameplay.',rows,excluded};
 writeFileSync(join(out,'data',name+'.json.gz'),gzipSync(Buffer.from(JSON.stringify(data)),{level:5}));
 const n={name,camera,viewOffset,sourceCells:rows.length,sourceVertices:rows.reduce((n,r)=>n+r.stockRoom.vertices,0),sourceTriangles:rows.reduce((n,r)=>n+r.triangles,0),originalBoxRows:rows.reduce((n,r)=>n+r.owners.length,0),landTriangleCount:rows.reduce((n,r)=>n+r.landTriangleCount,0),excluded,rows:local};receipts.push(n);console.log(name,n.sourceCells,n.sourceTriangles,n.sourceVertices,n.landTriangleCount,excluded.riskCardIds.length);
 if(global.gc)global.gc();
}
if(city.light){const l=city.light,light={...l,cells:typeof l.cells==='string'?l.cells:arr(l.cells)};writeFileSync(join(out,'data','exact-source-light.json.gz'),gzipSync(Buffer.from(JSON.stringify(light)),{level:5}));}
for(const p of ['pages/city/look.ts','pages/city/facade.ts','pages/city/day.ts','pages/city/hours.ts','pages/city/harbour-light.ts','src/page/draw.ts','src/draw/whole.ts','tools/media/shots/golden.js','tools/media/shots/zone.js','package.json','pnpm-lock.yaml'])gitRead(p);
const hashes=currentHashes();
const tree=JSON.parse(readFileSync(process.env.ND2_SOURCE_TREE??'/tmp/nd2-resume-audit/current-tree.json'));const blobs=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));assert(!tree.truncated);for(const [p,h] of Object.entries(hashes))assert(blobs.get(p)===h,'source byte mismatch '+p);
writeFileSync(join(out,'native-source-receipt.json'),JSON.stringify({nativeInfo,sourceHashValidation:{method:'local git blob hash equals official current source tree SHA',count:Object.keys(hashes).length,commit:nativeInfo.source,exact:true},sourceHashes:hashes,receipts},null,2)+'\n');
