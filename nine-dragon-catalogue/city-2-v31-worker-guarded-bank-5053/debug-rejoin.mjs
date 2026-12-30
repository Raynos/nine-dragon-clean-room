import {city,cells,mod,nativeInfo,showsFar,THIN_PHONE} from './native.mjs';
import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
const q=JSON.parse(gunzipSync(readFileSync(process.argv[4])));const ids=new Set(q.map(x=>String(x.piece)));console.log(nativeInfo);
for (const cell of cells.ids)for(const b of cells.solid(cell).boxes){const p=city.city.pieces[b.piece];if(!ids.has(String(p?.id)))continue; console.log(JSON.stringify({cell,row:b.nth,pieceIndex:b.piece,piece:p.id,group:p.g,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??null,paint:b.paint??null,was:b.was??null,far:showsFar(b),phone:showsFar(b,THIN_PHONE)}))}
