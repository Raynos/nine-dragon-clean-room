import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {cells,mod,showsFar,nativeInfo,city,gitRead,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const [pub,out,areaFile]=process.argv.slice(4);
const shots=[], MEDIA_SECTIONS={};
const MS={save:level=>level,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d]}};
runInNewContext(gitRead('tools/media/shots/golden.js').toString(),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:shots},{timeout:1000});
const s=await shots.find(x=>x.id==='golden/train-bridge').setup(null,null);
const pos=s.pos,at=s.at,hero=[pos[0],pos[1]-3,pos[2]];
assert.deepEqual(JSON.stringify(pos),JSON.stringify([70,290,60]));assert.deepEqual(JSON.stringify(at),JSON.stringify([0,270,-120]));assert.equal(s.o.fov,54);
const inspectAt=[-30,250,0], inspectFov=31;
const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
function cam(a,fov){const c=new THREE.PerspectiveCamera(fov,1.6,.1,2400);c.position.fromArray(pos);c.lookAt(new THREE.Vector3(...a));c.updateMatrixWorld();return c}
const cams=[cam(at,s.o.fov),cam(inspectAt,inspectFov)];
const frustums=cams.map(c=>new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)));
const fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz')))),targets=new Map(fit.map(q=>[[q.cell,q.row,q.piece].join('|'),q]));
assert.equal(targets.size,fit.length);
const rows=[];let vtotal=0,itotal=0,fullTriangles=0,cutRows=0,wideCells=0,wideTriangles=0;
function key(id,b){return [id,b.nth,city.city.pieces[b.piece]?.id].join('|')}
const current=new Set();
for(const id of cells.ids){
 const inNear=near.has(id), accepted=b=>inNear||showsFar(b), stock=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(stock);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...stock.at));
 const viewed=frustums.map(f=>f.intersectsBox(bbox)); if(!viewed.some(Boolean)){g.dispose();continue;}
 if(viewed[0]){wideCells++;wideTriangles+=stock.idx.length/3}
 const bs=cells.solid(id).boxes.filter(accepted);
 const isTarget=b=>targets.has(key(id,b));
 for(const b of bs.filter(isTarget)){
  const k=key(id,b),f=targets.get(k);assert.deepEqual(f.center,[b.x,b.y,b.z]);assert.deepEqual(f.half,[b.hx,b.hy,b.hz]);assert.equal(f.pieceIndex,b.piece);current.add(k)
 }
 cutRows+=bs.filter(isTarget).length;fullTriangles+=stock.idx.length/3;
 const cm=cells.make(id,b=>!accepted(b)||isTarget(b)).mesh;rows.push(cm);vtotal+=cm.pos.length/3;itotal+=cm.idx.length;g.dispose();
}
const palette=city.palette.map(v=>[16,8,0].map(k=>(((v>>k)&255)/255)**2.2));
const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const positions=new Float32Array(vtotal*3),colors=new Float32Array(vtotal*4),indices=new Uint32Array(itotal);let v=0,i=0;
for(const m of rows){const base=v;for(let k=0;k<m.pos.length/3;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++}for(const q of m.idx)indices[i++]=q+base;}
assert.equal(v,vtotal);assert.equal(i,itotal);assert.equal(fullTriangles-itotal/3,cutRows*12);
for(const [n,data] of [['pos',positions],['rgba',colors],['idx',indices]])writeFileSync(join(out,'context-'+n+'.bin'),Buffer.from(data.buffer));
const rank=JSON.parse(readFileSync(areaFile));const previousRankPin=rank.pin;
const gs=rank.ranked.filter(g=>['group:8','group:9','group:17','group:18','group:184'].includes(g.key));const a={rows:gs.flatMap(g=>g.rows),total:gs.reduce((s,g)=>s+g.total,0),wall:gs.reduce((s,g)=>s+g.wall,0),clear:gs.reduce((s,g)=>s+g.clear,0)};assert.equal(gs.length,5);
let pix=0,wall=0;const per={};const verified=[];
for(const q of a.rows){const k=[q.cell,q.row,q.piece].join('|');const f=targets.get(k);if(!f)continue;assert.deepEqual(q.center,f.center);assert.deepEqual(q.half,f.half);pix+=q.pixels;wall+=q.wallPixels;per[f.design]=(per[f.design]??0)+q.pixels;verified.push([k,q.pixels]);}
const rec={source:nativeInfo,route:{id:'golden/train-bridge',eye:pos,target:at,fov:s.o.fov,aspect:1.6,sourceScriptSha:currentHashes()['tools/media/shots/golden.js']},inspection:{eye:pos,target:inspectAt,fov:inspectFov,scope:'same source eye, reaimed detail, not authored lens'},wideFrustumCells:wideCells,wideStockTriangles:wideTriangles,unionFrustumCells:rows.length,unionStockTriangles:fullTriangles,unionContextTriangles:itotal/3,targetRowsInFrustum:cutRows,targetKeysChecked:current.size,stockCoverageFromPreviousIndependent960x600Raster:{pin:previousRankPin,fullRankSHA256:rank.sourceFullRankSHA256??createHash("sha256").update(readFileSync(areaFile)).digest("hex"),rankSubsetFile:"prior-camera-coverage.json",groupPixels:a.total,groupWallPixels:a.wall,groupClearPixels:a.clear,sourceFitIntersectionsPixels:pix,sourceFitIntersectionsWallPixels:wall,perFamilyPixels:per,sourceRows:verified},dependencies:currentHashes(),scope:'Exact current native Cells union of actual source authored train-bridge lens and previous rank positive exact source address equivalence and same-eye reaimed inspection, no live runtime district dressing, shader/lighting or collision modifications. Intersection pixels are source-row ownership, not candidate pixels changed.'};
writeFileSync(join(pub,'route-proof.json'),JSON.stringify(rec,null,2)+'\n');console.log({wideCells,wideTriangles,unionCells:rows.length,cutRows,pix,wall,per})
