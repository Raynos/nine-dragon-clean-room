import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {root} from './hooks.mjs';import {cells,city,showsFar,nativeInfo} from './native.mjs';
const {strictData}=await import(pathToFileURL(join(root,'src/zone/city/strict-data.ts')).href);
const old=JSON.parse(gunzipSync(readFileSync(process.argv[4]))),out=process.argv[5],rows=[];
for(const cell of cells.ids)for(const b of cells.solid(cell).boxes){const p=Number.isInteger(b.piece)?city.city.pieces[b.piece]:null; const radius=Math.hypot(b.x-120,b.z-140);
 if(!showsFar(b)||!(p?.g==='2700'||p?.g===2700||radius<49&&b.of==='roofs'))continue;
 rows.push({row:b.nth??null,cell,center:[b.x,b.y,b.z],half:[b.hx,b.hy,b.hz],rot:b.rot??{x:0,y:0,z:0,w:1},hull:b.hull??null,far:true,group:p?.g??null,owner:b.of??null,paint:b.paint??null});
}
const rgba=c=>[16,8,0].map(k=>Math.min(.85,(((c>>k)&255)/255)**2*1.2));
const pos=[],idx=[],tint=[];
for(const r of strictData){const q=r.far,pts=Float32Array.from(new Float32Array(Uint8Array.from(atob(q.pos),c=>c.charCodeAt(0)).buffer)),ix=new Uint32Array(Uint8Array.from(atob(q.idx),c=>c.charCodeAt(0)).buffer),pnt=new Uint8Array(Uint8Array.from(atob(q.paint),c=>c.charCodeAt(0)).buffer);const off=pos.length/3;for(let i=0;i<pts.length;i+=3){pos.push(pts[i]+r.at[0],pts[i+1]+r.at[1],pts[i+2]+r.at[2]);tint.push(...rgba(city.palette[pnt[i]]).map(v=>Math.round(v*127.5)),0)}for(const i of ix)idx.push(i+off);}
writeFileSync(join(out,'extraction.json.gz'),gzipSync(JSON.stringify({nativeInfo,rows,palette:city.palette}),{level:9}));
writeFileSync(join(out,'restoration-mounts.json.gz'),gzipSync(JSON.stringify({stockWindows:old.stockWindows}),{level:9}));
writeFileSync(join(out,'far-native-shape.json.gz'),gzipSync(JSON.stringify({index:idx,attrs:{position:{array:pos},aTint:{array:tint}}}),{level:9}));
console.log('strict current stock rows',rows.length,'candidate triangles',idx.length/3);
