// The end of the ring road, between the bridge to the New Tower and the head of the public stair: 40 m of road over the gorge, shops against the rock, a rail, and white paper moons on wires over it.
// Road and rock are the city's own; what is ours is made out of this list (../quarter.ts).
import type { Trade } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import type { Front } from '../../look/street/plan';
import { turned } from '../../look/things/make';
import { at, beside, RED, type Quarter } from '../quarter';
import { BENCHES, HEAD, MOONS, MOON_GATES, RIM, rim, shops, STALL, Y } from './where';

const TRADES: readonly (readonly Trade[] | null)[] = [['roast'], ['cakes', 'tea'], ['electric'], null, ['noodles', 'fruit']], CUTS = [139.6, 147, 154.6, 162.2, 169.8, 177.6];
const FRONTS: readonly Front[] = TRADES.map((sells, i): Front => { const a = CUTS[i]!, b = CUTS[i + 1]!, wide = Math.hypot(shops(b) - shops(a), b - a); return { id: `end ${i}`, left: [shops(a), a], right: [shops(b), b], foot: [Y, Y], top: Y + [9.4, 12.6, 9.4, 12.6, 9.4][i]!, deep: 2.2, corner: true, ground: sells ? 'shops' : 'homes', ...(sells ? { sells } : {}), doors: [{ id: `end door ${i}`, at: i % 2 ? 1.3 : wide - 1.3, y: Y, wide: 1.2, high: 2.4, open: false }] }; });
const DARK: Paint = { scan: 'plain', tint: [.03, .025, .022], wet: .3 }, paper = (glow: number, warm = 0): Paint => ({ scan: 'plain', tint: [1, .93 - warm, .78 - warm * 1.6], glow });
/** a moon of paper on ribs, more than a metre high, on a wire over the road; a light in each */
function moons(b: Block): void {
  const s = b.walls; for (const [i, z] of MOONS.entries()) {
    const x0 = rim(z) + .1, x1 = shops(z) - .1, y0 = Y + 5.4, y1 = Y + 5.9, x = (x0 + x1) / 2 + (i % 2 ? .7 : -.7), t = (x - x0) / (x1 - x0), y = y0 + (y1 - y0) * t - 4 * .5 * t * (1 - t), r = i === 2 ? .92 : .72, n = 16; s.tube([[x0, Y, z], [x0, y0 + .3, z]], .06, RED, 7);
    s.tube(Array.from({ length: 11 }, (_, k): V3 => { const q = k / 10; return [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q - 4 * .5 * q * (1 - q), z]; }), .012, DARK, 4);
    turned(s, [x, y - .1 - 2 * r, z], Array.from({ length: n + 1 }, (_, k) => { const a = k / n * Math.PI; return [Math.max(.05, Math.sin(a) * r + (k % 2 ? .012 : 0)), (1 - Math.cos(a)) * r] as const; }), paper(.1), 22, { paints: Array.from({ length: n + 1 }, (_, k) => paper((.045 + .055 * Math.sin(k / n * Math.PI)) * (k % 2 ? 1.12 : .82), .12 * (1 - k / n))) });
    s.lamp({ at: [x, y - 2 * r - .5, z], colour: [1, .93, .8], power: 120, reach: 10, kind: 'lamp' });
  }
}
// The two bridge ends straddle vertices of the curved lip. Split at
// both jambs without replacing the straight stretches between them.
function rails(): Quarter['rails'] {
  const lengths = RIM.slice(1).map(q => q[1]);
  const points = new Set<number>([...lengths, ...MOON_GATES.flatMap(({ z, width }) => [z - width / 2, z + width / 2])]);
  const all = [...points].sort((a, b) => b - a);
  return all.slice(1).flatMap((z, i) => {
    const from = all[i]!;
    if (MOON_GATES.some(g => Math.abs(g.z - (z + from) / 2) < g.width / 2)) return [];
    return [[rim(from), from, rim(z), z] as const];
  });
}

export const QUARTER: Quarter = {
  plan: { id: 'station-road-end', seed: 24140, bare: true, way: ([142, 150, 158, 166, 174] as const).map((z) => ({ at: [(rim(z) + shops(z)) / 2, Y, z], free: 3 })), yard: 4, fronts: FRONTS }, y: Y, benches: BENCHES, lines: [], ends: [],
  ground: [...beside(RIM, (z) => shops(z) + .1, 138.7, 178), [at(HEAD.x), (z) => rim(z) + .02, HEAD.z0, HEAD.z1]],
  // along the gorge as far as the stair's head, behind it to the end, and across the end, with a view over the sea
  rails: [[223.7, 178, 216.1, 178], [216.1, 178, 215.94, 175.5], [215.8, 173.6, 215.6, 170], ...rails()],
  lamps: [[216.5, 177.2, 60]],
  goods: [['stall', 219.4, 143.4, -98, 21], ['cart', 214.7, 156, 86, 24], ['cart', 214.1, 146.8, 84, 29], ['crates', 221.7, 163.2, -95, 33], ['crates', 222.3, 169, -94, 36], ['basket', 220.2, 156.2, 0, 7], ['basket', 220.3, 157, 0, 12], ['gas', 220.6, 151.2, 0, 4], ['pot', 215.9, 171.8, 0, 41], ['pot', 215.2, 163.6, 0, 44], ['pot', 212.9, 139.8, 0, 47], ['pot', 223, 177.2, 0, 52], ['carton', 222.1, 166.4, 25, 9]],
  things: [['tea-counter', ...STALL], ['grain-bins', 221.6, 160.6, -95], ['jute-sack', 222.2, 171.4, 10], ['hamper', 220.1, 147.2, -98], ['loading-basket', 215.6, 158, 40]],
  more: moons,
};
