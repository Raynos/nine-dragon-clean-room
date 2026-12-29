// Local stages own bodies, impacts and handoffs. The town keeps the clocks when the ground streams out.
import { Big, storyHolds, type BigEvent } from '../big';
import type { Part, Running, Zone } from '../open';
import { street } from '../people';
import { advanceAway, report } from '../public/away';
import { callers } from '../public/callers';
import { daysWork, preparatory, prepareShift, receiver } from '../public/relay';
import { oldRepair } from '../public/repair';
import { landing, receiving } from '../public/receiving';
import { byStreet } from '../public/shifts';
import { gantry } from '../public/tower';
import { incidents, type PublicCause } from '../public/sites';
import { streetLife } from '../street-life';

const files = import.meta.glob<BigEvent>('../../districts/*/event.ts', { import: 'event' });
const all = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).get('events') === 'all';
function town(o: Zone): Running {
  const tower = gantry(o), quiet = callers(o);
  let interval = 0, played = o.visit.earner.person.played, here = '', time = 0, paused = false;
  return {
    tick(dt) {
      tower.tick?.(dt);
      const hold = storyHolds(o);
      if ((interval -= dt) > 0 && hold === paused) return;
      interval = 0.25;
      const now = o.visit.earner.person.played, passed = Math.max(0, now - played);
      const changed = advanceAway(o.visit, street.event, hold, passed);
      quiet.update(hold || !o.calm || !!street.event);
      played = now; paused = hold;
      if (changed && !hold) o.soon();
      const id = o.mmo.area?.id;
      if (!id || !o.calm || hold || street.event || o.step < 45) return;
      if (here !== id) { here = id; time = 0; }
      if (time >= 8 || (time += passed) < 8) return;
      const signal = receiver(o.visit, id);
      if (signal && prepareShift(o.visit, signal)) { o.mmo.note({ type: 'say', text: preparatory[signal] }); o.soon(); }
    },
    draw: tower.draw, end() { quiet.end(); tower.end?.(); },
  };
}
/** An idle cart must not remove a live switch offer, and a dark street must not drop a cart handle. */
function lanes(o: Zone, count: number): Zone[] {
  if (count < 2) return [o];
  const apart: Zone[] = Array.from({ length: count }, () => Object.create(o) as Zone);
  for (const field of ['marks', 'tasks', 'offers'] as const) {
    type List = Parameters<Zone[typeof field]>[0];
    const kept: List[] = apart.map(() => []);
    const place = o[field] as (items: List) => void;
    apart.forEach((part, i) => {
      Object.defineProperty(part, field, { value: (list: List) => { kept[i] = list; place(kept.flat() as List); } });
    });
  }
  return apart;
}
async function start(o: Zone, id: PublicCause): Promise<Big | null> {
  const owner = incidents[id].district;
  const source = id === 'blackout' ? (await import('../public/stage')).buildEvent(id) : await files[`../../districts/${owner}/event.ts`]?.();
  if (!source || (source.shut && !all())) return null;
  const event: BigEvent = { ...source, witnessed: (z, how) => report(z.visit, id, how) };
  let big: Big | null = null;
  const staged = await event.makes(o, () => { big?.mends(); });
  if (id === 'on-the-cart' || id === 'one-tap') oldRepair(o, id, staged, () => big?.mends());
  if (owner !== o.ground.id && !(id === 'blackout' && o.ground.id === 'porters-row')) staged.can = () => false;
  if (id === 'on-the-cart') {
    const can = staged.can.bind(staged), life = streetLife(o.visit);
    staged.can = () => {
      const cut = life.read('event/blackout');
      return (!cut || !!cut.result) && can();
    };
  }
  return big = new Big(o, event, staged);
}
export default {
  id: 'big',
  async begin(o: Zone): Promise<Running | undefined> {
    if (!o.inside) return o.place === 'city' && o.visit?.file?.mine ? town(o) : undefined;
    const ids = daysWork(o.visit, o.ground.id), next = landing(o.ground.id), stops = byStreet(o.ground.id);
    if (!ids.length && !next && !stops.length) return;
    const parts = lanes(o, ids.length + Number(!!next) + Number(!!stops.length)), staged: Big[] = [];
    let there: Running | undefined, changed: Running | undefined;
    try {
      for (const [i, id] of ids.entries()) {
        const big = await start(parts[i]!, id);
        if (big) staged.push(big);
      }
      if (next) there = await receiving(parts[ids.length]!, next);
      if (stops.length) changed = (await import('../public/handovers')).handovers(parts.at(-1)!, stops);
    } catch (error) { for (const big of staged) big.end(); there?.end?.(); throw error; }
    const life = streetLife(o.visit);
    return {
      tick(dt) {
        there?.tick?.(dt);
        changed?.tick?.(dt);
        for (const big of staged) {
          if (staged.length > 1 && !big.on && staged.some(other => {
            if (other === big) return false;
            const s = life.read('event/' + other.event.id); return !!s && !s.result;
          })) continue;
          big.tick(dt);
        }
      },
      draw(dt) { for (const big of staged) big.draw(dt); },
      end() { for (const big of staged) big.end(); there?.end?.(); changed?.end?.(); },
    };
  },
} satisfies Part;
