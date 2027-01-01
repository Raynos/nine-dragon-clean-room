import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {cells,mod,showsFar,THIN_PHONE,nativeInfo,city} from './native.mjs'
const {joinMesh}=await mod('src/page/cells.ts')
const [pub]=process.argv.slice(4),models=JSON.parse(gunzipSync(readFileSync(join(pub,'placements.json.gz'))))
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const map=new Map(models.map(m=>[[m.source.cell,m.source.row,m.source.piece].join('|'),m.source]))
function state(cell,b){
 const piece=city.city.pieces[b.piece],m=joinMesh([b],undefined,[0,0,0]);const sha=createHash('sha256')
 for(const a of [m.pos,m.nrm,m.idx,m.paint])sha.update(Buffer.from(a.buffer))
 return {cell,row:b.nth,piece:piece?.id,pieceIndex:b.piece,group:piece?.g,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},paint:b.paint,nativeHash:sha.digest('hex'),was:!!b.was,hull:!!b.hull,inside:!!b.inside,far:showsFar(b),phone:showsFar(b,THIN_PHONE)}
}
function fits(r,q,admitFar){
 return !!r&&admitFar&&!q.was&&!q.hull&&!q.inside&&q.far&&q.phone&&['cell','row','piece','pieceIndex','group','nativeHash'].every(k=>r[k]===q[k])&&['center','half','rot','paint'].every(k=>equal(r[k],q[k]))
}
let matches=0,neg=0,noNear=0,wrong=0,alternate=0;const exact=[]
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const piece=city.city.pieces[b.piece],r=map.get([cell,b.nth,piece?.id].join('|'))
 if(!r)continue
 const q=state(cell,b)
 if(!fits(r,q,true)){alternate++;assert(!fits(r,q,true));continue}
 matches++;assert(!fits(r,q,false));noNear++
 exact.push({cell,row:b.nth,piece:piece.id,pieceIndex:b.piece,center:q.center,half:q.half,hash:q.nativeHash})
 for(const mutant of [{...q,piece:'x'},{...q,pieceIndex:q.pieceIndex+1},{...q,row:q.row+1},{...q,cell:'X'},{...q,group:'other'},{...q,nativeHash:'x'},{...q,center:[q.center[0]+.02,...q.center.slice(1)]},{...q,half:[q.half[0]-.02,...q.half.slice(1)]},{...q,paint:{...q.paint,tint:99}},{...q,was:true},{...q,inside:true},{...q,hull:true}]){
 assert(!fits(r,mutant,true));neg++
 }
}
assert.equal(matches,models.length);assert.equal(alternate,21)
const receipt={pin:nativeInfo.source,source:nativeInfo,acceptedFarExact:matches,rejectedNativeAlternates:alternate,rejectedMutatedKeys:neg,nearGateFalse:noNear,exact,scope:'Source-native exact identity/shape/hash replay. Far-only gate never accepts near, cut or alternate source row. Not installed.'}
writeFileSync(join(pub,'mount-gate-receipt.json'),JSON.stringify(receipt,null,2)+'\n')
console.log({matches,alternate,neg,noNear})
