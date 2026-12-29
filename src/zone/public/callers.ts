// The two apprentices use the east stair, skirt the vats north of the wash tables
// and stop at the west sill. One borrowed direction, never a second tracked quest.
import type { Vec } from '../../core/hook';
import type { Zone } from '../open';
import type { Visit } from '../visit';
import { streetLife } from '../street-life';
import { unlit } from './away';
import { stops } from './shifts';
import { distance } from './work';

const key = 'guide/hum-street/quiet', source = 'tale/hum-street/fan';
const point = (name: string, x: number, z: number, y = 211.05) => ({name, at:{x,y,z}});
export const quietWay = [
  {name:'Teaching strip',at:stops.dyer.at},
  point('Round the counter',18.42,102.35,226.05),
  point('Past the dyer',18.42,99.49,226.05),
  point('Between the diners',23.5,99.5,226.05),
  point('East opening',29,98.6,226.05),
  point('Hanging stair',34.25,98.6,226.05),
  point('Turn south',34.25,101,226.05),
  point('Down the stair',34.25,106.95,222.3),
  point('Halfway down',34.25,112.9,218.55),
  point('Below the beams',34.25,118.85,214.8),
  point('Last steps',34.25,124.8),
  point('Wash landing',34.25,127.2),
  point('Blue baskets',28,127.2),
  point('Along the east wall',28,120.4),
  point('Past the wash tables',28,113.4),
  point('Turn west',28,106.4),
  point('Left of the post',21.5,106.4),
  point('Past the gold vat',15.5,106.4),
  point('North of the vat',9,106.4),
  point('Watch the wheel',3.5,106.4),
  point('Past the wheel',-3,106.4),
  point('Under the spindle',-10,106.4),
  point('Between the vats',-16,106.4),
  point('Between dry sheets',-23,106.4),
  point('Dyers’ lift',-30.5,108.5),
];

function friends(v: Visit): boolean {
  const fan = streetLife(v).read(source);
  return fan?.result === 'won' && fan.choice === 'private';
}
export function askPair(v: Visit): boolean {
  if (!friends(v) || unlit(v)) return false;
  const life = streetLife(v), last = life.read(key);
  if (last && !last.result) return false;
  return life.start(key, { step:'show', occurrence:(last?.occurrence ?? 0)+1 });
}

// Project onto the route in three dimensions. A reload midway down the stair
// or arrival from the lower side must never send the visitor back upstairs.
export function nextTurning(p: Vec): number | 'arrived' | 'away' {
  let best = Infinity, next = 1;
  for (let i = 1; i < quietWay.length; i++) {
    const a = quietWay[i-1]!.at, b = quietWay[i]!.at;
    const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z;
    const t = Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z)));
    const d = Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t,p.z-a.z-z*t);
    if (d < best) { best = d; next = i; }
  }
  if (best > 8) return 'away';
  // Hold each direction around the stall and between the occupied stools.
  // Turning early cuts the corner of the counter or the first dining table.
  if (distance(p,quietWay[next]!.at) <= (next<=2 ? .43 : 1.8)) next++;
  return next === quietWay.length ? 'arrived' : next;
}

export function callers(o: Zone) {
  const life = streetLife(o.visit);
  let shown = -1;
  const show = (i = -1) => {
    if (shown === i) return;
    shown = i;
    const mark = quietWay[i];
    o.marks(mark ? [{ ...mark, id:key, kind:'friend', over:1.1, rim:true }] : []);
  };
  return {
    update(interrupted: boolean) {
      const s = life.read(key);
      if (!s || s.result || s.step !== 'show' || !friends(o.visit) || interrupted || unlit(o.visit)) return show();
      const next = nextTurning(o.game.hero.pos);
      if (typeof next === 'number') return show(next);
      show();
      if (life.finish(key,s.occurrence,{ result:next === 'arrived' ? 'won' : 'left' })) {
        o.soon();
        if (next === 'arrived') o.mmo.note({ type:'say', text:'Two taps from the winch. “West gate here. Wait at the sill for the cage.”' });
      }
    },
    end() { show(); },
  };
}
