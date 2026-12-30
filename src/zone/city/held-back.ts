// Which districts near by don't come in, or go again. Everything within 90 m used to come, whether one could see it or not: in the Night Market, a hall under a deck, eighteen of them.
//
// - A closed hall (`closed` on its card): what no opening shows from in there is held back, on every machine. Out of its boxes, or near one of its doors, all of it comes as ever. On a computer
//   what is in already stays; a phone, which has no memory to spare, lets it go.
// - A phone holds the district he stands in and MORE others, those he can be in first, and nothing that is further than BESIDE. If they weigh more than ROOM together, the farthest are left out. The plain city
//   stands there then, as it does beyond 90 m; their files lie ready (files-ahead.ts).
import { away, FIRST, hidden, type Card } from './district';
import { carried } from './reach';
import type { Vec } from '../../core/hook';
import type * as THREE from 'three/webgpu';

/** bytes of shapes and own pictures on the graphics chip for all districts together. (24 December 2026, a phone in the Night Market: 526 MB for eighteen, and 650 for all that is no district) */
export const ROOM = 360e6;
/** bytes: what one weighs that never was in */ const USUAL = 30e6;
/** s: so much sooner counts one that is in, and m it may be further off, so that two don't take turns */ const STAYS = 1, LEAVES = 45;
/** m he has to be out of a closed hall until it is open to all again */ const OUT = 1;

/** the hall he is in, if one can't see out of it everywhere. `was`: its id a moment ago */
export function hallAt(cards: readonly Card[], at: Vec, was: string | null): Card | null {
  return cards.find((c) => c.closed?.in.some((b) => away(at, b) <= (c.id === was ? OUT : 0))) ?? null;
}
/** How far a district is for somebody on foot (m), and the point he has to go to for it. A hall right under his feet of which he sees nothing is as far as the nearest way into it, for he must walk round to its stair. `eye`: 1.7 m over the floor */
export function onFoot(c: Card, eye: Vec, overhead = false): { d: number; to: Vec } {
  /* (and what it carries outside its box, reach.ts, is a floor of its own: there he is at it) */ const at = boxOnFoot(c, eye, overhead); let best = at; for (const { min, max } of carried(c)) { const to = { x: Math.min(max.x, Math.max(min.x, eye.x)), y: Math.min(max.y, Math.max(min.y, eye.y)), z: Math.min(max.z, Math.max(min.z, eye.z)) }, d = away(eye, { min, max }); if (d < best.d) best = { d, to }; } return best;
}
function boxOnFoot(c: Card, eye: Vec, overhead: boolean): { d: number; to: Vec } {
  const { min, max } = c.box, mid = (a: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, a)), d = away(eye, c.box), straight = { d, to: { x: mid(eye.x, min.x, max.x), y: mid(eye.y, min.y, max.y), z: mid(eye.z, min.z, max.z) } };
  const in_ = [...(c.ways ?? []), ...(c.joins ?? [])]; if (!d || overhead || !in_.length || !hidden(c, { x: eye.x, y: eye.y - 1.7, z: eye.z })) return straight;
  const way = in_.map(({ at }) => ({ d: Math.hypot(at.x - eye.x, at.y + 1.7 - eye.y, at.z - eye.z), to: at })).reduce((a, b) => (b.d < a.d ? b : a)); return way.d > d ? way : straight;
}
/** m a second: standing he is taken to go so fast, for he may set off at any moment; and on his way so fast to what he doesn't head for (in Shutter Street two lanes beside him came before the square he ran to) */ const PACE = 4, ASIDE = 1;
/** s until he can be in it: by how fast he heads there (`going`, m a second), and what is behind him counts double. Standing, his back is where the lens doesn't look (`looks`) */
export function reach({ d, to }: { d: number; to: Vec }, eye: Vec, going: { x: number; z: number }, looks: { x: number; z: number }): number {
  // A visible floor directly below is as close as it was at rest. Running
  // across it mustn't postpone it like a side street. At takeoff that left
  // the whole Night Market absent until he landed on the deck above it.
  if (to.x === eye.x && to.z === eye.z && to.y < eye.y) return d / PACE;
  const x = to.x - eye.x, z = to.z - eye.z, l = Math.hypot(x, z) || 1, there = (v: { x: number; z: number }): number => (v.x * x + v.z * z) / l, runs = Math.hypot(going.x, going.z) > 1;
  return d / (runs ? Math.max(ASIDE, there(going)) : PACE) * (there(runs ? going : looks) < 0 ? 2 : 1);
}
/** a district near by: how far it is, how long he needs to it (s), whether he stands in it, whether it is in, and what it weighed when it last was */
export interface Near { id: string; d: number; t: number; own?: boolean; in: boolean; bytes?: number }
/** On a phone: so many besides the one he stands in; from so near on (m); and so long one stays that is no longer among them (s), for he may turn round again.
 *  (25 December 2026: ten stood round the first square, 250 of the 643 MB on its chip. All within 30 m were still seven. And from 12 m on he was inside before the district was there: running he needs 2.5 s for 16 m, and as long takes a district) */
export const MORE = 2, BESIDE = 30, PATIENCE = 3, /** s: nobody comes in whom he cannot reach sooner. A district takes 2 to 3 s, so while he stands still only what is nearer than 20 m has to be there */ SOON = 5;
export class Held {
  private readonly last = new Map<string, number>();
  /** those that don't come in, or go again. `now`: s */
  out(near: readonly Near[], now: number, room = ROOM): Set<string> {
    let left = room, place = 0; const out = new Set<string>(), soon = (n: Near): number => (n.own ? -Infinity : n.t - (n.in ? STAYS : 0));
    for (const n of [...near].sort((a, b) => soon(a) - soon(b))) {
      if (n.own || (place <= MORE && (n.in ? n.d < LEAVES : n.d < BESIDE && n.t < SOON))) { place++; this.last.set(n.id, now); } else if (!n.in || now - (this.last.get(n.id) ?? -Infinity) >= PATIENCE) { out.add(n.id); continue; }
      left -= n.bytes ?? USUAL; if (left < 0 && n.d >= FIRST) out.add(n.id);
    }
    for (const id of this.last.keys()) if (!near.some((n) => n.id === id)) this.last.delete(id); return out;
  }
}
/** bytes: its shapes, also those whose corners the page has given up (src/draw/uploaded.ts), and OWN for the pictures painted for it alone */
const OWN = 6e6;
export function weighs(top: THREE.Object3D): number {
  const seen = new Set<unknown>(); let n = OWN;
  top.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g) for (const a of [g.index, ...Object.values(g.attributes)]) if (a && !seen.has(a)) { seen.add(a); n += a.count * a.itemSize * ((a.array as Uint8Array | undefined)?.BYTES_PER_ELEMENT ?? 4); } });
  return n;
}
