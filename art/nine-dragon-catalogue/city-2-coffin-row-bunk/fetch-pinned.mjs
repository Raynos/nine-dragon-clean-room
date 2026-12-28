import {writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
const sha='049726043ac62e634b1e81867733ae8253763554';
const paths=[
 ...['things','racks','lived','cloth','stalls'].map(x=>'src/districts/coffin-row/'+x+'.ts'),
 ...['ts','json','bin','webp'].map(x=>'src/look/catalogue/coffin-row.'+x),
 'src/look/catalogue/catalogue.ts','src/look/green/green.ts','src/look/green/leaves.json','src/core/rng.ts','src/draw/bounds.ts'
];
await Promise.all(paths.map(async p=>{
 const r=await fetch('https://raw.githubusercontent.com/Raynos/nine-dragon-clean-room/'+sha+'/'+p);
 if(!r.ok)throw Error(p+': '+r.status);
 const out='pin/'+p;await mkdir(dirname(out),{recursive:true});
 await writeFile(out,new Uint8Array(await r.arrayBuffer()));
}));
