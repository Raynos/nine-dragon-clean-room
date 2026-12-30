import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {root,loaded,target} from './hooks.mjs'
const mod=p=>import(pathToFileURL(join(root,p)))
const {Cells,joinMesh}=await mod('src/page/cells.ts')
const {showsFar,THIN_PHONE}=await mod('src/far/far.ts')
const {isPacked,unpackCity}=await mod('src/page/city-pack.ts')
const {builtCity}=await mod('src/page/city-file.ts')
const {undress}=await mod('src/zone/city/undress.ts')
const {hollows}=await mod('src/zone/city/bodies.ts')
const {cutRooms}=await mod('src/zone/city/cut.ts')
const {roomOfRow}=await mod('src/zone/city/cuts.ts')
const {thrown,washOf}=await mod('src/fronts/plain.ts')
const readbin=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show',target+':'+p],{maxBuffer:16*1024*1024})}
const read=p=>JSON.parse(readbin(p).toString())
const packed=readFileSync(process.argv[3]),releaseSha256=createHash('sha256').update(packed).digest('hex')
assert.equal(releaseSha256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c')
const raw=gunzipSync(packed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString())
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json')
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids)
const cuts=read('src/zone/city/cuts/878defec.json');cutRooms(built.geo.solids,cuts.map(roomOfRow))
const cells=new Cells(built,new Map()),active=city.city.pieces
const hit=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),hitKeys=new Set(hit.rows.filter(r=>String(r.group)==='5053'&&r.viewScore>0).map(r=>r.row))
const targets=[],mapped=new Set()
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?active[b.piece]:null;
 if(p?.g!=='5053'||b.paint?.as!==80||b.hull||b.inside||!showsFar(b)||!showsFar(b,THIN_PHONE)||!b.paint?.pitch||Math.abs(b.rot?.x??0)>1e-7||Math.abs(b.rot?.z??0)>1e-7)continue
 const mesh=joinMesh([b],undefined,[0,0,0]);assert.equal(mesh.paint.length,72)
 const sha=createHash('sha256');for(const z of [mesh.pos,mesh.nrm,mesh.idx,mesh.paint])sha.update(Buffer.from(z.buffer));const meshHash=sha.digest('hex')
 for(const face of [0,1,4,5]){
   const ids=[0,1,2,3].map(i=>face*4+i),coords=ids.map(i=>mesh.paint[i*3+1]),own=mesh.paint[ids[0]*3+2]
   const corners=ids.map(i=>Array.from(mesh.pos.slice(i*3,i*3+3))),normal=Array.from(mesh.nrm.slice(ids[0]*4,ids[0]*4+3)).map(v=>v/127)
   assert(ids.every(i=>mesh.paint[i*3+2]===own))
   const low=Math.min(...coords),high=Math.max(...coords),y0=b.y-b.hy,y1=b.y+b.hy;if(high<=low)continue;
   const bays=[];
   for(let j=Math.floor(y0/3.2);j<=Math.floor(y1/3.2);j++)for(let i=low;i<high;i++){
     const t=thrown(i,j,own,j*3.2);bays.push({i,j,...t,base:washOf(.5,j*3.2,city.palette[b.paint.tint])})
   }
   targets.push({piece:p.id,activePieceIndex:b.piece,row:b.nth,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],paint:b.paint,face,facePos:corners,faceCoord:coords,normal,coords:[low,high],own,bays,meshHash,priorHit:hitKeys.has(b.nth)})
   if(hitKeys.has(b.nth))mapped.add(b.nth)
 }
}
assert.equal(mapped.size,4);const receipt={pin:target,group:'5053',releaseSha256,sourceFaces:targets.length,sourceRows:new Set(targets.map(x=>x.row)).size,priorHitRowsMapped:mapped.size,sourceCuts:cuts.length,addedTriangles:0,scope:'Current exact native paint/owner/geometry; CPU Thrown nominal masks. No renderer shader integration or current live exposure proof.'};
writeFileSync(process.argv[5],gzipSync(JSON.stringify({receipt,targets}),{level:9}));console.log(receipt)
