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
const {nameOf}=await mod('src/fronts/plain.ts')
const {unpackLand}=await mod('src/zone/city/land.ts')
const readbin=p=>{loaded.add(p);return execFileSync('git',['-C',root,'show',target+':'+p],{maxBuffer:16*1024*1024})}
const read=p=>JSON.parse(readbin(p).toString())
const packed=readFileSync(process.argv[3]),releaseSha256=createHash('sha256').update(packed).digest('hex')
assert.equal(releaseSha256,'7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c')
const raw=gunzipSync(packed),city=isPacked(raw)?unpackCity(raw):JSON.parse(raw.toString())
const group=city.city.pieces.filter(p=>['104','124'].includes(String(p.g)))
console.log('group original',group.length, group.slice(0,3))
undress(city);city.raised=read('src/zone/city/land/878defec.raised.json')
const built=builtCity(city,read('pages/city/places.json'));hollows(built.geo.solids)
const cut=read('src/zone/city/cuts/878defec.json');cutRooms(built.geo.solids,cut.map(roomOfRow))
const lb=readbin('src/zone/city/land/878defec.land'),blob=lb[0]===31&&lb[1]===139?gunzipSync(lb):lb
const cells=new Cells(built,unpackLand(blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)))
const rows=[],land=[]
for(const id of cells.ids){
 const a=cells.solid(id)
 for(const b of a.boxes){
   // Actual OBB extent conservatively bounded by horizontal radius.
   const r=Math.hypot(b.hx,b.hz)
   if(b.x+r<-200||b.x-r>30||b.y+b.hy<40||b.y-b.hy>210||b.z+r<-210||b.z-r>70)continue
   const piece=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null
   const row={row:b.nth??null,piece:piece?.id??null,pieceIndex:b.piece??null,group:piece?.g??null,kind:piece?.t??null,of:b.of??null,cell:id,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},hull:b.hull??null,was:b.was??null,paint:b.paint??null,tone:b.tone??null,inside:b.inside??false,far:showsFar(b),phone:showsFar(b,THIN_PHONE)}
   rows.push(row)
 }
 if(!a.tris)continue
 for(let i=0;i<a.tris.idx.length;i+=3){
    const tri=[a.tris.idx[i],a.tris.idx[i+1],a.tris.idx[i+2]].map(k=>Array.from(a.tris.verts.slice(3*k,3*k+3)))
    if(tri.every(p=>p[0]<-200)||tri.every(p=>p[0]>30)||tri.every(p=>p[1]<40)||tri.every(p=>p[1]>210)||tri.every(p=>p[2]<-210)||tri.every(p=>p[2]>70))continue
    land.push(tri)
 }
}
console.log('rows',rows.length,'group',rows.filter(r=>['104','124'].includes(String(r.group))).length,'land',land.length)
const old=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()
const tree=commit=>new Map(execFileSync('git',['-C',root,'ls-tree','-r',commit],{encoding:'utf8',maxBuffer:24*1024*1024}).trim().split('\n').map(l=>{const [a,path]=l.split('\t');return [path,a.split(' ')[2]]}))
const a=tree(old), b=tree(target), changes=[...loaded].filter(p=>a.get(p)!==b.get(p))
console.log('loaded changed',changes)
assert.ok(changes.every(p=>p==='src/far/far.ts'||p.endsWith('.json')),'re-extract using all changed TS dependencies from exact target')
const receipt={sourceCommit:target,checkout:old,releaseSha256,sourceBlobHashes:Object.fromEntries([...loaded].sort().map(p=>[p,b.get(p)])),loadedChanged:changes,stockNativeRows:rows.length,group104124NativeRows:rows.filter(r=>['104','124'].includes(String(r.group))).length,cutCount:cut.length,terrainTriangles:land.length}
writeFileSync(process.argv[4],gzipSync(JSON.stringify({rows,land,palette:city.palette,group,receipt}),{level:6}))
writeFileSync(process.argv[5],JSON.stringify(receipt,null,2)+'\n')
