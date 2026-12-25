// Which districts near by don't come in, or go again. Everything within 90 m used to come, whether one could see it or not: in the Night Market, a hall under a deck, eighteen of them.
//
// - A closed hall (`closed` on its card): what no opening shows from in there is held back, on every machine. Out of its boxes, or near one of its doors, all of it comes as ever. On a computer
//   what is in already stays; a phone, which has no memory to spare, lets it go.
// - A phone has a ceiling: the nearest districts first, and as soon as they weigh more than ROOM, the farthest are left out. The plain city stands there then, as it does beyond 90 m. What is
//   nearer than FIRST always comes, however heavy.
import { away, FIRST, type Card } from './district';
import type { Vec } from '../../core/hook';
import type * as THREE from 'three/webgpu';

/** bytes of shapes and own pictures on the graphics chip for all districts together. (24 December 2026, a phone in the Night Market: 526 MB for eighteen, and 650 for all that is no district) */
export const ROOM = 360e6;
/** bytes: what one weighs that never was in */ const USUAL = 30e6;
/** m: so much nearer counts one that is in, so that two don't take turns */ const STAYS = 15;
/** m he has to be out of a closed hall until it is open to all again */ const OUT = 1;

/** the hall he is in, if one can't see out of it everywhere. `was`: its id a moment ago */
export function hallAt(cards: readonly Card[], at: Vec, was: string | null): Card | null {
  return cards.find((c) => c.closed?.in.some((b) => away(at, b) <= (c.id === was ? OUT : 0))) ?? null;
}
/** a district near by, how far it is, whether it is in, and what it weighed when it last was */
export interface Near { id: string; d: number; in: boolean; bytes?: number }
/** On a phone: so many districts at the most, and none that is further off than this (m). Whatever is nearer than BESIDE comes all the same, or he would run into the plain city's front (25 December 2026: ten stood round the first square, 250 of the 643 MB on its chip) */
export const MOST = 2, REACH = 60, BESIDE = 12;
/** those that don't fit any more, the farthest first */
export function tooMuch(near: readonly Near[], room = ROOM): Set<string> {
  let left = room, place = 0; const out = new Set<string>(), by = (n: Near): number => n.d - (n.in ? STAYS : 0);
  for (const n of [...near].sort((a, b) => by(a) - by(b))) { left -= n.bytes ?? USUAL; place++; if ((left < 0 && n.d >= FIRST) || (place > MOST && n.d >= BESIDE) || by(n) > REACH) out.add(n.id); }
  return out;
}
/** bytes: its shapes, also those whose corners the page has given up (src/draw/uploaded.ts), and OWN for the pictures painted for it alone */
const OWN = 6e6;
export function weighs(top: THREE.Object3D): number {
  const seen = new Set<unknown>(); let n = OWN;
  top.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g) for (const a of [g.index, ...Object.values(g.attributes)]) if (a && !seen.has(a)) { seen.add(a); n += a.count * a.itemSize * ((a.array as Uint8Array | undefined)?.BYTES_PER_ELEMENT ?? 4); } });
  return n;
}
