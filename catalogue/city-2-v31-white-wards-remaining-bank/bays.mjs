import {root} from './hooks.mjs';
import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync,gzipSync} from 'node:zlib';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
const {thrown,washOf}=await import(pathToFileURL(join(root,'src/fronts/plain.ts')));
const p=process.argv[3],d=JSON.parse(gunzipSync(readFileSync(p)));
for(const r of d.targets){
 r.bays=[];
 if(r.paint.as!==80)continue;
 for(let j=Math.floor((r.center[1]-r.half[1])/3.2);j<=Math.floor((r.center[1]+r.half[1])/3.2);j++)for(let i=r.coords[0];i<r.coords[1];i++)r.bays.push({i,j,...thrown(i,j,r.own,j*3.2),base:washOf(.5,j*3.2,d.palette[r.paint.tint])});
}
writeFileSync(p,gzipSync(JSON.stringify(d),{level:9}));
console.log('Native original pane arrays',d.targets.reduce((n,r)=>n+r.bays.length,0));
