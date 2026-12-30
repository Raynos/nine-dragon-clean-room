import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';import {once} from 'node:events';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,currentHashes} from './native.mjs';
const Three=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)});
const shots=JSON.parse(readFileSync(process.argv[4])),out=process.argv[5],onlyPhone=process.argv[6]==='phone';const result=[];
for(const phone of (onlyPhone?[true]:[false,true]))for(const s of shots.filter(x=>['zone/hanging-village','zone/mill-roofs'].includes(x.id))){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet;
 const near=stream.wanted(h,{x:0,y:0,z:0});
 const cam=new Three.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new Three.Vector3(...at));cam.updateMatrixWorld();
 const frustum=new Three.Frustum().setFromProjectionMatrix(new Three.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const id0=s.id.split('/').at(-1).split('-')[0],dev=phone?'phone':'desktop',output=join(out,id0+'-'+dev+'.bin');
 const W=960,H=600,child=spawn(join(out,'raster-owners'),['/dev/stdin',output,W,H,...eye,...at,s.fov].map(String),{stdio:['pipe','inherit','inherit']});
 const exit=once(child,'exit');let triangles=0,vertices=0,ncells=0;
 for(const id of cells.ids){
  const isNear=near.has(id),keep=b=>showsFar(b,phone?THIN_PHONE:undefined);
  const m=cells.make(id,isNear?undefined:b=>!keep(b)).mesh,g=toGeometry(m);g.computeBoundingBox();
  if(!frustum.intersectsBox(g.boundingBox.clone().translate(new Three.Vector3(...m.at)))){g.dispose();continue}g.dispose();
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
  const h=new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,0]);
  for(const arr of [h,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx)]){
   if(!child.stdin.write(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength)))await once(child.stdin,'drain');
  }
 }
 child.stdin.end();const [code]=await exit;if(code)throw new Error('raster failed '+code);
 execFileSync('python',[join(out,'../publish/native-mask.py'),output,join(out,id0+'-native-'+dev+'.npz')],{stdio:'inherit'});
 const rec={id:s.id,phone,source:s,eye,at,hero:h,W,H,triangles,vertices,cells:ncells};result.push(rec);console.log(rec);
}
writeFileSync(join(out,onlyPhone?'phone-native-receipt.json':'native-receipt.json'),JSON.stringify({nativeInfo,result,sourceHashes:currentHashes(),scope:'Current stock Cells geometry and requested near stream; FrontSide; no cutout shader/decorations/live renderer. Native opaque mask is conservative.'},null,2));
