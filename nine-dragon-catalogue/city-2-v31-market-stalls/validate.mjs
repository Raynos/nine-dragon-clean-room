import { root } from './hooks.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Block}=await mod('src/look/kit/block.ts');
const {roofedStall,TRADE_STALL_ART:enabled}=await mod('src/districts/west-market/made.ts');
const {RAIL_STALLS,NORTH_STALLS,BEHIND}=await mod('src/districts/west-market/stalls.ts');
const {HALF,ROAD,spot,east}=await mod('src/districts/west-market/where.ts');
const {STALLS}=await mod('src/districts/porters-row/dressing.ts');
const output=process.argv[3];mkdirSync(output,{recursive:true});
const rows = [
  ...RAIL_STALLS.map(([s,wide,cloth,sells],i)=>({district:'west-market',s,wide,cloth,sells,seed:11+i*5})),
  ...NORTH_STALLS.map(([s,wide,cloth,sells],i)=>({district:'west-market',s,wide,cloth,sells,seed:131+i*5})),
  ...STALLS.map(([s,wide,cloth,sells],i)=>({district:'porters-row',s,wide,cloth,sells,seed:211+i*5})),
];
assert.equal(rows.length,22);assert.equal(new Set(rows.map(x=>x.sells)).size,5);
const hash=b=>createHash('sha256').update(JSON.stringify(b)).digest('hex');
function raw(g){return {idx:Array.from(g.index.array), ...Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{size:a.itemSize,arr:Array.from(a.array),normalized:a.normalized}]))}}
function awningGeometry(g){const a=raw(g);const c=a.aTint.arr;a.aTint={...a.aTint,arr:c.filter((_,i)=>i%4===3)};return hash(a);}
function bounds(g) {g.computeBoundingBox();return [g.boundingBox.min.toArray(),g.boundingBox.max.toArray()];}
function maskedTriangles(g,wide) {
  const pos = g.attributes.position, idx=g.index.array, out = [];
  const inside=(i)=>Math.abs(pos.getX(i))<=wide/2+.0001 &&
    pos.getY(i)>=-0.001 && pos.getY(i)<=.74001 && pos.getZ(i)>=BEHIND+.0599 && pos.getZ(i)<=BEHIND+1.041;
  for(let i=0;i<idx.length;i+=3){
    const t=[idx[i],idx[i+1],idx[i+2]];
    if(t.every(inside))continue;
    out.push(t.map(j=>Object.values(g.attributes).map(a=>Array.from(a.array.subarray(j*a.itemSize,(j+1)*a.itemSize)))));
  }
  return hash(out);
}
const opts=(a)=>({seed:a.seed,wide:a.wide,cloth:a.cloth,sells:a.sells,tin:true,ground:ROAD,reach:2,behind:BEHIND});
const rowsProof=[];
for(const a of rows){
  const b=new Block({ground:ROAD});
  roofedStall(b,opts(a));
  const g=b.walls.build();
  assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite));
  const goods=b.goods.build(),awning=b.awnings.build();
  const local=bounds(g);
  const p=spot(a.s,HALF-.32,.012), yaw=east(a.s)+180;
  rowsProof.push({...a,position:p,yaw,localBounds:local,wallTris:g.index.count/3,
    wallHash:hash(raw(g)),otherWallHash:maskedTriangles(g,a.wide),
    goodsHash:hash(raw(goods)),awningHash:hash(raw(awning)),awningGeometryHash:awningGeometry(awning),lampsHash:hash(b.walls.lamps),panesHash:hash(b.walls.panes),
    boardCount:b.walls.boards.length,boards:b.walls.boards,
    goodsTris:goods.index.count/3,awningTris:awning.index.count/3
  });
}
writeFileSync(join(output,'proof.json'),JSON.stringify({enabled,rows:rowsProof},null,2)+'\n');
console.log(JSON.stringify({enabled,rows:rowsProof.map(x=>[x.sells,x.seed,x.wallTris,x.localBounds])}));
