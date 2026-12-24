// The ways out of the districts, which of them are shut, and what a solid thing does to the floors under it. Nobody is held in the open districts: the whole cube is his
// (open.ts). `Edge` was the border; now it only says where the dressed streets end. Rules only, no picture: dress.ts draws the gates.
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { away, spread, type Box, type Card, type Way } from './district';

/** m he may be outside before it counts, to the side and up or down (a floor above or below is another street), and how long he may stay there: on the ground, and in the air (s). A jump over a corner is no crime */
const SLACK = 3, STOREY = 0.5, STANDS = 1, FLIES = 3,
  /** Below all that is open round him (so far, m) nothing is left to land on but bare city, and the landing would hurt: then he is fetched after so long */ ROUND = 40, FALLS = 0.25;
const walkOf = (c: Card): readonly Box[] => c.walk ?? [c.box];
type Done = (mission: string) => boolean;
/** he has not finished the mission that opens it */
export const locked = (w: Way, done: Done): boolean => !!w.until && !done(w.until);
/** The ways to be closed by the city now (a locked one its district closes itself): those into a district that a mission has shut for him (`after`), and no others. The whole cube is his: into what
 *  nobody has dressed yet he walks, and finds the plain city. Until 23 December 2026 a shutter stood at each of those ways, 33 of them, with an unseen wall over most */
export const closed = (cards: readonly Card[], done: Done): Way[] => { const shut = new Set(cards.filter((c) => !c.open && c.after).map((c) => c.id)); return cards.filter((c) => c.open).flatMap((c) => (c.ways ?? []).filter((w) => !locked(w, done) && shut.has(w.to))); };
/** a gate as something solid, half a metre thick */
export const gateSolid = ({ at, facing, wide, high, over = 0 }: Way): Solid => ({ tone: 'wall', x: at.x, y: at.y + (high + over) / 2, z: at.z, hx: wide / 2, hy: (high + over) / 2, hz: 0.25, rot: { x: 0, y: Math.sin(facing / 2), z: 0, w: Math.cos(facing / 2) } });

export class Edge {
  private readonly boxes: readonly Box[]; private out = 0; private fell = 0; /** where he last stood inside */ last: { at: Vec; facing: number } | null = null;
  constructor(cards: readonly Card[], /** for whoever was never inside: the nearest spot that is open */ private readonly near: (p: Vec) => { at: Vec; facing: number } | null = () => null) { this.boxes = cards.filter((c) => c.open).flatMap(walkOf); }
  inside(p: Vec): boolean { return !this.boxes.length || this.boxes.some((b) => p.y >= b.min.y - STOREY && p.y <= b.max.y + STOREY && away({ ...p, y: b.min.y }, b) <= SLACK); }
  private under(p: Vec): boolean { const near = this.boxes.filter((b) => away({ ...p, y: b.min.y }, b) <= ROUND); return near.length > 0 && near.every((b) => p.y < b.min.y - STOREY); }
  /** once a tick. Where to set him back to, or null */
  tick(h: { pos: Vec; facing: number; grounded: boolean; dead: boolean }, dt: number): { at: Vec; facing: number } | null {
    if (!this.boxes.length || h.dead) { this.out = this.fell = 0; return null; }
    if (this.inside(h.pos)) { this.out = this.fell = 0; if (h.grounded && this.boxes.some((b) => away(h.pos, b) === 0)) this.last = { at: { ...h.pos }, facing: h.facing }; return null; }
    this.out += dt; const under = !h.grounded && this.under(h.pos); this.fell = under ? this.fell + dt : 0; if (this.fell < FALLS && this.out < (h.grounded ? STANDS : FLIES)) return null; this.fell = 0; this.out = 0; return this.last ? { at: this.last.at, facing: this.last.facing + Math.PI } : this.near(h.pos);
  }
}

/** m: how high a man steps up, how high he stands, and how far he keeps from a wall */
const STEP = 0.45, TALL = 1.7, WIDE = 0.3;
/** The heights and places where nobody can stand for this solid thing: floors less than a man under it, or more than a step below its top.
 *  The enemies' floors were felt in the city alone; what a district adds shuts them here (open.ts) */
export function shuts(b: Solid): { min: Vec; max: Vec; /** What stands askew or leans shuts only where a man on that floor would be inside it, and not all of the upright box round it: a wall of 52 m took its whole street from them */ on?: (x: number, y: number, z: number) => boolean } {
  const { x, y, z, hx, hy, hz } = spread(b), box = { min: { x: x - hx - WIDE, y: y - hy - TALL, z: z - hz - WIDE }, max: { x: x + hx + WIDE, y: y + hy - STEP, z: z + hz + WIDE } }; if (!b.rot) return box;
  // (its three own ways, in the city's; does each lie along one of the city's, its box is the thing itself)
  const { x: i, y: j, z: k, w } = b.rot, own = [[1 - 2 * (j * j + k * k), 2 * (i * j + k * w), 2 * (i * k - j * w), b.hx], [2 * (i * j - k * w), 1 - 2 * (i * i + k * k), 2 * (j * k + i * w), b.hy], [2 * (i * k + j * w), 2 * (j * k - i * w), 1 - 2 * (i * i + j * j), b.hz]] as const;
  if (own.every(([p, q, r]) => Math.max(Math.abs(p), Math.abs(q), Math.abs(r)) > 1 - 1e-6)) return box;
  const wide = own.map(([, q, , h]) => h + WIDE * Math.sqrt(Math.max(0, 1 - q * q)));
  // (he is a line from a step over the floor up to his head: which part of it lies between each pair of its sides, and is anything left?)
  return { ...box, on: (px, py, pz) => { let from = STEP, to = TALL; for (let n = 0; n < 3; n++) { const [p, q, r] = own[n]!, e = wide[n]!, d = (px - x) * p + (py - y) * q + (pz - z) * r; if (Math.abs(q) < 1e-6) { if (Math.abs(d) > e) return false; continue; } const a = (-e - d) / q, c = (e - d) / q; from = Math.max(from, Math.min(a, c)); to = Math.min(to, Math.max(a, c)); if (from > to) return false; } return true; } };
}
