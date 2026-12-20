import { OUTLOOKS, panorama, type Visit } from './outlooks';
import { Visits, ROOM_FLAGS } from './visits';
import type { Game } from '../game/game';
import { POCKET } from '../game/shop';
import { vec } from '../ground/city';
import { world } from '../ground/atlas';
import { teaLock, LATCH, ENDGAMES } from '../places/stack/storeroom';
import { TeaTable } from './tea-table';
import { PROBLEMS } from './xiangqi';
import type { Offer } from './chapter';

function cache<ID extends string>(id:ID,place:string,at:[number,number,number],title:string,coins:number,parts:number){
  return {id,place,at:vec(world(at)),title,coins,parts};
}
export const CACHES = [
  cache('square-bell-tin','Square',[7,6,-24.2],'The bell keeper’s tin',7,3),
  cache('square-parts','Square',[-16.4,-8,-27],'A diver’s spare coil',3,5),
  cache('coach-lamp','Station',[79.5,9,49.8],'Carriage roof emergency lamp',9,3),
  cache('shed-handle','Station',[24,-7,-5],'A dismantled brake handle',7,4),
  cache('silk-cord','Market',[-42,14,26],'An unused spool of silk',11,3),
  cache('carp-brass','Market',[-74,6,52],'The goldfish till',13,2),
  cache('herb-box','Steps',[-20,-6,108],'Herbalist’s travelling case',14,3),
  cache('rain-catch','Steps',[-48,-5,103],'A packet caught in the drain',9,5),
  cache('shadow-film','Ward',[61,-20,-22],'A tin of X-ray film',12,4),
  cache('gate-wages','Ward',[52,-20,17],'The ferryman’s last pay',16,3),
  cache('draft-kit','Vein',[-57.8,-36,-5.929],'Chimney inspection kit',17,4),
  cache('family-ledge','Vein',[-41,-37,-33],'A kettle full of copper',10,6),
];
export type CacheId = typeof CACHES[number]['id'];
export const VISTA = OUTLOOKS[0].at;
export const KEY = vec(world([-72.06,0,-34.63]));
export const STORE = vec(world([-64.9,0,-39.35]));
export const FIND_FLAGS = ['second-latch','green-key','tea-room','tea-hint','tea-seen',...PROBLEMS.map(p=>p.id),...ROOM_FLAGS,...OUTLOOKS.map(v=>v.id), ...CACHES.map((r) => r.id)];

export class Finds {
  readonly visits:Visits;
  readonly table:TeaTable;
  private visit?:Visit;
  private readonly unlock: () => void;
  private raisedAt?: number;
  hatch=0;
  constructor(private readonly g: Game) {
    this.table=new TeaTable(g); this.visits=new Visits(g);
    this.hatch=g.log.flag('second-latch') ? 1 : 0;
    this.unlock=teaLock(g.fight.phys,this.hatch===1);
  }
  // The first rattle follows the turn of the key. The counter stops against
  // the sign on the final clack of the shutter. Resuming leaves it up.
  lift(): void {
    if (this.raisedAt===undefined) return;
    const t=Math.min(1,(this.g.time-this.raisedAt)/.426);
    const previous=this.hatch;
    this.hatch=1-(1-t)**3;
    if(previous<.92 && this.hatch>=.92) this.unlock();
    if(t===1) this.raisedAt=undefined;
  }
  get collected(): number { return CACHES.filter((r) => this.g.log.flag(r.id)).length; }

  get views(){return OUTLOOKS.filter(v=>this.g.log.flag(v.id));}
  get survey(){return OUTLOOKS.map(v=>{
    const count=CACHES.filter(c=>c.place===v.place&&this.g.log.flag(c.id)).length;
    return count||this.g.log.flag(v.id)?v.place+' · '+count+'/2 caches'+(this.g.log.flag(v.id)?' · '+v.name:''):'';
  }).filter(Boolean);}
  cancel(){this.visit=undefined;}
  lens(aspect:number){
    const {g,visit}=this;
    if(!visit)return null;
    const h=g.hero.pos,p=visit.at;
    if(g.time-visit.start>6.38||Math.hypot(p.x-h.x,p.z-h.z,p.y-h.y)>.23||g.framed||g.box||g.fight.fighting||g.hero.st!=='move'){
      this.cancel();return null;
    }
    return panorama(visit,g.time,aspect);
  }
  offer(add: Offer): void {
    const { g } = this, { log } = g;
    this.visits.offer(add);
    for (const c of CACHES) if (!log.flag(c.id)) add(c.at, 1.8, 'Open · ' + c.title, () => {
      if (log.flag(c.id)) return;
      log.raise(c.id); g.earn(c.coins); g.save.gear.parts += c.parts;
      g.say(`${c.title} · ${c.coins} coins and ${c.parts} parts · ${c.place} ${CACHES.filter(t=>t.place===c.place&&log.flag(t.id)).length}/2 · Log › Finds`, 5);
    });
    for (const view of OUTLOOKS) {
      const found=log.flag(view.id);
      const watching=this.visit?.view===view;
      if(watching&&g.time-this.visit!.start<.48)continue;
      add(view.at,1.63,watching?'Lower the glasses':(found?'Revisit · ':'Look out · ')+view.name,()=>{
        if(watching){this.cancel();return;}
        this.visit={view,at:{...g.hero.pos},start:g.time};
        if(!found){
          log.raise(view.id); g.bark(view.voice);
          g.say('View found · '+view.name+' · '+this.views.length+'/6',4.15);
        }
      });
    }
    if (!log.flag('green-key')) add(KEY, 1.5, 'Untie the green cord', () => {
      log.raise('green-key'); g.say('A brass key · Tea stores, behind the goods yard', 5);
      g.bark('seven.spare');
    });
    if (!log.flag('second-latch')) add(LATCH, 2, log.flag('green-key') ? 'Turn the brass key' : 'Try the second latch', () => {
      if (!log.flag('green-key')) {
        if (!log.flag('tea-hint')) g.bark('tenant.advice');
        log.raise('tea-hint'); g.say('Locked · Look behind the signs inside Seven’s tea hatch.', 5);
      } else {
        this.raisedAt=g.time; log.raise('second-latch'); g.say('Tea stores · Unlocked');
      }
    });
    else if (!log.flag('tea-room')) add(STORE, 2, 'Pour some tea', () => {
      if (log.flag('tea-room')) return;
      log.raise('tea-room');
      // Let Shan finish the story of the blue towel. The lunch reminder
      // can wait until the two lines about the storeroom have played.
      g.recording([log.flag('shot') ? 'you.secret' : 'shan.secret','seven.show'], 'shan.strike'); g.earn(8);
      const p = g.progress.save;
      const room = p.buns < POCKET;
      if (room) p.buns++;
      g.say('The Second Latch · 8 coins' + (room ? ' and a hot bun' : ''), 5);
    });
    else add(ENDGAMES, 2, (this.table.stamped ? 'Replay' : 'Play') + ' Seven’s endgames', () => this.table.sit());
  }
}
