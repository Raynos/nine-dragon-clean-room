import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo} from './native.mjs';
import {markRoofMacro} from './mark-roof.ts';
const {joinMesh}=await mod('src/page/cells.ts'),{toGeometry}=await mod('src/page/draw.ts'),{Whole}=await mod('src/draw/whole.ts');
const P=process.argv[4],data=JSON.parse(gunzipSync(readFileSync(P+'/roof-source-owners.json.gz'))),pin=nativeInfo.source,options={pin,enabled:true,far:true};
const THREE=await import('three/webgpu');
const fits=data.rows,rows=[];const bytes=m=>createHash('sha256').update(Buffer.from(m.pos.buffer)).update(Buffer.from(m.nrm.buffer)).update(Buffer.from(m.paint.buffer)).update(Buffer.from(m.idx.buffer)).digest('hex');
for(const [tier,thin] of [['desktop',undefined],['phone',THIN_PHONE]]) {
 const rooms=new Map(cells.ids.map(id=>[id,cells.most(id,b=>!showsFar(b,thin))]));let allVertices=0,maskTotal=0,cellTests=0;for(const r of rooms.values())allVertices+=r.vertices;
 // Exercise actual Whole.add on the touched cells with unchanged capacities.
 const touched=[...new Set(fits.map(r=>r.cell))],touchRooms=new Map(touched.map(c=>[c,rooms.get(c)])),whole=new Whole(new THREE.MeshStandardNodeMaterial(),touchRooms,'roof macro source marker CPU proof');
 for(const id of touched){
  const boxes=cells.solid(id).boxes.filter(b=>showsFar(b,thin)),m=cells.make(id,b=>!showsFar(b,thin)).mesh;
  const hash=bytes(m),mask=markRoofMacro(m,boxes,id,fits,joinMesh,options);assert.equal(hash,bytes(m));const n=mask.reduce((a,b)=>a+b,0);maskTotal+=n;cellTests++;
  assert.equal(n,fits.filter(r=>r.cell===id).length*4);
  assert.equal(markRoofMacro(m,boxes,id,fits,joinMesh,{...options,enabled:false}).reduce((a,b)=>a+b,0),0);
  assert.equal(markRoofMacro(m,boxes,id,fits,joinMesh,{...options,far:false}).reduce((a,b)=>a+b,0),0);
  assert.equal(markRoofMacro(m,boxes,id,fits,joinMesh,{...options,pin:'stale'}).reduce((a,b)=>a+b,0),0);
  let stale=structuredClone(fits);stale=stale.map(r=>({...r,row:r.row+1}));assert.equal(markRoofMacro(m,boxes,id,stale,joinMesh,options).reduce((a,b)=>a+b,0),0);
  const g=toGeometry(m);g.setAttribute('roofMacro',new THREE.BufferAttribute(mask,1));whole.add(id,g,m.at);assert(whole.has(id));
 }
 assert.equal(maskTotal,128); const attr=whole.mesh.geometry.attributes.roofMacro;
 assert.equal(attr.itemSize,1);assert.equal(attr.array.reduce((a,b)=>a+b,0),maskTotal);
 rows.push({tier,allFarReservedVertices:allVertices,extraFullFarAttributeBytes:allVertices*4,changedGeometryOrIndexBytes:0,touchedCells:cellTests,markedVertices:maskTotal,markedExistingTriangles:64,wholeCPUAddAcceptedUnchangedCapacity:true,negativeControls:['disabled','near','stale pin','stale row']});whole.dispose();
}
writeFileSync(P+'/marker-validation.json',JSON.stringify({pin,scope:'CPU exact native admission, stock position/normal/paint/index unchanged, actual Whole.add accepts exact 4-byte scalar mark. Near/disabled/stale controls zero. No GPU upload or compile tested.',results:rows},null,2)+'\n');console.log(rows)
