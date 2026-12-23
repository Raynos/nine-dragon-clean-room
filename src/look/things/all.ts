// All shared furniture, and how a room gets its own out of it.
import { Shape } from '../parts/shape';
import { THINGS } from '../../plan/rooms/things';
import { dice } from '../stand/street';
import { HOME } from './home';
import { WORK } from './work';
import { MORE } from './more';
import { PLANK, Rough } from './make';
import type { Look } from './thing';

export const LOOKS: readonly Look[] = [...HOME, ...WORK, ...MORE];
export const looksOf = (kind: string): Look[] => LOOKS.filter((l) => l.kind === kind);
export const sizeOf = (l: Look): readonly [number, number, number] => { const q = l.size ?? THINGS[l.kind]; if (!q) throw new Error(`room sheets know no ${l.kind}`); return q; };
/** a steady number for a name, so that a room is the same every time */
export const seedOf = (name: string): number => { let h = 2166136261; for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619); return h >>> 0; };
/** One piece as a mesh of its own. `least`: 0 near, LEAST.street and LEAST.far for the thinned ones (make.ts). */
export function piece(l: Look, seed = 1, least = 0, s: Shape = least ? new Rough(least) : new Shape()): Shape { const [w, d, h] = sizeOf(l); l.draw(s, dice(seed), [w, d, h]);
  // (slats and bars are too thin to be seen from there one by one, but not all together)
  if (least && s.triangles < 24) s.box([-w * .46, h * .42, -d * .44], [w * .46, h * .56, d * .44], PLANK);
  return s; }
