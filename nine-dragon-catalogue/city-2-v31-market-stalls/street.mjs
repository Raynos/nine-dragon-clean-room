import { root } from './hooks.mjs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const mod=p=>import(pathToFileURL(join(root,p)));
const {streetShapes}=await mod('src/look/street/look.ts');
const {PLAN}=await mod('src/districts/west-market/plan.ts');
const {byHand,paving}=await mod('src/districts/west-market/dressing.ts');
const {RAIL_STALLS}=await mod('src/districts/west-market/stalls.ts');
const {spot,east,HALF,ROAD}=await mod('src/districts/west-market/where.ts');
const {look,lamps,prints,solids}=streetShapes(PLAN,b=>byHand(b));paving(look.wet);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const clip=[[-232,249.3,101],[-200.5,266,137.9]], output=process.argv[3];
mkdirSync(output,{recursive:true});
const origin=spot(23,0);
const proof={solids:solids.length,solidsHash:hash(solids),lens:look.lens.length,lensHash:hash(look.lens),lampsHash:hash(lamps),printHash:hash(prints.map(q=>({...q,at:q.at.toArray()})))};
writeFileSync(join(output,'street-proof.json'),JSON.stringify(proof,null,2)+'\n');
if(process.env.STALL_META_ONLY==='1'){console.log(JSON.stringify(proof));process.exit(0)}
function crop(g) {
  const attrs=g.attributes;const {position:p}=attrs, ii=g.index.array;const used=new Map(),idx=[];
  function fits(i){return [p.getX(i),p.getY(i),p.getZ(i)].every((v,k)=>v>=clip[0][k]&&v<=clip[1][k]);}
  // Keep faces touching the defined source-world crop. No mesh simplification or coordinates changed.
  for(let j=0;j<ii.length;j+=3){
    const tri=[ii[j],ii[j+1],ii[j+2]];
    if(!tri.some(fits))continue;
    for(const i of tri){if(!used.has(i))used.set(i,used.size);idx.push(used.get(i));}
  }
  return {idx,...Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,{size:a.itemSize,arr:Array.from(used.keys()).flatMap(i=>Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize))),normalized:a.normalized}]))};
}
const geom={};
for(const [k,s] of Object.entries(look.shapes))geom.wall=crop(s.build());
for(const [k,s] of [['goods',look.goods],['awnings',look.awnings],['floor',look.wet],['green',look.green],['cloth',look.cloth],['rock',look.rock]])if(s.triangles){
 const b=s.build(); if(b.index)geom[k]=crop(b);
}
const scene={origin,rows:RAIL_STALLS.map(([s,wide,cloth,sells],i)=>({s,wide,cloth,sells,seed:11+i*5,position:spot(s,HALF-.32,.012),yaw:east(s)+180})).filter(a=>a.s>=9&&a.s<36),
  lamps:lamps.filter(l=>l.at.every((v,k)=>v>=clip[0][k]-3&&v<=clip[1][k]+3)),
  boards:Object.values(look.shapes).flatMap(s=>s.boards).filter(l=>l.at.every((v,k)=>v>=clip[0][k]&&v<=clip[1][k])),
  geometry:geom,
  cameras:[
    {id:'row',eye:spot(23,-9.3,2.2),target:spot(22,2,1.25),lens:20},
    {id:'walk',eye:spot(6.5,-.5,1.7),target:spot(18.8,2.35,1.12),lens:30},
    {id:'counter',eye:spot(18.6,-1.65,1.8),target:spot(21.2,2.15,1.08),lens:23},
  ]};
writeFileSync(join(output,'scene.json'),JSON.stringify(scene));
console.log(JSON.stringify({scope:'Native streetShapes on source main overlay, byHand + paving, east row; excludes new YARD_HOUSES kitchen interior draw and packed city geometry',clip,meshTriangles:Object.fromEntries(Object.entries(geom).map(([k,v])=>[k,v.idx.length/3])),lamps:scene.lamps.length,boards:scene.boards.length,cameras:scene.cameras,prints:prints.length,solids:solids.length},null,2));
