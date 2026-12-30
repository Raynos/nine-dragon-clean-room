import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {runInNewContext} from 'node:vm'
import {gunzipSync} from 'node:zlib'
import {cells,mod,showsFar,nativeInfo,city,gitRead,currentHashes} from './native.mjs'
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')))
const {CellStream}=await mod('src/core/stream.ts'),{toGeometry}=await mod('src/page/draw.ts')
const [pub,out]=process.argv.slice(4),fit=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz'))))
const targets=new Map(fit.map(m=>[[m.source.cell,m.source.row,m.source.piece].join('|'),m.source]))
const shots=[],MEDIA_SECTIONS={},MS={save:level=>level,lens(_m,_a,pos,at,o){return{pos,at,o}},behind(_m,_a,mark,o){return{mark,o}},along(pos,facing,pitch,d=20){const f=facing*Math.PI/180,p=pitch*Math.PI/180;return [pos[0]+Math.sin(f)*Math.cos(p)*d,pos[1]+Math.sin(p)*d,pos[2]+Math.cos(f)*Math.cos(p)*d]}}
runInNewContext(gitRead('tools/media/shots/golden.js').toString(),{MS,MEDIA_SECTIONS,MEDIA_SHOTS:shots},{timeout:1000})
const s=await shots.find(x=>x.id==='golden/hanging-houses').setup(null,null)
assert.equal(JSON.stringify(s.pos),JSON.stringify([-125,360,-60]));assert.equal(JSON.stringify(s.at),JSON.stringify([-190,350,-110]))
const {EVERY,away,NEAR,FAR}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts');const [card,...mark]=s.o.him.split('/');const hero=EVERY.find(c=>c.id===card).spots[mark.join('/')].at;assert.deepEqual(hero,{x:-166,y:372.05,z:-90.4});const stream=new CellStream({}, {has:id=>cells.has(id)}),near=stream.wanted(hero,{x:0,y:0,z:0})
const cam=new THREE.PerspectiveCamera(s.o.fov,1.6,.1,2400);cam.position.fromArray(s.pos);cam.lookAt(new THREE.Vector3(...s.at));cam.updateMatrixWorld()
const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
const coverRisk=[];const rows=[];let vtotal=0,itotal=0,fullTriangles=0,cutRows=0;const admitted=[]
function key(id,b){return [id,b.nth,city.city.pieces[b.piece]?.id].join('|')}
function exact(id,b){const r=targets.get(key(id,b));return r&&showsFar(b)&&!b.was&&!b.hull&&!b.inside&&[b.x,b.y,b.z].every((x,i)=>Math.abs(x-r.center[i])<1e-7)&&[b.hx,b.hy,b.hz].every((x,i)=>Math.abs(x-r.half[i])<1e-7)}
const alternatives=new Map();for(const id of cells.ids){for(const b of cells.solid(id).boxes){const k=key(id,b);if(targets.has(k)&&!exact(id,b)){const a=alternatives.get(k)??[];a.push({center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],far:showsFar(b),was:!!b.was,hull:!!b.hull});alternatives.set(k,a)}}}
const allExact=[],held=[]
for(const id of cells.ids){
 const inNear=near.has(id),accepted=b=>inNear||showsFar(b),stock=cells.make(id,b=>!accepted(b)).mesh
 const g=toGeometry(stock);g.computeBoundingBox();const bbox=g.boundingBox.clone().translate(new THREE.Vector3(...stock.at));g.dispose();if(!frustum.intersectsBox(bbox))continue
 const bs=cells.solid(id).boxes.filter(accepted),isTarget=b=>exact(id,b)&&!(inNear&&alternatives.has(key(id,b)))
 for(const b of bs.filter(b=>exact(id,b))){const k=key(id,b);allExact.push([id,b.nth,city.city.pieces[b.piece]?.id,inNear]);if(inNear&&alternatives.has(k))held.push({key:k,alternates:alternatives.get(k)})}
 for(const b of bs.filter(isTarget)){admitted.push([id,b.nth,city.city.pieces[b.piece]?.id,inNear]);const covers=EVERY.filter(c=>c.covers&&coveredBy(b.was??b,c.covers)).map(c=>({id:c.id,distanceFromEye:away({x:s.pos[0],y:s.pos[1],z:s.pos[2]},c.box),distanceFromHero:away(hero,c.box)}));coverRisk.push({cell:id,row:b.nth,piece:city.city.pieces[b.piece]?.id,covers})}
 cutRows+=bs.filter(isTarget).length;fullTriangles+=stock.idx.length/3
 const cm=cells.make(id,b=>!accepted(b)||isTarget(b)).mesh
 rows.push(cm);vtotal+=cm.pos.length/3;itotal+=cm.idx.length
}
const palette=city.palette.map(v=>[16,8,0].map(k=>Math.min(.9,(((v>>k)&255)/255)*.95)))
const tone=[[.38,.39,.38],[.49,.46,.40],[.35,.48,.33],[.62,.36,.29],[.40,.46,.38]]
const positions=new Float32Array(vtotal*3),colors=new Float32Array(vtotal*3),indices=new Uint32Array(itotal)
let v=0,i=0
for(const m of rows){const base=v;for(let k=0;k<m.pos.length/3;k++){for(let j=0;j<3;j++)positions[v*3+j]=m.pos[k*3+j]+m.at[j];const kind=(m.nrm[k*4+3]&255)&127,rgb=kind<5?tone[kind]:(palette[m.paint?.[k*3]??0]??tone[1]);colors.set(rgb,v*3);v++}for(const q of m.idx)indices[i++]=q+base}
assert.equal(v,vtotal);assert.equal(i,itotal);assert.equal(fullTriangles-itotal/3,cutRows*12)
for(const [n,data] of [['pos',positions],['rgb',colors],['idx',indices]])writeFileSync(join(out,'route-context-'+n+'.bin'),Buffer.from(data.buffer))
const rec={source:nativeInfo,route:{id:'golden/hanging-houses',eye:s.pos,target:s.at,fov:s.o.fov,aspect:1.6,hero,sourceScriptSha:currentHashes()['tools/media/shots/golden.js']},frustumCells:rows.length,sourceStockTriangles:fullTriangles,contextTriangles:itotal/3,targetRowsInFrustum:cutRows,admitted,allExact,held,strictFarAllowed:allExact.filter(r=>!r[3]).length,coverRisk,districtThresholds:{NEAR,FAR},dependencies:currentHashes(),scope:'Exact source-native full packed frustum; native stock near cell and far admission, no loaded district dress or gameplay. Target structural source rows removed only for matched source proxy replacement. Selected exact full OBB rows only; all near rows with alternate cut siblings held. All actual targets near stream, so this is a hypothetical inspection of only uncut source rows; no direct far-only runtime exposure proved. Never enable near without a live admission/hand-off and source exact mask, especially cut siblings.'}
writeFileSync(join(pub,'route-proof.json'),JSON.stringify(rec,null,2)+'\n');console.log({cells:rows.length,stockTriangles:fullTriangles,cutRows,eye:s.pos,at:s.at,fov:s.o.fov})
