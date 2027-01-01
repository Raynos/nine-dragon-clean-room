// Five actual representative native source model designs on an asset review stage, not in-game layout.
import { root } from './hooks.mjs';
import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {mkdirSync,writeFileSync} from 'node:fs';
const mod=p=>import(pathToFileURL(join(root,p)));
const {Block}=await mod('src/look/kit/block.ts'),{Shape}=await mod('src/look/parts/shape.ts');
const {roofedStall}=await mod('src/districts/west-market/made.ts');
const {RAIL_STALLS,BEHIND}=await mod('src/districts/west-market/stalls.ts');
const {ROAD}=await mod('src/districts/west-market/where.ts');
const b=new Block({ground:ROAD});
const selected=RAIL_STALLS.map(([s,wide,cloth,sells],i)=>({s,wide,cloth,sells,seed:11+i*5})).filter(a=>a.s>=9&&a.s<32);
if(selected.length!==5)throw Error('expected 5 source designs');
const rows=selected.map((a,i)=>({...a,position:[(i-2)*3.5,0,0],yaw:0}));
for(const a of rows)b.at(a.position,0,()=>roofedStall(b,{seed:a.seed,wide:a.wide,cloth:a.cloth,sells:a.sells,tin:true,ground:ROAD,reach:2,behind:BEHIND}));
const floor=new Shape();floor.box([-15,-.07,-4],[15,-.015,12],{scan:'plain',tint:[.105,.116,.125],wet:.02,grime:.1});
const raw=g=>({idx:Array.from(g.index.array),...Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{size:a.itemSize,arr:Array.from(a.array),normalized:a.normalized}]))});
const d={origin:[0,0,0],rows,lamps:b.walls.lamps,boards:b.walls.boards,geometry:{wall:raw(b.walls.build()),goods:raw(b.goods.build()),awnings:raw(b.awnings.build()),floor:raw(floor.build())},
 cameras:[{id:'lineup',eye:[0,2.3,14.7],target:[0,1.21,.7],lens:27}]};
mkdirSync(process.argv[3],{recursive:true});writeFileSync(join(process.argv[3],'scene.json'),JSON.stringify(d));console.log(rows);
