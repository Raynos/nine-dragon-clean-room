import {cells,city,nativeInfo,mod} from './native.mjs';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {join} from 'node:path';
const [p]=process.argv.slice(4),reps=JSON.parse(readFileSync(join(p,'representatives.json')));
const {joinMesh}=await mod('src/page/cells.ts'),{cellMid}=await mod('src/core/space.ts');
const result=[];
for(const row of reps){
 const s=row.source,b=cells.solid(s.cell).boxes.find(x=>x.nth===s.row&&String(city.city.pieces[x.piece]?.id)===String(s.piece)&&[x.x,x.y,x.z].every((v,i)=>v===s.center[i])&&[x.hx,x.hy,x.hz].every((v,i)=>v===s.half[i]));
 assert(b);const w=joinMesh([b],undefined,[0,0,0]),h=createHash('sha256');for(const t of [w.pos,w.nrm,w.idx,w.paint])h.update(Buffer.from(t.buffer));assert.equal(h.digest('hex'),s.meshHash);
 const mid=cellMid(s.cell),origin=[mid.x,mid.y,mid.z],stock=joinMesh([b],undefined,origin);assert.equal(stock.pos.length,72);
 const stockFaces=[];
 for(let face=0;face<6;face++){
  const local=Array.from({length:4},(_,i)=>Array.from(stock.pos.slice(face*12+i*3,face*12+i*3+3)));
  const world=local.map(v=>v.map((x,i)=>Math.fround(x+origin[i])));
  const indices=Array.from(stock.idx.slice(face*6,face*6+6),i=>i-4*face);
  stockFaces.push({face,local,world,normal:Array.from(stock.nrm.slice(face*16,face*16+3),x=>x/127),paint:Array.from(stock.paint.slice(face*12,face*12+12)),indices});
 }
 result.push({file:row.file,design:row.design,source:s,origin,stockFaces});
}
writeFileSync(join(p,'whole-owner-source.json'),JSON.stringify({source:nativeInfo,rows:result,scope:'Current exact stock six-face local vertices and native triangles for selected representative owner, no gameplay integration.'},null,2)+'\n');
console.log('whole representative source owners',result.length);
