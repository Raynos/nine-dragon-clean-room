import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {cells,mod,showsFar,nativeInfo,city,currentHashes,gitRead} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts'),{joinMesh}=await mod('src/page/cells.ts');
const {CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true);
const [pub,out,routeFile]=process.argv.slice(4),shots=JSON.parse(readFileSync(routeFile)),fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz'))));
const all={};for(const n of ['stock-target','candidate'])for(const [part,Cls] of [['pos',Float32Array],['rgba',Float32Array],['idx',Uint32Array],['tags',Uint8Array]]){const b=readFileSync(join(out,n+'-'+part+'.bin'));all[n+'-'+part]=new Cls(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))}
let sc=0,cc=0,st=0,ct=0;
for(const r of fit){r.stockStart=sc;r.stockTriStart=st;r.candStart=cc;r.candTriStart=ct;sc+=24;cc+=r.candidateVertices;st+=r.stockTriangles;ct+=r.candidateTriangles}
const targets=new Map(fit.map(r=>[[r.cell,r.row,r.piece].join('|'),r]));assert.equal(targets.size,9)
const stream=new CellStream({}, {has:id=>cells.has(id)});
const palette=city.palette.map(v=>[16,8,0].map(k=>(((v>>k)&255)/255)**2.2));const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
function key(id,b){return [id,b.nth,city.city.pieces[b.piece]?.id].join('|')}
const recs=[];
for(const s of shots.filter(x=>['golden/train-bridge','golden/mills','zone/hanging-village'].includes(x.id))){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]}, near=stream.wanted(h,{x:0,y:0,z:0});const e={x:eye[0],y:eye[1],z:eye[2]};
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130);
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
 const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 let v=0,tris=0,shown=0;let targetRows=[],held=[];
 // Every streamed fragment of a source piece must pass before changing any fragment.
 // A mixed near/FAR or possible dress cover holds the entire piece, avoiding cross-cell half-box/half-open seams.
 const badPieces=new Map();
 for(const r of fit){
  const c=r.cell, b=cells.solid(c).boxes.find(b=>key(c,b)===[r.cell,r.row,r.piece].join('|')&&JSON.stringify([b.x,b.y,b.z])===JSON.stringify(r.center)&&JSON.stringify([b.hx,b.hy,b.hz])===JSON.stringify(r.half));
  assert.ok(b,'exact source fragment not found: '+r.cell+'/'+r.row+'/'+r.piece)
  const covers=risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);
  if(near.has(c)||!showsFar(b)||covers.length||skyline){const k=String(r.piece);if(!badPieces.has(k))badPieces.set(k,[]);badPieces.get(k).push({cell:c,near:near.has(c),far:showsFar(b),covers,skyline})}
 }

 const id=s.id.replace('/','-');
 for(const p of ['pos','rgba','idx'])writeFileSync(join(out,'context-'+p+'.bin'),'');
 for(const c of cells.ids){
  const inNear=near.has(c),accepted=b=>inNear||showsFar(b),stock=cells.make(c,b=>!accepted(b)).mesh,g=toGeometry(stock);g.computeBoundingBox();
  if(!fr.intersectsBox(g.boundingBox.clone().translate(new THREE.Vector3(...stock.at)))){g.dispose();continue}g.dispose();
  shown++;const eligible=new Set();
  for(const b of cells.solid(c).boxes.filter(accepted)){
   const k=key(c,b),r=targets.get(k);if(!r)continue
   assert.deepEqual(r.center,[b.x,b.y,b.z]);assert.deepEqual(r.half,[b.hx,b.hy,b.hz]);assert.equal(r.pieceIndex,b.piece);assert.equal(r.paint.as,b.paint.as);
   const m=joinMesh([b],undefined,[0,0,0]);const hash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex');assert.equal(hash,r.nativeHash);
   const covers=risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id),skyline=coveredBy(b.was??b,skylineCard.covers);
   if(badPieces.has(String(r.piece))){held.push({key:k,inNear,covers,skyline,wholePieceHeld:badPieces.get(String(r.piece))});continue}
   eligible.add(k);targetRows.push(r);
  }
  const m=eligible.size?cells.make(c,b=>!accepted(b)||eligible.has(key(c,b))).mesh:stock;
  const count=m.pos.length/3,pos=new Float32Array(count*3),col=new Float32Array(count*4),idx=new Uint32Array(m.idx.length);
  for(let k=0;k<count;k++){
   for(let j=0;j<3;j++)pos[k*3+j]=m.pos[k*3+j]+m.at[j];
   const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);col.set([...rgb,1],k*4);
  }
  for(let k=0;k<idx.length;k++)idx[k]=m.idx[k]+v;
  for(const [name,a] of [['pos',pos],['rgba',col],['idx',idx]])appendFileSync(join(out,'context-'+name+'.bin'),Buffer.from(a.buffer));
  v+=count;tris+=idx.length/3;
 }
 assert.equal(new Set(targetRows.map(r=>[r.cell,r.row,r.piece].join('|'))).size,targetRows.length)
 for(const name of ['stock-target','candidate']){
  const cand=name==='candidate',V=[],C=[],I=[],T=[];let v=0;
  for(const r of targetRows){
   const off=cand?r.candStart:r.stockStart, n=cand?r.candidateVertices:24, triOff=cand?r.candTriStart:r.stockTriStart, count=cand?r.candidateTriangles:r.stockTriangles;
   V.push(all[name+'-pos'].slice(off*3,(off+n)*3));C.push(all[name+'-rgba'].slice(off*4,(off+n)*4));
   I.push(all[name+'-idx'].slice(triOff*3,(triOff+count)*3).map(k=>k-off+v));T.push(all[name+'-tags'].slice(triOff,triOff+count));v+=n;
  }
  const joinarr=(arr,Cls)=>{let n=arr.reduce((s,a)=>s+a.length,0),b=new Cls(n),i=0;for(const a of arr){b.set(a,i);i+=a.length}return b};
  for(const [part,a,Cls] of [['pos',V,Float32Array],['rgba',C,Float32Array],['idx',I,Uint32Array],['tags',T,Uint8Array]])writeFileSync(join(out,'view-'+name+'-'+part+'.bin'),Buffer.from(joinarr(a,Cls).buffer))
 }
 const proof={route:s,nearCount:near.size,riskCardCount:risk.length,wholePiecesHeld:Object.fromEntries(badPieces),held,targetKeys:targetRows.map(r=>({cell:r.cell,row:r.row,piece:r.piece,group:r.group,nativeHash:r.nativeHash})),contextTriangles:tris,contextCells:shown};
 console.log(id,proof.targetKeys.length,held.length,tris)
 execFileSync(join(out,'raster'),[out,id,1280,800,...eye,...at,s.fov].map(String),{stdio:'inherit'});
 for(const p of ['pos','rgba','idx'])unlinkSync(join(out,'context-'+p+'.bin'))
 for(const n of ['stock-target','candidate'])for(const p of ['pos','rgba','idx','tags'])unlinkSync(join(out,'view-'+n+'-'+p+'.bin'))
 recs.push(proof)
}
for(const p of ['pages/city/look.ts','src/look/surface.ts','src/zone/city/open.ts','src/zone/city/stream.ts','src/page/pieces.ts','src/page/kinds.ts'])gitRead(p)
writeFileSync(join(pub,'route-proof.json'),JSON.stringify({source:nativeInfo,sourceHashes:currentHashes(),routes:recs,scope:'Actual native source geometry; camera source poses, stock desktop near/far and conservative district/skyline cover suppression. Render-only CPU comparison, no actual district dressing, game shaders, collision or live render.'},null,2)+'\n')
