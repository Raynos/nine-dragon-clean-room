import {city,cells,nativeInfo,mod,showsFar,THIN_PHONE,currentHashes} from './native.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const out=process.argv[4],input=JSON.parse(readFileSync(join(out,'selection.json'))), {joinMesh}=await mod('src/page/cells.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');
const THREE=await import('three/webgpu'),sha=m=>createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
const stock=[];
for(const g of input.rows){
 for(const t of g.targets){
  const a=t.nativeRow, p=city.city.pieces[a.pieceIndex];assert.equal(String(p.id),a.piece);assert.equal(String(p.g),String(a.group));const d=cells.solid(a.cell).boxes.filter(b=>b.nth===a.row&&b.piece===a.pieceIndex);
  assert.equal(d.length,1);const b=d[0],m=joinMesh([b],undefined,[0,0,0]);assert.equal(sha(m),a.nativeMeshHash);assert(showsFar(b)&&showsFar(b,THIN_PHONE)&&!b.near&&!b.since&&!b.was&&!b.inside&&!b.hull&&!coveredBy(b,skylineCard.covers));assert.deepEqual([b.x,b.y,b.z],a.center);assert.deepEqual([b.hx,b.hy,b.hz],a.half);assert.deepEqual(b.paint,a.paint);
  const local=joinMesh([{...b,x:0,y:0,z:0,rot:undefined}],undefined,[0,0,0]);assert.equal(local.idx.length,36);assert.equal(local.pos.length,72);
  const quat=a.rot?new THREE.Quaternion(a.rot.x,a.rot.y,a.rot.z,a.rot.w):new THREE.Quaternion();
  let maxError=0;for(let i=0;i<local.pos.length;i+=3){const px=new THREE.Vector3(local.pos[i],local.pos[i+1],local.pos[i+2]).applyQuaternion(quat).add(new THREE.Vector3(...a.center));for(let j=0;j<3;j++)maxError=Math.max(maxError,Math.abs(px.getComponent(j)-m.pos[i+j]));}assert(maxError<.0001);
  const rgb=city.palette[a.paint.tint], color=Array.from({length:24},()=>[(rgb>>>16)&255,(rgb>>>8)&255,rgb&255,255]).flat();
  stock.push({name:g.name,piece:a.piece,row:a.row,stockHash:sha(m),localTransformMaxErrorM:maxError,stockNativeTriangles:m.idx.length/3,color:rgb});
  if(a.piece===g.canonical)writeFileSync(join(out,g.name+'-stock.json'),JSON.stringify({pos:Array.from(local.pos),index:Array.from(local.idx),nrm:Array.from(local.nrm),color,originalTint:rgb,canonical:a.piece,localHalf:a.half}));
 }
}
writeFileSync(join(out,'stock-verification.json'),JSON.stringify({nativeInfo,stock,loadedSourceHashes:currentHashes()},null,2));
console.log('exact stock source hashes/box/quaternion verified',stock.length,Math.max(...stock.map(x=>x.localTransformMaxErrorM)));
