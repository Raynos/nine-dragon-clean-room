import {city,cells,nativeInfo,mod,showsFar,currentHashes} from './native.mjs';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';import {gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const base=new URL('../results',import.meta.url).pathname;const out=process.argv[4];mkdirSync(out,{recursive:true});
const proof=JSON.parse(readFileSync(join(base,'roof-material-proof.json')));
const accepted=new Map(proof.selectedOwners.map(x=>[x.owner,x]));
const {M}=await mod('src/metrics.ts'),{cellMid}=await mod('src/core/space.ts'),{CARDS,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts'),{inOrder}=await mod('src/draw/whole.ts');
const THREE=await import('three/webgpu');
const buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=m=>createHash('sha256').update(buf(m.pos)).update(buf(m.nrm)).update(buf(m.idx)).update(m.paint?buf(m.paint):Buffer.alloc(0)).digest('hex');
const b64=a=>buf(a).toString('base64');
const dif=process.argv.slice(5).length?process.argv.slice(5):['golden-spiral-down','golden-tea-hill'];
const receipt=[];
for(const lens of dif){
 const old=JSON.parse(readFileSync(join(base,lens+'.receipt.json'))),cam=old.cam,srcMap=new Map(old.sourceCells.map(s=>[s.id,s]));
 const camera=new THREE.PerspectiveCamera(cam.fov,1.6,.1,2400);camera.position.fromArray(cam.eye);camera.lookAt(new THREE.Vector3(...cam.target));camera.updateMatrixWorld();
 const frustum=new THREE.Frustum();frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
 const p=cam.hero,possibleCards=CARDS.filter(c=>away(p,c.box)<=130);
 const cover=[...skylineCard.covers,...possibleCards.flatMap(c=>c.covers??[])];
 const raw=[],admitted=[],audit=[];let stockVertex=0,stockTriangles=0,taggedVertices=0,srcNear=0,excluded=0;
 for(const id of inOrder(cells.ids)){
  const gate=srcMap.get(id);if(!gate)continue;const near=gate.near,center=cellMid(id),local=cover.filter(({min,max})=>center.x-32<=max.x&&center.x+32>=min.x&&center.y-32<=max.y&&center.y+32>=min.y&&center.z-32<=max.z&&center.z+32>=min.z);
  const absent=b=>(near&&b.since)||(!near&&!showsFar(b))||coveredBy(b.was??b,local);
  const boxes=cells.solid(id).boxes.filter(b=>!absent(b)),m=cells.make(id,absent).mesh;
  assert.equal(sha(m),gate.stockHash,'exact fresh source bytes '+id);assert.equal(m.pos.length/3>=boxes.length*24,true);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<m.pos.length;i++){const v=m.pos[i]+m.at[i%3];min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v)}
  if(!frustum.intersectsBox(new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max)))){excluded++;continue}
  const tag=new Float32Array(m.pos.length/3);let marked=0;
  for(let i=0;i<boxes.length;i++){
   const b=boxes[i],p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null,e=p&&accepted.get(Number(p.id));
   if(near||!e||e.cell!==id||b.nth!==e.nth||!([18,19].includes(b.paint?.as)))continue;
   const a=[b.x,b.y,b.z,b.hx,b.hy,b.hz],check=[...e.center,...e.half];assert(a.every((x,j)=>Math.abs(x-check[j])<1e-8),'owner exact '+p.id)
   const faceTag=[];
   for(const f of [0,1,2,4,5]){
    const mark=f===2?1:2,width=f<=1?b.hz*2:b.hx*2,depth=f===2?b.hz*2:b.hy*2;
    const w=Math.round(width*10),d=Math.round(depth*10);assert(w>=1&&w<=2047&&d<=2047);
    if(d<1)continue;
    const k=mark*4194304+w*2048+d;assert(k<16777216);
    for(let j=i*24+f*4;j<i*24+f*4+4;j++){assert.equal((m.nrm[j*4+3]&127),b.paint.as);tag[j]=k;marked++}
    faceTag.push({face:f,mark,width,depth,encoded:k});
   }
   admitted.push({owner:e.owner,group:e.group,cell:id,nth:e.nth,center:e.center,half:e.half,stockPaint:e.paint,taggedFaces:faceTag});
  }
  // No unselected, near or underside vertices tagged. All original source attribute bytes identical.
  assert.equal(tag.length,m.pos.length/3);if(near)assert(!tag.some(x=>x!==0));
  taggedVertices+=marked;stockVertex+=m.pos.length/3;stockTriangles+=m.idx.length/3;srcNear+=Number(near);
  raw.push({id,near,stockHash:gate.stockHash,stockRoom:{vertices:m.pos.length/3,indices:m.idx.length},stock:{pos:b64(m.pos),nrm:b64(m.nrm),paint:m.paint?b64(m.paint):null,idx:b64(m.idx),at:m.at},tag:b64(tag),tagHash:createHash('sha256').update(buf(tag)).digest('hex'),marked});
  audit.push({id,near,stockHash:gate.stockHash,tagHash:raw.at(-1).tagHash,triangles:m.idx.length/3,vertices:m.pos.length/3,taggedVertices:marked});
 }
 const data={nativeInfo,camera:{...cam,near:.1},viewOffset:{virtualWidth:640,virtualHeight:400,x:0,y:0,width:640,height:400},palette:city.palette,rows:raw};
 const bytes=gzipSync(JSON.stringify(data),{level:4});writeFileSync(join(out,lens+'.json.gz'),bytes);
 const rec={nativeInfo,lens,cam,sourceStockCells:srcMap.size,frustumSourceCells:raw.length,nearUnchangedSourceCells:srcNear,excludedCells:excluded,stockVertex,stockTriangles,originalNativeBytes:raw.reduce((s,x)=>s+Math.floor(x.stock.pos.length*3/4)+Math.floor(x.stock.nrm.length*3/4)+Math.floor(x.stock.idx.length*3/4)+Math.floor((x.stock.paint?.length??0)*3/4),0),taggedVertices,admittedOwnerCount:admitted.length,admitted,sourceCellReceipt:audit,dataSHA256:createHash('sha256').update(bytes).digest('hex')};receipt.push(rec);
 console.log(lens,raw.length,stockTriangles,admitted.length,taggedVertices,'gz',bytes.length);
}
writeFileSync(join(out,'gpu-input-receipt.json'),JSON.stringify({scope:'Current native Cells.make exact source stock hashes from independent CPU first-hit source extraction; source frustum culls complete original native bounds. Tag is opt-in, only source whole original FAR roof or side face, no near/underside/other paint, source unchanged. No actual GPU proof yet.',sourcePin:nativeInfo.source,receipt,sourceHashes:currentHashes()},null,2));
