import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,city,currentHashes} from './native.mjs'
const THREE=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'build/three.webgpu.js')));
const {CellStream}=await mod('src/core/stream.ts'),{CARDS,settle,away}=await mod('src/zone/city/district.ts'),{coveredBy}=await mod('src/zone/city/blocks.ts'),{skylineCard}=await mod('src/zone/city/skyline.ts');settle(()=>true)
const p=process.argv[4],out=process.argv[5],src=process.argv[6]
const fit=JSON.parse(gunzipSync(readFileSync(join(p,'placements.json.gz'))));const shots=JSON.parse(readFileSync(src));const stream=new CellStream({}, {has:id=>cells.has(id)});const d=JSON.parse(gunzipSync(readFileSync(join(p,'source-native-major.json.gz'))))
const pieces=[...new Set(fit.map(r=>r.piece))]
const boxMap=new Map();
for(const r of fit){const c=r.cell,b=cells.solid(c).boxes.find(b=>b.nth===r.row&&city.city.pieces[b.piece]?.id===r.piece&&JSON.stringify([b.x,b.y,b.z])===JSON.stringify(r.center)&&JSON.stringify([b.hx,b.hy,b.hz])===JSON.stringify(r.half));assert(b);boxMap.set(r,b)}
const scores=[]
for(const s of shots){
 const eye=s.eye??s.eyes,at=s.target,h=s.hero??s.feet??{x:eye[0],y:eye[1]-3,z:eye[2]},near=stream.wanted(h,{x:0,y:0,z:0}), e={x:eye[0],y:eye[1],z:eye[2]}
 const risk=CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130)
 const cam=new THREE.PerspectiveCamera(s.fov,1.6,.1,2400);cam.position.fromArray(eye);if(s.quat)cam.quaternion.fromArray(s.quat);else cam.lookAt(new THREE.Vector3(...at));cam.updateMatrixWorld()
 const F=new THREE.Vector3();cam.getWorldDirection(F)
 const ok={}
 for(const id of pieces){
  const rr=fit.filter(r=>r.piece===id);let held=false,lo=[1,1],hi=[-1,-1],n=0
  for(const r of rr){
   const b=boxMap.get(r);if(near.has(r.cell)||!showsFar(b)||!showsFar(b,THIN_PHONE)||risk.some(c=>coveredBy(b.was??b,c.covers))||coveredBy(b.was??b,skylineCard.covers)){held=true;break}
   const T=new THREE.Quaternion(...['x','y','z','w'].map(k=>r.rot[k]))
   for(const a of [-1,1])for(const b1 of [-1,1])for(const c of [-1,1]){
    const v=new THREE.Vector3(a*r.half[0],b1*r.half[1],c*r.half[2]).applyQuaternion(T).add(new THREE.Vector3(...r.center))
    if(v.clone().sub(cam.position).dot(F)<1)continue;n++
    v.project(cam);lo[0]=Math.min(lo[0],v.x);lo[1]=Math.min(lo[1],v.y);hi[0]=Math.max(hi[0],v.x);hi[1]=Math.max(hi[1],v.y)
   }
  }
  const area=held||!n?0:Math.max(0,Math.min(1,hi[0])-Math.max(-1,lo[0]))*Math.max(0,Math.min(1,hi[1])-Math.max(-1,lo[1]))*960*600/4;
  ok[id]=held?0:Math.round(area)
 }
 if(Object.values(ok).some(x=>x>0))scores.push({s,ok,total:Object.values(ok).reduce((a,b)=>a+b,0)})
}
const result={groups:Object.fromEntries(pieces.map(id=>[id,scores.sort((a,b)=>b.ok[id]-a.ok[id]).filter(q=>q.ok[id]>0).slice(0,5).map(x=>({id:x.s.id,area:x.ok[id],total:x.total}))])),top:scores.sort((a,b)=>b.total-a.total).slice(0,8).map(x=>({id:x.s.id,ok:x.ok,total:x.total}))}
console.log(JSON.stringify(result,null,2))
writeFileSync(out,JSON.stringify({scores:result,all:scores.map(x=>({s:x.s,ok:x.ok,total:x.total}))},null,2))
