// On whose ground is he? The boxes of the 24 districts are data (src/districts/ground.ts); here is what asks them.
import type { Vec } from '../../core/hook';
import { TERRITORY } from '../../districts/ground';
import { CARDS, whose, type Box, type Card } from './district';

const holds = ({ min, max }: Box, { x, y, z }: Vec): boolean => x >= min.x && x < max.x && y >= min.y && y < max.y && z >= min.z && z < max.z;
/** the district on whose ground that is, by its folder; null: open air over the gorge, or rock that is nobody's */
export const groundOf = (p: Vec): string | null => Object.keys(TERRITORY).find((id) => TERRITORY[id]!.some((b) => holds(b, p))) ?? null;
/** m from there to the district's ground, over, under or beside it */
const from = (id: string, p: Vec): number => Math.min(...TERRITORY[id]!.map(({ min, max }) => Math.hypot(...(['x', 'y', 'z'] as const).map((a) => Math.max(min[a] - p[a], 0, p[a] - max[a])))));
/** m: in the open air the last name stays until another ground is so much nearer, or it would change to and fro where he hovers */
const KEEPS = 8;
/** The district he is in, for its name: the dressed part he stands in, and between two of them the district whose ground it is. Whoever flies is somewhere too: in the
 *  open air it is the nearest ground, or far over another district the map still said Dragon Gate Square. `was`: the card he had last */
export function named(p: Vec, was: string | null, all: readonly Card[] = CARDS): Card | null {
  const card = whose(p, was, all); if (card) return card; const of = (id: string | null): Card | null => all.find((c) => c.id === id) ?? null, here = groundOf(p); if (here !== null) return of(here);
  const near = Object.keys(TERRITORY).filter((id) => of(id)).map((id) => [from(id, p), id] as const).sort((a, b) => a[0] - b[0]), last = of(was), old = near.find(([, id]) => id === (last?.partOf ?? last?.id)); if (!near.length) return null;
  return old && old[0] < near[0]![0] + KEEPS ? last : of(near[0]![1]);
}
