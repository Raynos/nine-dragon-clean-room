import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [queue,out,lensPath]=process.argv.slice(4)
const {joinMesh}=await mod('src/page/cells.ts')
const {CellStream}=await mod('src/core/stream.ts')
const {CARDS,settle,away}=await mod('src/zone/city/district.ts')
const {coveredBy}=await mod('src/zone/city/blocks.ts')
const {skylineCard}=await mod('src/zone/city/skyline.ts')
settle(()=>true);
const oldLenses=JSON.parse(readFileSync(lensPath)).lenses;
const lenses=oldLenses.map(({id,source})=>{const [x,y,z]=source.eye,h=source.hero,e={x,y,z},stream=new CellStream({}, {has:id=>cells.has(id)});
return {id,near:stream.wanted(h,{x:0,y:0,z:0}),risk:CARDS.filter(c=>c.open&&c.covers?.length&&Math.min(away(e,c.box),away(h,c.box))<=130)}});

const prior=JSON.parse(gunzipSync(readFileSync(queue)));
const planned=new Set(["59153", "59488", "707", "59484", "3876", "339", "17375", "17425", "17426", "49638", "49637", "5295", "5287", "5303", "25682", "5311", "25681", "25686", "25680", "25687", "25690", "25689", "25688", "25280", "5375", "5319", "25238", "25175", "25245", "25196", "25203", "25182", "25224", "25210", "25231", "59505", "59422", "21420", "2989", "8969", "2990", "9009"]);const owners=new Set(prior.filter(q=>planned.has(q.piece)&&q.status==='ready-opaque-vertical'&&q.workerViewsOwnerOnly===0).map(q=>q.piece));assert.equal(owners.size,planned.size)
const pmap=new Map(city.city.pieces.map(p=>[p.id,p]))
const old=prior.filter(q=>owners.has(q.piece)), by=new Map(old.map(q=>[[q.cell,q.piece,q.nativeMeshHash].join('|'),q]));
const group=[...owners].map(id=>pmap.get(id)); assert(group.every(Boolean));
const rows=[];
for(const id of cells.ids){
 const a=cells.solid(id);
 let actual=null;
 for(let bi=0;bi<a.boxes.length;bi++){
 const b=a.boxes[bi],p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 if(!owners.has(p?.id))continue;
 const center=[b.x,b.y,b.z],half=[b.hx,b.hy,b.hz],m=joinMesh([b],undefined,[0,0,0]);
 const hash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint.buffer)])).digest('hex')
 const k=[id,p.id,hash].join('|'),cached=by.get(k)
 // Compare actual native local corner bytes after boundary squeeze, not raw just world bbox.
 actual??=cells.make(id).mesh;
 const rawLocal=joinMesh([b],undefined,actual.at);
 const actualPos=actual.pos.slice(bi*72,(bi+1)*72);
 const squeezeMax=Math.max(...actualPos.map((v,i)=>Math.abs(v-rawLocal.pos[i])));
 const row={piece:p.id,pieceIndex:b.piece,group:p.g,kind:p.kind,cell:id,row:b.nth,center,half,rot:b.rot??null,paint:b.paint??null,was:b.was??null,inside:!!b.inside,hull:!!b.hull,near:!!b.near,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),nativeHash:hash,nativeMesh:{pos:Array.from(m.pos),idx:Array.from(m.idx),nrm:Array.from(m.nrm)},squeezeMax,skyline:coveredBy(b.was??b,skylineCard.covers),guardByLens:lenses.map(l=>({lens:l.id,nearCell:l.near.has(id),cards:l.risk.filter(c=>coveredBy(b.was??b,c.covers)).map(c=>c.id)})),prior:cached??null,priorHashMatch:cached?.nativeMeshHash===hash};
 rows.push(row)
 }
}
console.log(group.map(p=>[p.id,p.g,p.kind,p.mat,p.shape,p.c,p.size,p.yaw,p.look])); console.log('rows',rows.length,'matched',rows.filter(r=>r.priorHashMatch).length);
assert(old.every(q=>rows.some(r=>r.cell===q.cell&&r.piece===q.piece&&r.nativeHash===q.nativeMeshHash)), 'prior exact queue changed on current main');
const receipt={...nativeInfo,sourceHashes:currentHashes(),priorRankRows:old.length,actualNativeRows:rows.length,wholeOwnerCount:group.length,knownRankMatched:rows.filter(r=>r.priorHashMatch).length};
writeFileSync(out,gzipSync(JSON.stringify({group,rows,palette:city.palette,receipt})));
writeFileSync(out.replace(/\.json\.gz$/,'-receipt.json'),JSON.stringify(receipt,null,2)+'\n')
