// Can the story be followed with the marker hidden? For each stretch of quests 1 and 2: is the next thing to go to in
// plain sight from where the stretch begins, and how far does one ever walk towards it without seeing it? Rays from
// head height against everything drawn. It says that a thing can be seen, not that it catches the eye: look at pictures for that.
import type { Vec } from '../../src/core/hook';
import type { HandCity } from '../../src/ground/city';
import type { FlatNav } from '../../src/ground/flat-nav';
import type { Build, P3, Part } from '../../src/places/build';
import { Eyes } from '../places/eyes';

export interface Stretch {
  from: string; to: string; what: string;
  /** what is looked for: whatever is built this near the place (m), between these heights over its ground; none: somebody standing there */
  built?: { near: number; up: readonly [number, number] };
  /** or one landmark of the place, by its name there */
  mark?: string;
  /** or the one thing on it that says what it is: the piece at this point */
  piece?: P3;
}
/** in the order they are walked */
export const STRETCHES: readonly Stretch[] = [
  { from: 'dragon-gate-square:way-in', to: 'dragon-gate-square:heart', what: 'the gold board of the temple, over the end of the road', piece: [28.6, 270.6, -2] },
  { from: 'dragon-gate-square:heart', to: 'dragon-gate-square:first-scene', what: 'the stairs, and Old Yeung at them' },
  { from: 'dragon-gate-square:ling', to: 'dragon-gate-square:tea-stall', what: 'the tea stall', built: { near: 5, up: [1.2, 5] } },
  { from: 'dragon-gate-square:tea-stall', to: 'dragon-gate-square:clock-yard', what: 'the broken clock', mark: 'broken-clock' },
  { from: 'dragon-gate-square:clock-yard', to: 'through-tower-station:station', what: 'the tower', built: { near: 25, up: [8, 90] } },
  { from: 'through-tower-station:station', to: 'through-tower-station:toll-yard', what: 'the yard with the Carp Boys' },
];
/** nobody walks further than this without seeing where they are going (m): three seconds at a run */
export const BLIND = 18;
const EYE = 1.6, EVERY = 2;

export interface Sight { what: string; atStart: boolean; /** metres walked */ far: number; /** the longest walk without it, and where that began */ blind: number; blindAt: Vec | null; walk: boolean }

const p3 = (v: Vec, up: number): P3 => [v.x, v.y + up, v.z];

export function sight(city: HandCity, nav: FlatNav, s: Stretch): Sight {
  // (a thing of the next District is seen past everything in this one)
  const all = { parts: [...city.builds.values()].flatMap((b) => b.parts) } as unknown as Build, eyes = eyesOf(city, all), to = city.spot(s.to), from = city.spot(s.from);
  const things: Part[] = s.piece ? all.parts.filter((p) => Math.hypot(p.x - s.piece![0], p.y - s.piece![1], p.z - s.piece![2]) < 0.6) : s.mark ? [...city.builds.values()].flatMap((b) => b.parts.filter((p) => p.mark !== undefined && b.marks[p.mark].id === s.mark)) : s.built ? all.parts.filter((p) => !p.ghost && Math.hypot(p.x - to.x, p.z - to.z) < s.built!.near && p.y - to.y > s.built!.up[0] && p.y - to.y < s.built!.up[1]) : [];
  const sees = (at: Vec): boolean => {
    const e = p3(at, EYE);
    if (!s.built && !s.mark && !s.piece) return eyes.clear(e, p3(to, 1.5), 0.6);
    return things.some((p) => { const d = [p.x - e[0], p.y - e[1], p.z - e[2]], l = Math.hypot(d[0], d[1], d[2]); return eyes.look(e, [d[0] / l, d[1] / l, d[2] / l], l + 1)?.part === p; });
  };
  const way = nav.path(from, to), out: Sight = { what: s.what, atStart: sees(from), far: 0, blind: 0, blindAt: null, walk: !!way };
  let run = 0, since: Vec | null = null, at = from;
  for (const q of way ?? []) {
    const l = Math.hypot(q.x - at.x, q.y - at.y, q.z - at.z), n = Math.max(1, Math.ceil(l / EVERY)), a = at;
    for (let i = 1; i <= n; i++) {
      const p = { x: a.x + ((q.x - a.x) * i) / n, y: a.y + ((q.y - a.y) * i) / n, z: a.z + ((q.z - a.z) * i) / n };
      out.far += l / n;
      if (sees(p)) { run = 0; since = null; continue; }
      since ??= p; run += l / n;
      if (run > out.blind) { out.blind = run; out.blindAt = since; }
    }
    at = q;
  }
  return out;
}
const kept = new WeakMap<HandCity, Eyes>();
function eyesOf(city: HandCity, all: Build): Eyes { let e = kept.get(city); if (!e) kept.set(city, (e = new Eyes(all))); return e; }

export const say = (s: Sight): string => `${s.what}: ${s.atStart ? 'seen' : 'NOT seen'} from the start, ${s.walk ? `${s.far.toFixed(0)} m, longest blind walk ${s.blind.toFixed(0)} m${s.blindAt ? ` from ${[s.blindAt.x, s.blindAt.y, s.blindAt.z].map((v) => v.toFixed(0)).join(' ')}` : ''}` : 'no way there on foot'}`;
