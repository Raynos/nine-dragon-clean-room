import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';import {gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {spawn,execFileSync} from 'node:child_process';import {once} from 'node:events';
import {cells,mod,showsFar,nativeInfo,city,currentHashes,THIN_PHONE} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const stream=new CellStream({}, {has:id=>cells.has(id)});
const shots=JSON.parse(readFileSync(process.argv[4])),out=process.argv[5],result=[];
const variants=process.env.TRACE_ONLY?shots.filter(s=>!process.env.TRACE_ID||process.env.TRACE_ID===s.id).map(s=>[s.id,s.phone]):[['zone/hanging-village',false],['zone/mill-roofs',false],['golden/mills',false],['zone/west-market',false],['zone/hanging-village',true]];
for(const [key,phone] of variants){
 const s=shots.find(x=>x.id===key);if(!s)throw Error(key);
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]};
 const near=stream.wanted(h,{x:0,y:0,z:0}),test=b=>showsFar(b,phone?THIN_PHONE:undefined);
 const portrait=!!s.phone&&!!s.quaternion, W=portrait?440:phone?704:960,H=portrait?960:phone?440:600,cam=new THREE.PerspectiveCamera(s.fov,W/H,.1,2400);cam.position.fromArray(eye);if(s.quaternion)cam.quaternion.fromArray(s.quaternion);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const id0=key.replace('/','-')+(phone?'-phone':'');const proc=spawn(join(out,'raster-owners'),['-',join(out,id0+'.bin'),W,H,...eye,...at,s.fov,...(s.up??[])].map(String),{stdio:['pipe','pipe','inherit']});
 let raster='';proc.stdout.on('data',b=>{raster+=b.toString()});
 const closed=once(proc,'close');const write=async a=>{if(!proc.stdin.write(Buffer.from(a.buffer,a.byteOffset,a.byteLength)))await once(proc.stdin,'drain')};
 let triangles=0,vertices=0,ncells=0; const ownerRows=[null];
 for(const id of cells.ids){
  const isNear=near.has(id),m=cells.make(id,isNear?undefined:b=>!test(b),!isNear).mesh,g=toGeometry(m);g.computeBoundingBox();
  if(!frustum.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...m.at)))){g.dispose();continue}g.dispose();
  const pos=m.pos.slice();for(let i=0;i<pos.length;i++)pos[i]+=m.at[i%3];
  triangles+=m.idx.length/3;vertices+=pos.length/3;ncells++;
  const boxes=cells.solid(id).boxes.filter(b=>isNear||test(b));const ids=[];for(const b of boxes){const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;ids.push(ownerRows.length);ownerRows.push([id,b.nth??null,p?.id??null,p?.g??null,p?.kind??null,b.of??null,b.paint?.as??null,b.paint?.tint??null]);}
  const head=new Uint32Array([pos.length/3,m.idx.length,isNear?1:0,boxes.length]);
  for(const arr of [head,pos,m.nrm,m.paint??new Uint8Array(pos.length),new Uint32Array(m.idx),new Uint32Array(ids)])await write(arr);
 }
 proc.stdin.end();const [code]=await closed;if(code!==0)throw Error('raster exited '+code);
 const rec={id:key,id0,source:s,eye,at,hero:h,phone,W,H,triangles,vertices,cells:ncells,raster:raster.trim()};console.log(rec);
 writeFileSync(join(out,id0+'-owners.json.gz'),gzipSync(JSON.stringify(ownerRows)));
 writeFileSync(join(out,'lens-manifest-single.json'),JSON.stringify({nativeInfo,result:[rec],sourceHashes:currentHashes()},null,2));
 execFileSync('python',[join(import.meta.dirname,'shade.py'),out],{stdio:'inherit'});
 unlinkSync(join(out,id0+'.bin'));unlinkSync(join(out,id0+'-owners.json.gz'));
 result.push(rec);console.log(raster);
}
writeFileSync(join(out,process.env.TRACE_ONLY?'trace-lens-manifest.json':'lens-manifest.json'),JSON.stringify({nativeInfo,result,sourceHashes:currentHashes()},null,2));
