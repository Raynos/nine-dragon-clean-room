import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {execFileSync,spawn} from 'node:child_process';import {once} from 'node:events';
import {cells,mod,showsFar,nativeInfo,city,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)});
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'); const {coveredBy}=await mod('src/zone/city/blocks.ts'); const {skylineCard}=await mod('src/zone/city/skyline.ts'); settle(()=>true);
const shots=JSON.parse(readFileSync(process.argv[4])),out=process.argv[5];const result=[];
for(const s of shots){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]};
 const near=stream.wanted(h,{x:0,y:0,z:0});
 const e={x:eye[0],y:eye[1],z:eye[2]}; const risks=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130); const sure=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=90); console.log('risk-card count',risks.length,sure.length);
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);if(s.quat)cam.quaternion.fromArray(s.quat);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const W=960,H=600,id0=s.id.replace('/','-');
 const proc=spawn(join(out,'raster-owners'),['-',join(out,id0+'.bin'),W,H,...eye,...at,s.fov,...(s.up??[])].map(String),{stdio:['pipe','pipe','inherit']});let raster='';proc.stdout.on('data',b=>raster+=b.toString());const closed=once(proc,'close');const write=async a=>{if(!proc.stdin.write(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))await once(proc.stdin,'drain');};let triangles=0,vertices=0,ncells=0; const ownerRows=[null];
 for(const id of cells.ids){
  const isNear=near.has(id),m=cells.make(id,isNear?undefined:b=>!showsFar(b)).mesh,g=toGeometry(m);g.computeBoundingBox();
  if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
  const boxes=cells.solid(id).boxes.filter(b=>isNear||showsFar(b));const ids=[];for(const b of boxes){const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;ids.push(ownerRows.length);ownerRows.push([id,b.nth??null,p?.id??null,p?.g??null,p?.kind??null,b.of??null,b.paint?.as??null,b.paint?.tint??null,b.x,b.y,b.z,b.hx,b.hy,b.hz,!!b.inside,!!b.hull,!!isNear,risks.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),sure.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),coveredBy(b.was??b,skylineCard.covers)]);}const head=new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,boxes.length]);
  for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx),new Uint32Array(ids)])await write(arr);
 }
 const rec={id:s.id,id0,source:s,eye,at,hero:h,W,H,phone:false,triangles,vertices,cells:ncells};console.log(rec);
 proc.stdin.end();const [code]=await closed;if(code!==0)throw Error('raster failed '+code);raster=raster.trim();
 writeFileSync(join(out,id0+'-owners.json.gz'),gzipSync(JSON.stringify(ownerRows)));result.push({...rec,raster});console.log(raster);writeFileSync(join(out,'lens-manifest.json'),JSON.stringify({nativeInfo,result:[result.at(-1)],sourceHashes:currentHashes()})); execFileSync('python',[join(out,'../rank-admission.py'),out,join(out,'../output')],{stdio:'inherit'});if(process.env.ROCK_SHADE&&['archive/wide-4000ms','archive/dive-9000ms','harbour/wide-6000ms','zone/white-wards'].includes(s.id)) {
  writeFileSync(join(out,'lens-manifest-single.json'),JSON.stringify({nativeInfo,result:[result.at(-1)],sourceHashes:currentHashes()}));
  execFileSync('python',[process.env.ROCK_SHADE,out],{stdio:'inherit'});
 }
 unlinkSync(join(out,id0+'.bin'));unlinkSync(join(out,id0+'-owners.json.gz'));
}
writeFileSync(join(out,'lens-manifest.json'),JSON.stringify({nativeInfo,result,sourceHashes:currentHashes()},null,2));
