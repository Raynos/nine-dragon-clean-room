// What of Temple Street is drawn and solid: a worker draws it while he is still somewhere else (src/zone/city/shapes.ts). The set's props, ash and smoke are in look.ts.
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { across } from './across';
import { coils } from './coils';
import { SOLID, hollow } from './hollow';
import { STALL, stall } from './paper';
import { shops } from './shops';
import { STANDS, candles } from './stands';
import { GIFTS, HOUSES, TURN } from './where';

const RAD = Math.PI / 180, turned = (b: Solid): Solid => { const h = (TURN * RAD) / 2 + (b.rot ? Math.atan2(b.rot.y, b.rot.w) : 0), c = Math.cos(TURN * RAD), n = Math.sin(TURN * RAD); return { ...b, x: b.x * c + b.z * n, z: -b.x * n + b.z * c, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } }; };
/** The lens stays out from under the shops' lean-tos and out of their rooms, or a ceiling fills the picture while he fights before them */
const LENS: readonly Solid[] = HOUSES.map((h): Solid => ({ x: h.front - 0.8, y: 3.05, z: h.s, hx: 1.85, hy: 0.95, hz: h.half + 0.25, tone: 'wall' as const })).concat([{ x: GIFTS.q, y: 2.55, z: GIFTS.s + 0.22, hx: 1.3, hy: 0.32, hz: 0.7, tone: 'wall' }]);
export const shapes: Shapes = () => {
  const all: Record<string, Shape> = {}; for (const [name, part] of Object.entries({ hollow, shops, coils, candles })) { const s = (all[name] = new Shape()); s.at([0, 0, 0], TURN, () => part(s)); }
  across((all.across = new Shape())); const s = (all.stall = new Shape()); s.at([0, 0, 0], TURN, () => s.at([GIFTS.q, 0.03, GIFTS.s], 0, () => stall(s)));
  return { look: { shapes: all, lens: LENS.map(turned) }, lamps: Object.values(all).flatMap((s) => s.lamps), solids: [], prints: [], ground: { solids: [...SOLID, ...STANDS, { x: GIFTS.q, y: 0.45, z: GIFTS.s, hx: STALL.wide / 2, hy: 0.45, hz: STALL.deep / 2, tone: 'wall' as const }].map(turned) } };
};
