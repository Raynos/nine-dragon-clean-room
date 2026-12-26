// What a district carries outside its box. Its box is where he is in it, and is measured everywhere; but its stair may climb 33 m over that, its lift end on another district's street. On a computer everybody within 90 m stands,
// so it was never missed. A phone holds two or three, the nearest: and measured by its box the district whose stair he stood on was the fourth, and he fell through it, 14 m (the Foundry's stair to Black Streets,
// 26 December 2026; also the boards at the top of the lantern hoist and of the tower lift). So a phone measures to these boxes too:
//
//   reach/<city>.json   the floors that only this district holds up and where he counts as in another one, or in none, as small boxes: most of them outside its box, some where two boxes lie over each other. Out of the net of ways, by BAKE=1 in tests/zone/floors-on-phones.test.ts, which fails when one is missing
//   its `rides`         the way of a cage, from end to end: whoever rides stands on it all the way
import now from '../../../pages/city/now.json';
import type { Vec } from '../../core/hook';
import { away, whose, type Box, type Card } from './district';

/** x, y, z of its low corner, then of its high one */ export type Row = readonly [number, number, number, number, number, number];
const FILES = import.meta.glob<Readonly<Record<string, readonly Row[]>>>('./reach/*.json', { eager: true, import: 'default' }), LISTS = FILES[`./reach/${now.city}.json`] ?? {};
/** m: a ride is cut into pieces so long, or the box round a slanting one would lie over half the city; and so wide is a cage each way */ const PIECE = 8, CAGE = 2;
const along = ([a, b]: readonly [Vec, Vec]): Box[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / PIECE)), at = (k: number): Vec => ({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, z: a.z + (b.z - a.z) * k / n });
  return Array.from({ length: n }, (_, k) => { const p = at(k), q = at(k + 1); return { min: { x: Math.min(p.x, q.x) - CAGE, y: Math.min(p.y, q.y), z: Math.min(p.z, q.z) - CAGE }, max: { x: Math.max(p.x, q.x) + CAGE, y: Math.max(p.y, q.y) + CAGE, z: Math.max(p.z, q.z) + CAGE } }; });
};
const known = new WeakMap<Card, readonly Box[]>();
/** the boxes of what it carries outside its own */
export function carried(c: Card): readonly Box[] {
  let l = known.get(c); if (!l) known.set(c, l = [...(LISTS[c.id] ?? []).map(([x0, y0, z0, x1, y1, z1]): Box => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } })), ...(c.rides ?? []).flatMap(along)]); return l;
}
/** m from it: from its box, or from the nearest thing it carries outside that */
export const off = (p: Vec, c: Card): number => { let d = away(p, c.box); for (const b of carried(c)) d = Math.min(d, away(p, b)); return d; };

/** the next corner the arrow shows him (../open/road.ts), or null */ export const arrow: { at: Vec | null } = { at: null };
/** m: so far along the arrow the floors have to be there before he comes, four seconds at a run; how often it is asked; how near a floor outside a box is one he is about to step on, and how near to that line */ const AHEAD = 24, STEP = 3, EDGE = 4, BY = 1.5;
/** Whose floors he stands on, or is about to: under him and right before him, and where the arrow leads him next. They come in first, and never go. `feet`: where he stands; `to`: the arrow's next corner */
export function needs(cards: readonly Card[], feet: Vec, to: Vec | null): Set<string> {
  const out = new Set<string>(), asks = (p: Vec, m: number): void => { const own = whose(p, null, cards); if (own) out.add(own.id); for (const c of cards) if (carried(c).some((b) => away(p, b) <= m)) out.add(c.id); }; asks(feet, EDGE); if (!to) return out;
  const d = Math.hypot(to.x - feet.x, to.y - feet.y, to.z - feet.z); for (let s = STEP; s < Math.min(d, AHEAD) + STEP; s += STEP) { const k = Math.min(1, s / (d || 1)); asks({ x: feet.x + (to.x - feet.x) * k, y: feet.y + (to.y - feet.y) * k, z: feet.z + (to.z - feet.z) * k }, BY); } return out;
}
/** The same from one asking to the next: whoever rides keeps those he got on at until he is off, for a cage may go round a corner, far from any box. `lift`: the id of the one he stands in, or null */
export class Needs {
  private boarded: Set<string> | null = null;
  now(cards: readonly Card[], feet: Vec, to: Vec | null, lift: string | null): Set<string> {
    const out = needs(cards, feet, to); if (lift === null) { this.boarded = null; return out; }
    this.boarded ??= new Set([...needs(cards, feet, null), ...cards.flatMap((c) => (c.id === lift ? [lift] : []))]); for (const id of this.boarded) out.add(id); return out;
  }
}
