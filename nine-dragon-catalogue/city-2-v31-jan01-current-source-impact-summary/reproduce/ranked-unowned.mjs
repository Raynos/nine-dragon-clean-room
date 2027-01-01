import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [prior,out]=process.argv.slice(4);const olds=JSON.parse(gunzipSync(readFileSync(prior))).filter(x=>x.piece==null);
const targets=new Set(olds.map(x=>x.cell+'|'+x.row));
const {joinMesh}=await mod('src/page/cells.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts');const {skylineCard}=await mod('src/zone/city/skyline.ts');
const rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;
 if(p||!targets.has(cell+'|'+b.nth))continue;
 const m=joinMesh([b],undefined,[0,0,0]);const nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 rows.push({cell,row:b.nth??null,piece:null,pieceIndex:null,group:null,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,near:!!b.near,inside:!!b.inside,hull:!!b.hull,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),staticSkyline:coveredBy(b.was??b,skylineCard.covers),nativeMeshHash});
}
writeFileSync(join(out,'ranked-unowned-current.json.gz'),gzipSync(JSON.stringify(rows),{level:7}));
console.log('prior unowned',olds.length,'fresh candidates',rows.length)
