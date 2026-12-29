// No mission entry. One rinse each working day, kept when a neighbourhood
// streams away. The empty carrier stays upstairs until the next morning.
import type { Vec } from '../../core/hook';
import { DAY } from '../clock';
import type { Zone } from '../open';
import type { Visit } from '../visit';
import { brake, counter, turn } from './site';

export const working = (hour: number): boolean => hour >= 6 && hour < 19;
export const travel = 4.8;
export const reach = 1.36;
const washed = new WeakMap<Visit, { pulled: number; lowered: number }>();
function ease(x: number): number {
  const n = Math.min(1, Math.max(0, x));
  return n * n * (3 - 2 * n);
}

export function position(visit: Visit): number {
  const job = washed.get(visit);
  if (!job) return 0;
  const t = visit.city.clock.now;
  return ease((t - job.pulled - .19) / travel) - ease((t - job.lowered) / travel);
}

export function husks(visit: Visit): number {
  const job = washed.get(visit);
  if (!job) return 0;
  const t = visit.city.clock.now;
  return ease((t - job.pulled) / .43) - ease((t - job.lowered - travel) / .43);
}

// The tent is a solid. Reach the drum from either open side of the post,
// never through the closed panel behind the brake.
export function byHandle(p: Vec): boolean {
  const a = turn * Math.PI / 180, dx = p.x - counter.x, dz = p.z - counter.z;
  const left = dx * Math.cos(a) - dz * Math.sin(a);
  return left < -1.7 && Math.abs(p.y - brake.y) < .29 && Math.hypot(p.x - brake.x, p.z - brake.z) <= reach;
}

function ready(o: Zone): boolean {
  const { visit, game: {hero} } = o;
  const time = washed.get(visit);
  return working(visit.hour) && (!time || visit.city.clock.now >= time.lowered + travel + .43) &&
    o.calm && !hero.dead && hero.grounded && byHandle(hero.pos);
}

export function atBrake(o: Zone) {
  let open = false, over = false, stamp = 0;
  function show(here: boolean) {
    const now = !over && here && ready(o);
    if (now === open) return;
    open = now;
    if (!now) { o.offers([]); return; }
    const turn = ++stamp;
    o.offers([{
      id: 'bird-wash', at: brake, reach, waits: 5, word: 'Clear millet husks', hold: .58,
      press() {
        if (!open || over || stamp !== turn || !ready(o)) return;
        const { clock } = o.visit.city;
        // A story can hold the light at noon while city time is almost dawn.
        const next = clock.until(5.95);
        washed.set(o.visit, { pulled: clock.now, lowered: clock.now + next + (next < 6 ? DAY : 0) });
        show(false);
        o.game.sound('lever', brake);
        o.mmo.note({ type: 'say', text: '“Up empty, Auntie! The seed stays down here.”' });
      },
    }]);
  }
  return { show, end() { over = true; show(false); } };
}
