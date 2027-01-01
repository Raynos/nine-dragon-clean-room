import {readFileSync,writeFileSync,appendFileSync,unlinkSync,mkdirSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {cells,mod,showsFar,nativeInfo,city,currentHashes} from './native.mjs';
import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{Seen,placeOf,cellIndex}=await mod('src/far/seen.ts');
const {bytesOf}=await mod('src/core/base64.ts'),{CARDS,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)}),seen=city.seen?new Seen(bytesOf(city.seen)):null;
const arg=JSON.parse(readFileSync(process.argv[4])),out=process.argv[5],shots=arg.lenses.filter(x=>['golden/tea-hill','golden/train-bridge','golden/whole-city','golden/river','golden/square-from-above','golden/masks','zone/golden-carp','zone/hanging-village','zone/mill-roofs','zone/tea-terraces','harbour/wide-3000ms','zone/low-bridge'].includes(x.id));
mkdirSync(out,{recursive:true});const result=[];
const pstr=v=>[v.x,v.y,v.z];
for(const shot of shots){
 const s=shot.source, eye=s.eye,at=s.at,h=s.hero??{x:eye[0],y:eye[1]-3,z:eye[2]},fov=s.source.fov??52,up=s.source.up??[0,1,0],near=stream.wanted(h,{x:0,y:0,z:0});
 const atPos={x:eye[0],y:eye[1],z:eye[2]},place=placeOf(atPos);const cards=CARDS.filter(q=>q.covers?.length&&(away(h,q.box)<130||away(atPos,q.box)<130));
 const camera=new THREE.PerspectiveCamera(fov,1.6,.1,2400);camera.position.fromArray(eye);camera.up.fromArray(up);camera.lookAt(new THREE.Vector3(...at));camera.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const scene=join(out,'scene.bin'),id0=shot.id.replace('/','-');writeFileSync(scene,'');
 let triangles=0,vertices=0,ncells=0,seenHeld=0;const ownerRows=[null];
 for(const id of cells.ids){
  const isNear=near.has(id);if(!isNear&&seen&&seen.count(place)&&!seen.has(place,cellIndex(id))){seenHeld++;continue}
  // Raw stock context maintained; possible district cover/since/static skyline is marked, not passed into candidate scope.
  const absent=b=>isNear?!!b.since:!showsFar(b);
  const m=cells.make(id,absent).mesh,g=toGeometry(m);g.computeBoundingBox();
  if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];
  const boxes=cells.solid(id).boxes.filter(b=>!absent(b));
  const ids=[];for(const b of boxes){const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;ids.push(ownerRows.length);const covers=cards.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id);
   ownerRows.push({cell:id,row:b.nth??null,piece:p?.id??null,group:p?.g??null,kind:p?.kind??null,shape:p?.shape??null,paint:b.paint?.as??null,tint:b.paint?.tint??null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],inside:!!b.inside,hull:!!b.hull,far:showsFar(b),nearCell:!!isNear,possibleCover:!!covers.length,possibleCards130:covers,staticSkyline:coveredBy(b.was??b,skylineCard.covers)});
  }
  assert.equal(m.idx.length>=boxes.length*36,true);
  const head=new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,boxes.length]);
  for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx),new Uint32Array(ids)])appendFileSync(scene,Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength));
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
 }
 const W=960,H=600,rec={id:shot.id,rankPin:shot.rankPin,source:s.source,eye,at,up,hero:h,W,H,fov,triangles,vertices,cells:ncells,seenGateSkipped:seenHeld,nearWanted:near.size,possibleCovers:cards.map(c=>c.id)};
 const raster=execFileSync(join(import.meta.dirname,'raster-owners'),[scene,join(out,id0+'.bin'),W,H,...eye,...at,fov,...up].map(String),{encoding:'utf8'}).trim();unlinkSync(scene);
 writeFileSync(join(out,id0+'-owners.json.gz'),gzipSync(JSON.stringify(ownerRows)));
 result.push({...rec,raster});console.log(shot.id,rec.triangles,rec.cells,raster);
 // Summarize immediately; no large raw artifacts retained beyond one camera.
 execFileSync('python',[join(import.meta.dirname,'rank-frame.py'),join(out,id0+'.bin'),join(out,id0+'-owners.json.gz'),join(out,id0+'-rank.json'),W,H,JSON.stringify(rec)],{stdio:'inherit'});
 unlinkSync(join(out,id0+'.bin'));unlinkSync(join(out,id0+'-owners.json.gz'));
 writeFileSync(join(out,'lens-manifest.json'),JSON.stringify({nativeInfo,result,sourceHashes:currentHashes()},null,2));
}
