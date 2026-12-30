import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';import {execFileSync} from 'node:child_process';
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,city,currentHashes,gitRead} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{joinMesh}=await mod('src/page/cells.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const [pub,out]=process.argv.slice(4),shots=JSON.parse(readFileSync(join(pub,'source-lenses.json'))),data=JSON.parse(gunzipSync(readFileSync(join(pub,'roof-source-owners.json.gz'))));
const selected=new Map(data.rows.map(r=>[[r.cell,r.row,r.piece].join('|'),r]));assert.equal(selected.size,32);const key=(c,b)=>[c,b.nth,city.city.pieces[b.piece]?.id].join('|');
const stream=new CellStream({}, {has:id=>cells.has(id)});const palette=city.palette.map(v=>[16,8,0].map(k=>(((v>>k)&255)/255)**2.2));const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const guards=[];let exact=0;
for(const r of data.rows){
 const boxes=cells.solid(r.cell).boxes,b=boxes.find(x=>key(r.cell,x)===[r.cell,r.row,r.piece].join('|'));assert.ok(b);assert.deepEqual([b.x,b.y,b.z],r.center);assert.deepEqual([b.hx,b.hy,b.hz],r.half);assert.deepEqual(b.paint,r.paint);assert.deepEqual(b.rot??null,r.rot);
 assert.ok(!b.was&&!b.near&&!b.inside&&!b.hull&&!b.since&&!coveredBy(b,skylineCard.covers));
 const m=joinMesh([b],undefined,[0,0,0]);assert.equal(createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex'),r.nativeHash);
 assert.equal(r.nativeMesh.top.length,2);
 for(const [tier,filter] of [['full',()=>true],['desktop',showsFar],['phone',x=>showsFar(x,THIN_PHONE)]]){
  // showsFar second argument must not receive filter's index.
  const a=boxes.filter(x=>filter(x)),i=a.indexOf(b),full=cells.make(r.cell,x=>!filter(x)).mesh,local=joinMesh([b],undefined,full.at);assert(i>=0);assert.deepEqual([...full.pos.slice(i*72,i*72+72)],[...local.pos]);assert.deepEqual([...full.nrm.slice(i*96,i*96+96)],[...local.nrm]);assert.deepEqual([...full.paint.slice(i*72,i*72+72)],[...local.paint]);exact++;
 }
 guards.push(r.piece);
}
const time=[];
for(const s of shots){
 const eye=s.eye,at=s.target,h=s.hero,near=stream.wanted(h,{x:0,y:0,z:0}),e={x:eye[0],y:eye[1],z:eye[2]},risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);if(s.quat)cam.quaternion.fromArray(s.quat);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const id=s.id.replace('/','-'),prefix=join(out,id);for(const n of ['pos','rgba','idx','tags'])writeFileSync(prefix+'-'+n+'.bin','');
 let v=0,tri=0,marked=0;const admitted=[],held=[];let contextCells=0;const geoHashes=createHash('sha256');
 for(const c of cells.ids) {
  const inNear=near.has(c),accepted=b=>inNear||showsFar(b),stock=cells.make(c,b=>!accepted(b)).mesh,g=toGeometry(stock);g.computeBoundingBox();if(!fr.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...stock.at)))){g.dispose();continue;}g.dispose();contextCells++;
  const count=stock.pos.length/3,pos=new Float32Array(count*3),col=new Float32Array(count*4),idx=new Uint32Array(stock.idx.length),tags=new Uint8Array(stock.idx.length/3),active=cells.solid(c).boxes.filter(accepted);
  for(let k=0;k<count;k++){for(let j=0;j<3;j++)pos[k*3+j]=stock.pos[k*3+j]+stock.at[j];const kind=stock.nrm[k*4+3]&127,rgb=kind<5?tone[kind]:(palette[stock.paint?.[k*3]??0]??tone[1]);col.set([...rgb,1],k*4);}
  for(let k=0;k<stock.idx.length;k++)idx[k]=stock.idx[k]+v;
  for(let j=0;j<active.length;j++){const b=active[j],r=selected.get(key(c,b));if(!r)continue;const covers=risk.filter(card=>coveredBy(b.was??b,card.covers)).map(c=>c.id);if(inNear||covers.length){held.push({piece:r.piece,inNear,covers});continue;}
   let n=0;for(let k=j*12;k<(j+1)*12;k++){const i0=stock.idx[k*3],i1=stock.idx[k*3+1],i2=stock.idx[k*3+2];if([i0,i1,i2].every(a=>stock.nrm[a*4+1]===127&&Math.abs(pos[a*3+1]-250)<1e-4)){tags[k]=1;n++;}}
   assert.equal(n,2);marked+=n;admitted.push({piece:r.piece,row:r.row,cell:r.cell,nativeHash:r.nativeHash,markedTriangles:n});
  }
  for(const [n,a] of [['pos',pos],['rgba',col],['idx',idx],['tags',tags]]){const b=Buffer.from(a.buffer);appendFileSync(prefix+'-'+n+'.bin',b);if(n!=='tags')geoHashes.update(b);}
  v+=count;tri+=idx.length/3;
 }
 execFileSync(join(out,'raster-roof'),[prefix,1280,800,...eye,...at,s.fov,...(s.up??[0,1,0])].map(String),{stdio:'inherit'});
 for(const n of ['pos','rgba','idx','tags'])unlinkSync(prefix+'-'+n+'.bin');
 time.push({id:s.id,source:s,stockGeometrySHA256:geoHashes.digest('hex'),candidateGeometryExactlySame:true,contextCells,contextTriangles:tri,markedTopTriangles:marked,admitted,held});console.log(id,marked,tri)
}
for(const p of ['pages/city/look.ts','pages/city/facade.ts','src/page/draw.ts','src/page/cells.ts','src/draw/whole.ts','src/zone/city/open.ts'])gitRead(p);
writeFileSync(join(pub,'native-render-receipt.json'),JSON.stringify({source:nativeInfo,fullDesktopPhoneExactSourceChecks:exact,guardedOwners:guards.length,routes:time,sourceHashes:currentHashes(),scope:'Same stock native geometry and mask; only selected first-hit top-face pixels receive material. CPU simplified palette and lighting, not real GPU material or game screenshot.'},null,2)+'\n');
