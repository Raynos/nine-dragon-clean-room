import {readFileSync,writeFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';import {join} from 'node:path';import assert from 'node:assert/strict';
const {Earcut}=await import(pathToFileURL(join(process.env.CITY2_THREE_DIR,'src/extras/Earcut.js')));
const rows=JSON.parse(readFileSync(process.argv[2])),out={};
for(const r of rows){
 const uv=[[0,0],[1,0],[1,1],[0,1]],holes=[];
 for(const [a,b,c,d] of r.pockets){holes.push(uv.length);uv.push([a,b],[c,b],[c,d],[a,d]);}
 const idx=Earcut.triangulate(uv.flat(),holes,2);assert(idx.length>0&&idx.length%3===0);out[r.id]={uv,idx};
}
writeFileSync(process.argv[3],JSON.stringify(out));
