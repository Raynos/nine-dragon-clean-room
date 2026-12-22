// The border of what is open. A player may be in the open districts (`open`, `walk` in their cards) and nowhere else: every way out to a
// district that is not open yet is closed by a solid gate, and whoever gets over it, or glides off, is set back where he last stood.
// Rules only, no picture: dress.ts draws the gates. As long as no district is open there is no border: then only builders are here.
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import { away, type Box, type Card, type Way } from './district';

/** m he may be outside before it counts, to the side and up or down (a floor above or below is another street), and how long he may stay there: on the ground, and in the air (s). A jump over a corner is no crime */
const SLACK = 3, STOREY = 0.5, STANDS = 1, FLIES = 3;
const walkOf = (c: Card): readonly Box[] => c.walk ?? [c.box];
/** the ways to be closed now */
export const closed = (cards: readonly Card[]): Way[] => { const open = new Set(cards.filter((c) => c.open).map((c) => c.id)); return cards.filter((c) => c.open).flatMap((c) => (c.ways ?? []).filter((w) => !open.has(w.to))); };
/** a gate as something solid, half a metre thick */
export const gateSolid = ({ at, facing, wide, high }: Way): Solid => ({ tone: 'wall', x: at.x, y: at.y + high / 2, z: at.z, hx: wide / 2, hy: high / 2, hz: 0.25, rot: { x: 0, y: Math.sin(facing / 2), z: 0, w: Math.cos(facing / 2) } });

export class Edge {
  private readonly boxes: readonly Box[]; private out = 0; /** where he last stood inside */ last: { at: Vec; facing: number } | null = null;
  constructor(cards: readonly Card[], /** for whoever was never inside: the nearest spot that is open */ private readonly near: (p: Vec) => { at: Vec; facing: number } | null = () => null) { this.boxes = cards.filter((c) => c.open).flatMap(walkOf); }
  inside(p: Vec): boolean { return !this.boxes.length || this.boxes.some((b) => p.y >= b.min.y - STOREY && p.y <= b.max.y + STOREY && away({ ...p, y: b.min.y }, b) <= SLACK); }
  /** once a tick. Where to set him back to, or null */
  tick(h: { pos: Vec; facing: number; grounded: boolean; dead: boolean }, dt: number): { at: Vec; facing: number } | null {
    if (!this.boxes.length || h.dead) { this.out = 0; return null; }
    if (this.inside(h.pos)) { this.out = 0; if (h.grounded && this.boxes.some((b) => away(h.pos, b) === 0)) this.last = { at: { ...h.pos }, facing: h.facing }; return null; }
    this.out += dt; if (this.out < (h.grounded ? STANDS : FLIES)) return null; this.out = 0; return this.last ? { at: this.last.at, facing: this.last.facing + Math.PI } : this.near(h.pos);
  }
}

/** m: how high a man steps up, how high he stands, and how far he keeps from a wall */
const STEP = 0.45, TALL = 1.7, WIDE = 0.3;
/** The heights and places where nobody can stand for this solid thing: floors less than a man under it, or more than a step below its top.
 *  The enemies' floors were felt in the city alone; what a district adds shuts them here (open.ts) */
export function shuts({ x, y, z, hx, hy, hz, rot: q }: Solid): { min: Vec; max: Vec } {
  const n = Math.abs, of = (a: number, b: number, c: number): number => n(a) * hx + n(b) * hy + n(c) * hz, { x: i, y: j, z: k, w } = q ?? { x: 0, y: 0, z: 0, w: 1 };
  const X = of(1 - 2 * (j * j + k * k), 2 * (i * j - k * w), 2 * (i * k + j * w)) + WIDE, Y = of(2 * (i * j + k * w), 1 - 2 * (i * i + k * k), 2 * (j * k - i * w)), Z = of(2 * (i * k - j * w), 2 * (j * k + i * w), 1 - 2 * (i * i + j * j)) + WIDE;
  return { min: { x: x - X, y: y - Y - TALL, z: z - Z }, max: { x: x + X, y: y + Y - STEP, z: z + Z } };
}
