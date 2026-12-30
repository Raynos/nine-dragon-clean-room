import {cells,mod,showsFar,nativeInfo,city,currentHashes} from './native.mjs';
import {FarArtPilot} from './v31-far-art-pilot.ts';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {spawn} from 'node:child_process';import {once} from 'node:events';import assert from 'node:assert/strict';
const [pub,out,cameraFile]=process.argv.slice(4),data=JSON.parse(gunzipSync(readFileSync(join(pub,'v31-far-art-pilot-data.json.gz')))),shots=JSON.parse(readFileSync(cameraFile));
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const stream=new CellStream({}, {has:id=>cells.has(id)}),results=[];
for(const s of shots){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},near=stream.wanted(h,{x:0,y:0,z:0});const e={x:eye[0],y:eye[1],z:eye[2]};
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const allowed=data.cells.filter(r=>{
  const b=cells.solid(r.cell).boxes.find(b=>b.nth===r.nth&&b.piece===r.pieceIndex&&b.x===r.center[0]&&b.y===r.center[1]&&b.z===r.center[2]);return b&&r.piece!=='290'&&!near.has(r.cell)&&showsFar(b)&&!risk.some(c=>coveredBy(b.was??b,c.covers))&&!coveredBy(b,skylineCard.covers)
 });
 const pilot=new FarArtPilot(cells,{...data,cells:allowed});assert.equal(pilot.accepted,allowed.length);
 const camera=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);camera.position.fromArray(eye);if(s.quat)camera.quaternion.fromArray(s.quat);else camera.lookAt(new THREE.Vector3(...at));camera.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const W=1280,H=800,id=s.id.replaceAll('/','-'); const report={id:s.id,source:s,allowed:allowed.map(x=>({piece:x.piece,cell:x.cell,nth:x.nth})),stages:[]};
 for(const stage of ['stock','pilot']){
  const proc=spawn(join(out,'raster-packed'),['-',join(out,id+'-'+stage+'.bin'),W,H,...eye,...at,s.fov,...(s.up??[])].map(String),{stdio:['pipe','pipe','inherit']});let stdout='';proc.stdout.on('data',b=>stdout+=b.toString());const closed=once(proc,'close');const write=async a=>{if(!proc.stdin.write(Buffer.from(a.buffer,a.byteOffset,a.byteLength))) await once(proc.stdin,'drain');};
  let tri=0,count=0;
  for(const c of cells.ids){
   const isNear=near.has(c),absent=b=>!isNear&&!showsFar(b),base=cells.make(c,absent).mesh,g=toGeometry(base);g.computeBoundingBox();if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...base.at)))){g.dispose();continue;}g.dispose();
   const patched=stage==='pilot'&&!isNear&&allowed.some(x=>x.cell===c),m=patched?pilot.make(c,absent):base,pos=m.pos.slice();
   for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];const targets=new Uint32Array(m.idx.length/3);let t=0;
   for(const b of cells.solid(c).boxes.filter(b=>!absent(b))){
    const target=allowed.findIndex(x=>x.cell===c&&x.nth===b.nth&&x.pieceIndex===b.piece&&x.center[0]===b.x&&x.center[1]===b.y&&x.center[2]===b.z),n=target>=0&&patched?allowed[target].replacement.indices/3:12;
    if(target>=0)targets.fill(target+1,t,t+n);t+=n;
   }
   assert(t<=targets.length);tri+=m.idx.length/3;count++;
   for(const a of [new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,targets.length]),pos,m.nrm,m.paint??new Uint8Array(pos.length),m.idx,targets])await write(a);
  }
  proc.stdin.end();const [code]=await closed;assert.equal(code,0);report.stages.push({stage,nativeTriangles:tri,cells:count,raster:stdout.trim()});
 }
 results.push(report);console.log(id,report.allowed,report.stages);
}
writeFileSync(join(pub,'pilot-raster-receipt.json'),JSON.stringify({nativeInfo,sourceHashes:currentHashes(),results,scope:'Actual current stock/opt-in packed ABI mesh output; same native CPU camera, palette-lighting proxy, no live shader or gameplay. Near and possible district covers conservative. Split piece290 held in both stages.'},null,2)+'\n');
