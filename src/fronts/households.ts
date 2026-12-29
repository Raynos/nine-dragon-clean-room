// A private front has three views, from the skyline and from either side of
// the 12 m changeover. Pick the same household and the same opaque portion
// of its window in each. Coordinates are metres from the lower middle of
// the cut, before a shared wall's shallow-recess correction in make.ts.
import type { Bay, Home } from './form';
import { hash } from './plain';

type Colour = readonly [number, number, number];
export type Partition = 'cane' | 'quilt' | 'vent' | 'rack' | 'blind' | 'apron' | 'paper' | 'screen';
type Plan = readonly [Partition, Partition];
// One half of the flat is used differently from the other. A half can
// survive alone at the building edge, or beside a later walk-in.
const arrangements: Record<Home, readonly Plan[]> = {
  bedroom: [['cane', 'quilt'], ['quilt', 'blind'], ['screen', 'cane']],
  workshop: [['vent', 'rack'], ['rack', 'blind'], ['apron', 'vent']],
  kitchen: [['rack', 'vent'], ['apron', 'blind'], ['rack', 'apron']],
  living: [['paper', 'screen'], ['blind', 'paper'], ['cane', 'rack']],
  mahjong: [['screen', 'blind']], corridor: [['vent', 'screen']],
};
const finishes: readonly Colour[] = [
  [.056, .234, .19], [.068, .123, .266], [.43, .126, .076],
  [.52, .388, .203], [.469, .45, .372], [.213, .105, .053],
];
export interface Household {
  flat: number; finish: number; paint: Colour; side: -1 | 1; partition: Partition;
  left: number; right: number; foot: number; top: number;
  /** The horizontal bar remains visible through the clear part. */
  transom: number;
}

export function household(b: Bay): Household | undefined {
  const q = b.fill, h = b.hole;
  if (!h || (q.is !== 'window' && q.is !== 'balcony') || q.behind.own || !b.dice) return;
  if (h.wide < .32 || h.high < .47) return;
  // In plain.frontsOf the lamp groups the canonical windows 0/1, 2/3…
  // even on the reverse face. Recover the even member directly from
  // the seed. Never pair by the order of bays remaining after cuts.
  const second = b.walk ? 0 : b.dice.no & 1;
  const flat = b.seed - 3 * second;
  const side: -1 | 1 = (second === 1) === b.dice.forward ? 1 : -1;
  const plans = arrangements[q.behind.home];
  const [first, next] = plans[Math.floor(hash(flat + 317) * plans.length)]!;
  const partition = second ? next : first;
  const finish = Math.floor(hash(flat + 193) * finishes.length), paint = finishes[finish]!;
  const w = h.wide, t = h.high, half = w / 2, k = hash(b.seed + 941);
  const rise = Math.min(t * (.152 + .094 * k), .43);
  // Keep movement in the middle of the glass. A sleeping net belongs
  // inside the existing curtain, even in a window facing a public path.
  let left = -half, right = half, foot = 0, top = t;
  if (partition === 'blind' || partition === 'vent') foot = t - rise;
  else if (partition === 'apron' || partition === 'rack' || partition === 'quilt') top = rise;
  else {
    const width = Math.min(w * (.164 + k * (q.behind.somebody ? .052 : .133)), .52);
    if (side === 1) left = half - width;
    else right = width - half;
  }
  const transom = t * (.584 + .129 * hash(flat + 281));
  return { flat, finish, paint, partition, side, left, right, foot, top, transom };
}

/** The aperture need not be centred. Fit both shutter leaves in the
 * narrower margin, then leave the service pipe clear at the jamb. */
export function leafWidth(b: Bay): number {
  const h = b.hole!, clearance = b.hung.some(q => q.is === 'pipe') ? .116 : .044;
  return Math.min(h.wide * .46, h.x - clearance, b.wide - h.x - h.wide - clearance);
}
