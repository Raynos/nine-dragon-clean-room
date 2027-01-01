import {cells,city,nativeInfo,showsFar,THIN_PHONE,mod} from './native.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const [qFile,receiptFile]=process.argv.slice(4),q=JSON.parse(gunzipSync(readFileSync(qFile))), ids=new Set(q.map(r=>String(r.piece))), stocks={};const {joinMesh}=await mod('src/page/cells.ts');
for(const cell of cells.ids) for(const b of cells.solid(cell).boxes){
 const p=city.city.pieces[b.piece];if(!p||!ids.has(String(p.id)))continue;const m=joinMesh([b],undefined,[0,0,0]);const h=createHash('sha256');for(const a of [m.pos,m.nrm,m.idx,m.paint])h.update(Buffer.from(a.buffer));const hash=h.digest('hex');
 (stocks[p.id]??=[]).push({cell,piece:p.id,group:p.g,row:b.nth,nativeMeshHash:hash,far:showsFar(b),phone:showsFar(b,THIN_PHONE),near:!!b.near,since:b.since??null,was:b.was??null,inside:!!b.inside,hull:!!b.hull,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz]})
}
const held=[];for(const [id,rows] of Object.entries(stocks)){const selected=q.filter(x=>String(x.piece)===id);if(rows.length!==selected.length||!rows.every(r=>selected.some(x=>x.cell===r.cell&&x.row===r.row&&x.nativeMeshHash===r.nativeMeshHash)))held.push({piece:id,selected,stockFragments:rows,reason:'Incomplete whole source owner fragment set. Never apply partial visual structure.'})}
writeFileSync(receiptFile,JSON.stringify({source:nativeInfo,candidateRows:q.length,candidateOwners:ids.size,held,scope:'Whole owner native source fragment domain check; all partial rows held.'},null,2)+'\n');
console.log(held.map(h=>[h.piece,h.selected.length,h.stockFragments.length]));
