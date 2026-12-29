// Extra diagnostics for a *private* copy of the survey shooting kit.
// The parent frame is always the original gaps/gap-kite-roofs from
// tools/survey/v3.mjs gaps. Its cameras and this repository stay intact.
import { appendFileSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

const kit=process.argv[2];
if(!kit) throw Error('Supply the survey gaps kit directory');
const path=realpathSync(join(kit,'tools/media/shots/gaps.js'));
const source=readFileSync(path,'utf8');
if(path.startsWith(realpathSync(process.cwd())+'/tools/media/') || !source.includes('gaps/gap-kite-roofs'))
  throw Error('Use a private survey kit');
const views=[
  {id:'approach',at:[202.85,395.05,-245.84,-90],pitch:-9},
  {id:'reverse',at:[186.86,395.05,-245.44,90],pitch:-7},
  {id:'lee',at:[193.52,395.18,-237.6,-161],pitch:2},
  {id:'chalk',eye:[197.1,401.3,-247.02],aim:[192.76,395.64,-243.47]},
  {id:'lap',eye:[181.2,392.06,-247.53],aim:[185.33,394.51,-245.7]},
  {id:'stairs',at:[180.5,384.12,-245,89],pitch:47},
  {id:'rain',at:[197,395.05,-246,-45],pitch:-8,weather:'rain'},
  {id:'sun',at:[197,395.05,-246,-45],pitch:-8,hour:12.5},
];
const key='// Sail-court diagnostics';
if(!source.includes(key)) appendFileSync(path,`
${key}
for (const { id, at, pitch, eye, aim, ...sky } of ${JSON.stringify(views)}) {
  MEDIA_SHOTS.push({
    id:'gaps/court-'+id, title:'Kite Roofs · '+id, hud:false, measure:true,
    detail:true, quality:88, what:'Sail court', where:'395 m', why:'Reverse and underside',
    ...sky,
    setup:(M,A)=>eye ? MS.lens(M,A,eye,aim,{ fov:54,secs:1.6 })
      : MS.behind(M,A,at,{pitch,zoom:1.15,secs:1.6}),
  });
}
`);
console.log(views.map(({id})=>'gaps/court-'+id).join(' '));
