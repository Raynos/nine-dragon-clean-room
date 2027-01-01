import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {root} from './hooks.mjs';
import {cells,mod,showsFar,nativeInfo,city,gitRead,currentHashes} from './native.mjs';
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts');
const [pub,out,oldProof]=process.argv.slice(4);
const prior=JSON.parse(gunzipSync(readFileSync(oldProof))).rows.filter(r=>String(r.group)==='5053'&&r.viewScore>0);
const shots=[], MEDIA_SECTIONS={};
const MS={save:level=>level,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d]}};
runInNewContext(gitRead('tools/media/shots/golden.js').toString(),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:shots},{timeout:1000});
const s=await shots.find(x=>x.id==='golden/train-bridge').setup(null,null);
const pos=s.pos,at=s.at,hero=[pos[0],pos[1]-3,pos[2]];
assert.deepEqual(JSON.stringify(pos),JSON.stringify([70,290,60]));assert.deepEqual(JSON.stringify(at),JSON.stringify([0,270,-120]));assert.equal(s.o.fov,54)
const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted({x:hero[0],y:hero[1],z:hero[2]},{x:0,y:0,z:0});
const cam=new THREE.PerspectiveCamera(s.o.fov,1.6,.1,2400);cam.position.fromArray(pos);cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld();
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz')))),mask=JSON.parse(gunzipSync(readFileSync(join(pub,'blindback-mask-addresses.json.gz')))).targets;
const targets=new Set([...fit,...mask].map(q=>[q.cell,q.row,q.piece].join('|')));
const refs=new Map([...fit,...mask].map(q=>[[q.cell,q.row,q.piece].join('|'),q]));
const hitTests=prior.flatMap(q=>q.samples['golden/train-bridge'].pts.map(p=>({row:q.row,piece:q.piece,i:p[0],j:p[1],point:p.slice(2,5),normal:p.slice(5,8),hit:null})));
assert.equal(hitTests.length,6);
const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), ray=new THREE.Raycaster(),p=new THREE.Vector3(),rows=[];let vtotal=0,itotal=0,fullTriangles=0,cutRows=0;
function key(id,b){return [id,b.nth,city.city.pieces[b.piece]?.id].join('|')}
for(const id of cells.ids){
 const inNear=near.has(id), accepted=b=>inNear||showsFar(b), stock=cells.make(id,b=>!accepted(b)).mesh;
 const g=toGeometry(stock);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...stock.at));if(!frustum.intersectsBox(bbox)){g.dispose();continue;}
 const m=new THREE.Mesh(g,mat);m.position.fromArray(stock.at);m.updateMatrixWorld();const bs=cells.solid(id).boxes.filter(accepted);
 for(const h of hitTests){
  ray.setFromCamera(new THREE.Vector2((h.i+.5)*2/36-1,1-(h.j+.5)*2/22),cam);
  if(!ray.ray.intersectBox(bbox,p))continue;
  const hit=ray.intersectObject(m)[0];if(!hit||h.hit&&h.hit.distance<=hit.distance)continue;
  const bi=Math.floor(hit.face.a/24),b=bs[bi];h.hit={distance:hit.distance,cell:id,row:b?.nth??null,piece:city.city.pieces[b?.piece]?.id??null,point:hit.point.toArray(),normal:hit.face.normal.toArray(),near:inNear};
 }
 const isTarget=b=>targets.has(key(id,b));
 cutRows+=bs.filter(isTarget).length;fullTriangles+=stock.idx.length/3;
 const cm=cells.make(id,b=>!accepted(b)||isTarget(b)).mesh;
 rows.push(cm);vtotal+=cm.pos.length/3;itotal+=cm.idx.length;g.dispose();
}
for(const h of hitTests){assert.equal(h.hit?.row,h.row);assert.equal(h.hit?.piece,h.piece);assert.equal(h.hit?.near,false);assert(Math.hypot(...h.hit.point.map((v,k)=>v-h.point[k]))<.018);}
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.85,(((v>>k)&255)/255)**2*1.2)));
const tone=[[.18,.18,.16],[.24,.22,.20],[.14,.25,.15],[.35,.15,.14],[.22,.25,.19]];
const positions=new Float32Array(vtotal*3),colors=new Float32Array(vtotal*4),indices=new Uint32Array(itotal);let v=0,i=0;
for(const m of rows){const base=v;for(let k=0;k<m.pos.length/3;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set([...rgb,1],v*4);v++}for(const q of m.idx)indices[i++]=q+base;}
assert.equal(v,vtotal);assert.equal(i,itotal);assert.equal(fullTriangles-itotal/3,cutRows*12);
for(const [n,data] of [['pos',positions],['rgba',colors],['idx',indices]])writeFileSync(join(out,'route-context-'+n+'.bin'),Buffer.from(data.buffer));
const rec={source:nativeInfo,route:{id:'golden/train-bridge',eye:pos,target:at,fov:s.o.fov,aspect:1.6,sourceScriptSha:currentHashes()['tools/media/shots/golden.js']},frustumCells:rows.length,stockTriangles:fullTriangles,contextTriangles:itotal/3,targetRowsInFrustum:cutRows,hitTests,dependencies:currentHashes(),scope:'Full source-native packed cell geometry and stock near/far filter with exact authored fixed lens; CPU ray validation; not live renderer, omissions include runtime adornments, district covering meshes and shaders.'};
writeFileSync(join(pub,'route-proof.json'),JSON.stringify(rec,null,2)+'\n');console.log({frustumCells:rows.length,stockTriangles:fullTriangles,targetRowsInFrustum:cutRows,hitTests:hitTests.length})
