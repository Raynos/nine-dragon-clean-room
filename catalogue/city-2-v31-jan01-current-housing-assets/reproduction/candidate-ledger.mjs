import {cells,city,nativeInfo,currentHashes,showsFar,THIN_PHONE,mod} from './native.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const {joinMesh}=await mod('src/page/cells.ts');
const {coveredBy}=await mod('src/zone/city/blocks.ts');
const {skylineCard}=await mod('src/zone/city/skyline.ts');
const holds=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),out=process.argv[5];
const count=new Map(),rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){
 const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null;if(!p)continue;
 const id=String(p.id);count.set(id,(count.get(id)??0)+1);
 if(holds[id]||p.shape!=='homes'||!(b.paint?.as>=64&&b.paint.as<=80)||!showsFar(b)||!showsFar(b,THIN_PHONE)||b.was||b.hull||b.near||b.inside||b.since||Math.abs(b.rot?.x??0)+Math.abs(b.rot?.z??0)>1e-7||coveredBy(b,skylineCard.covers)) continue;
 const area=8*b.hy*(b.hx+b.hz);if(area<60||b.hy<2.8)continue;
 const m=joinMesh([b],undefined,[0,0,0]);const nativeMeshHash=createHash('sha256').update(Buffer.concat([Buffer.from(m.pos.buffer),Buffer.from(m.nrm.buffer),Buffer.from(m.idx.buffer),Buffer.from(m.paint?.buffer??new ArrayBuffer(0))])).digest('hex');
 rows.push({cell,row:b.nth??null,piece:id,pieceIndex:b.piece,group:String(p.g),center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,near:!!b.near,inside:!!b.inside,hull:!!b.hull,since:b.since??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE),staticSkyline:false,nativeMeshHash,shape:p.shape,kind:p.kind,area});
}
const kept=rows.filter(r=>count.get(r.piece)===1);
writeFileSync(out,gzipSync(JSON.stringify({nativeInfo,rows:kept,sourceHashes:currentHashes()}),{level:8}));
console.log('native',nativeInfo,'qualified before whole gate',rows.length,'kept',kept.length)
