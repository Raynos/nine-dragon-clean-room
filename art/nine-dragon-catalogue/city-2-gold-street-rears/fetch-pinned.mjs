import {writeFile,mkdir} from 'node:fs/promises';
import {dirname} from 'node:path';
const sha='049726043ac62e634b1e81867733ae8253763554';
const paths=[
 'src/districts/hanging-village/across.ts', 'src/look/street/dress.ts',
 'src/look/street/plan.ts','src/look/street/tones.ts','src/look/stand/street.ts',
 'src/look/parts/parts.ts','src/look/parts/rows.ts','src/look/parts/shape.ts',
 'src/look/parts/neon.json','src/look/parts/outline.json','src/look/scans/sets.json','src/look/scans/scans.ts',
 'src/draw/bounds.ts'
];
await Promise.all(paths.map(async p=>{
 const r=await fetch('https://raw.githubusercontent.com/Raynos/nine-dragon-clean-room/'+sha+'/'+p);
 if(!r.ok)throw Error(p+': '+r.status);
 await mkdir(dirname(p),{recursive:true});await writeFile(p,new Uint8Array(await r.arrayBuffer()));
}));
