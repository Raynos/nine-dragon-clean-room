// The way on foot to what his quests ask of him: gate by gate (../city/road.ts), and between two gates corner by corner over the enemies' floors. The arrow, the rim of the map and the metres in the
// tracker follow it (Mmo.roads), so that nothing points through the rock. Where no way on foot leads there, they point straight at it as before.
import type { Vec } from '../../core/hook';
import { tracked } from '../../mmo/hud/quests';
import type { Road } from '../../mmo/state';
import type { Part } from '../open';
import { Way } from '../stories/way';

/** s between two looks; m: a gate so near is passed; m: he has turned round at a gate and gone back so far; m: he has left the corners he was given; m: over floors further away than this nobody asks */
const EVERY = 0.25, PASSED = 2.5, BEHIND = 25, OFF = 7, FAR = 170, /** s without a metre's headway */ HANGS = 2;
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export default {
  id: 'road', places: ['city'],
  async begin(o) {
    if (o.inside) return; const { CARDS, whose } = await import('../city/district'), { doors, long, road } = await import('../city/road'), { game: { hero }, mmo, fight, visit: { quests } } = o, gates = doors(CARDS, (id) => quests.done(id));
    /** the corners to a gate or a goal, by where that is */ const ways = new Map<string, { way: Way | null; from: Vec; asked: number; /** where he last got on, and when */ at: Vec; since: number }>(); let t = EVERY, clock = 0;
    const nav = fight.nav as { ask?(a: Vec, b: Vec, done: (way: Vec[] | null) => void, walks?: boolean): void; nearest(p: Vec, r?: number): Vec | null; lineClear(a: Vec, b: Vec): boolean };
    /** the next corner on the way to `at`; that itself while nobody knows of one */
    const corner = (at: Vec): Vec => {
      const p = hero.pos, key = `${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}`, has = ways.get(key), w = has?.way; if (has && gap(p, has.at) > 1) { has.at = { ...p }; has.since = clock; }
      /* (whoever hangs at a corner gets his way anew from there, once for each spot) */ const hangs = !!has && clock - has.since > HANGS && gap(p, has.from) > 1, off = hangs || (w ? gap(p, on(w, p)) > OFF : !has || (clock - has.asked > 3 && gap(p, has.from) > 4));
      if (off && nav.ask && hero.grounded && gap(p, at) < FAR && (!has || clock - has.asked > 1)) {
        const a = nav.nearest(p, 2), b = nav.nearest(at, 4), one = { way: w ?? null, from: { ...p }, asked: clock, at: { ...p }, since: clock }; ways.set(key, one); if (ways.size > 12) ways.delete(ways.keys().next().value!);
        if (a && b) nav.ask(a, b, (path) => { one.way = path?.length ? new Way([a, ...path]) : null; }, true);
      }
      if (!w) return at; /* (the one after the next only when nothing stands between: at the end of a railing he was led into it) */ const c = w.over(p) ? at : w.next(p), a = nav.nearest(p, 1);
      return !a || nav.lineClear(a, c) ? c : w.over(p, 0.35) ? at : w.next(p, 0.35);
    };
    /** where on its corners he is */ const on = (w: Way, p: Vec): Vec => { const s = w.along(p), i = Math.max(1, w.at.findIndex((l) => l >= s)), a = w.corners[i - 1]!, b = w.corners[i] ?? a, k = (s - w.at[i - 1]!) / (gap(a, b) || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; };
    /** The gate he has just come to: from there on he is on the way behind it, though the ground is still the district's before it. (Without this the arrow turned back to the gate as soon as he was a step past it) */ let past: { at: Vec; to: string; from: string | undefined } | null = null; /** (between two boxes he is nowhere for some steps: then he is where he was last) */ let last: string | undefined;
    const to = (goal: Vec): Road | null => {
      const is = whose(hero.pos, null)?.id ?? last; last = is; if (past && (is !== past.from || gap(hero.pos, past.at) > BEHIND)) past = null;
      let all = road(hero.pos, goal, CARDS, gates, past?.to ?? is); if (!all) return null; if (all.length && gap(hero.pos, all[0]!.at) < PASSED) { past = { ...all[0]!, from: is }; all = all.slice(1); }
      const [first] = all, at = corner(first?.at ?? goal), name = first && CARDS.find((c) => c.id === first.to)?.name, here = CARDS.find((c) => c.id === is)?.name;
      return { goal, at, long: long(hero.pos, all, goal), ...(name && name !== here ? { name } : {}) };
    };
    return { tick(dt) { clock += dt; if ((t += dt) < EVERY) return; t = 0; mmo.roads = tracked(mmo).flatMap((q) => (q.at ? to(q.at) ?? [] : [])); }, end() { mmo.roads = []; } };
  },
} satisfies Part;
