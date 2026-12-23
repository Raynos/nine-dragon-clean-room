// What of Temple Street is drawn and solid: a worker draws it while he is still somewhere else (src/zone/city/shapes.ts). The set's props, ash and smoke are in look.ts.
import type { Solid } from '../../core/place';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { across } from './across';
import { ARCADE_SOLID, arcade } from './arcade';
import { coils } from './coils';
import { SOLID, hollow } from './hollow';
import { LEDGE_LENS, LEDGE_SOLID, ledge } from './ledge';
import { STALL, stall } from './paper';
import { shops } from './shops';
import { STANDS, candles } from './stands';
import { TEA, TEA_SOLID, tea } from './tea';
import { GIFTS, HOUSES, TURN } from './where';

const RAD = Math.PI / 180, turned = (b: Solid): Solid => { const h = (TURN * RAD) / 2 + (b.rot ? Math.atan2(b.rot.y, b.rot.w) : 0), c = Math.cos(TURN * RAD), n = Math.sin(TURN * RAD); return { ...b, x: b.x * c + b.z * n, z: -b.x * n + b.z * c, rot: { x: 0, y: Math.sin(h), z: 0, w: Math.cos(h) } }; };
/** m: a wall goes into the city in pieces no longer than this. The enemies' map shuts the whole upright box round a solid (src/zone/city/edge.ts), and the street stands askew:
 *  the wall of stone doors, 52 m in one piece, took the floor of the whole lane from them */
const PIECE = 1.5;
const pieces = (b: Solid): Solid[] => {
  if (b.edge || b.rot || Math.max(b.hx, b.hz) <= PIECE / 2 || b.hy < 0.3) return [b]; const long = b.hx > b.hz ? 'x' : 'z', half = long === 'x' ? b.hx : b.hz, n = Math.ceil((2 * half) / PIECE), h = half / n;
  return Array.from({ length: n }, (_, i) => ({ ...b, [long]: b[long] - half + h * (2 * i + 1), [long === 'x' ? 'hx' : 'hz']: h }));
};
/** The lens stays out from under the shops' lean-tos and out of their rooms and from under the arcade's cloths, or a ceiling fills the picture while he fights before them */
const LENS: readonly Solid[] = HOUSES.map((h): Solid => ({ x: h.front - 0.8, y: 3.05, z: h.s, hx: 1.85, hy: 0.95, hz: h.half + 0.25, tone: 'wall' as const })).concat([{ x: GIFTS.q, y: 2.55, z: GIFTS.s + 0.22, hx: 1.3, hy: 0.32, hz: 0.7, tone: 'wall' }, { x: TEA.q - 0.1, y: 2.55, z: TEA.s - 0.25, hx: 1.45, hy: 0.4, hz: 0.8, tone: 'wall' }, { x: -4.75, y: 2.75, z: -20.2, hx: 0.55, hy: 0.45, hz: 5.4, tone: 'wall' }], LEDGE_LENS);
export const shapes: Shapes = () => {
  const all: Record<string, Shape> = {}; for (const [name, part] of Object.entries({ hollow, shops, coils, candles, ledge, arcade })) { const s = (all[name] = new Shape()); s.at([0, 0, 0], TURN, () => part(s)); }
  across((all.across = new Shape())); const s = (all.stall = new Shape()); s.at([0, 0, 0], TURN, () => s.at([GIFTS.q, 0.03, GIFTS.s], 0, () => stall(s))); const t = (all.tea = new Shape()); t.at([0, 0, 0], TURN, () => t.at([TEA.q, 0.03, TEA.s], TEA.turn, () => tea(t)));
  return { look: { shapes: all, lens: LENS.map(turned) }, lamps: Object.values(all).flatMap((s) => s.lamps), solids: [], prints: [], ground: { solids: [...SOLID, ...STANDS, ...LEDGE_SOLID, ...ARCADE_SOLID, /* (it is turned by half a turn: only its place changes) */ ...TEA_SOLID.map((b) => ({ ...b, x: TEA.q - b.x, z: TEA.s - b.z })), { x: GIFTS.q, y: 0.45, z: GIFTS.s, hx: STALL.wide / 2, hy: 0.45, hz: STALL.deep / 2, tone: 'wall' as const }].flatMap(pieces).map(turned) } };
};
