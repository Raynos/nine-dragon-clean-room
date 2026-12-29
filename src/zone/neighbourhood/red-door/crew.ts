import hours from '../../../../story/city-hours.json';
import type { Vec } from '../../../core/hook';
import { card as masks } from '../../../districts/mask-yard/card';
import { card as yard } from '../../../districts/painters-yard/card';
import { card as house } from '../../../districts/red-door/card';
import { IN, OUT } from '../../../districts/red-door/frame';
import { card as stair } from '../../../districts/stair-below-red-door/card';
import { visitors, type Stop } from '../residents';
import type { Scenery } from '../scenery';
import { AUDIENCE } from './audience';
import { fallen, quiet } from './conditions';
import { p, terrace } from './stops';

type Worker = 'fen' | 'ah-tim' | 'po';
type Job = Parameters<typeof visitors>[2][number];
const id:Record<Worker,Pick<Job,'id'|'voice'|'coat'|'pace'>> = {
  fen: { id:'fen', voice:'granny', coat:[.076,.248,.226], pace:.96 },
  'ah-tim': { id:'ah-tim', voice:'bun', coat:[.363,.128,.035], pace:1.02 },
  po: { id:'po', voice:'tiles', coat:[.052,.117,.218], pace:1.1 },
};
const stop=(at:Vec,facing:number,wait:number,pose:Stop['pose'],hands?:Stop['hands']):Stop=>
  ({at,facing,pose,hands,wait});
const low=(x:number,z:number)=>p(x,64.02,z);
const north = Math.PI, pan = ['pan','ladle'] as const, box = ['crate'] as const;
const galley = { pose:'pot', hands:pan } as const;
const carrying = { pose:'crate', hands:box } as const;

// Reconstruct the current leg when the street streams in. Between two
// workplaces there is time for the long stair. The red stool at 7.75
// is below the walking file's cutoff and still needs a clear berth.
export function shifts(street:Scenery) {
  const q=street.o.visit.quests, away=()=>fallen()||q.holds({past:[hours.stair,'eat']});
  const left = () => street.life.read(AUDIENCE)?.choice;
  const atHome=()=>!away(), below=()=>away()||left()==='screen';
  const working=()=>!quiet(q);
  const list: {district:string; specs:Job[]}[] = [];
  const add=(district:string,actor:Worker,arrives:Job['arrives'],path:Stop[],hold?:Job['carrying'])=>{
    let row=list.find(q=>q.district===district);
    if(!row)list.push(row={ district,specs:[] });
    row.specs.push({...id[actor],path,arrives,carrying:hold});
  };
  add(house.id,'fen',(_,h)=>atHome()&&h>=8&&h<22,[
    stop(terrace(8.53,1.22),IN,6,'pastes'),stop(terrace(9.72,1.15),IN+.38,7,'fold'),
    stop(terrace(9.82,1.48),IN+.63,4,'strap'),
  ]);
  add(house.id,'ah-tim',(_,h)=>atHome()&&h>=6&&h<22&&(h<13.5||h>=17)&&!(h>=17&&below()),[
    stop(terrace(11.82,1.95),IN,6,'wash'),stop(terrace(11.77,1.96),OUT,3,'calls'),
    stop(terrace(10.72,1.95),OUT-.48,5,'pot',pan),stop(terrace(11.32,1.95),IN,4,'laughs'),
  ],galley);
  add(yard.id,'fen',(_,h)=>away()&&h>=8&&h<22,[
    stop(low(96.15,13.86),north,8,'fold'),stop(low(95.26,13.61),north+.57,6,'strap'),
  ]);
  const soup = (show:boolean) => [
    stop(low(91.83,13.75),north,7,'pot',pan),
    stop(low(90.98,13.63),show ? .8 : north-.65,4,show?'tells':'fold'),
  ];
  const early=(h:number)=>away()&&h>=6&&h<13.5;
  const late=(h:number)=>below()&&h>=17&&h<22;
  add(yard.id,'ah-tim',(_,h)=>early(h)||late(h)&&!working(),soup(false),galley);
  add(yard.id,'ah-tim',(_,h)=>late(h)&&working(),soup(true),galley);
  add(stair.id,'ah-tim',(_,h)=>h>=14&&h<16,[
    stop(p(120.63,124,39.16),2.3,6,'pot',pan),stop(p(121.5,124,37),1.24,4,'listen'),
  ],galley);
  add(yard.id,'po',(_,h)=>h>=5.5&&h<15,[
    stop(low(95.83,22.46),1.36,8,'wash'),stop(low(96.1,23.46),1.32,6,'pastes'),
  ]);
  add(stair.id,'po',(_,h)=>h>=16&&h<17,[
    stop(p(133.59,158,21.39),3.66,5,'crate',box),stop(p(132.97,158,21.88),4.25,3,'strap'),
  ],carrying);
  add(masks.id,'po',(_,h)=>h>=17.5&&h<21.5,[
    stop(p(136.44,192.05,2.42),1.9,6,'pastes'),stop(p(136.43,192.05,1.48),1.56,6,'fold'),
  ],carrying);
  return list;
}
export function cast(street:Scenery) {
  for(const {district,specs} of shifts(street)) visitors(street,district,specs);
}
