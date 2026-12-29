// The Well's first street: 60 m of the ring from the bridge in the south (0) round to the bridge in the west (-96), dressed. Goods, dinner, the
// chicken and the school bag go up and down past it (ropes.ts). Metres and angles as in where.ts.
import { STANDS as LOW_BRIDGE } from '../low-bridge/where';
import { gates as school } from '../bell-school/site';
import { STANDS } from '../tower-lift/where';
import { climber } from '../../look/green/plants';
import { hang } from '../../look/green/washing';
import { hash2 } from '../../core/rng';
import type { Solid } from '../../core/place';
import { BELOW } from './below';
import { lower } from './lower';
import { guards } from './guards';
import { GAP, frame } from './hoist';
import { behind, marks } from './marks';
import { ROOMS } from '../../look/parts/panes';
import { COLD, RED, TEAL, WARM, awning, lantern, neonSign, pipes, rail, stool, wallWith, window } from '../../look/parts/parts';
import type { Set4 } from './own';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { line as washing } from '../../look/green/washing';
import { STAND, house, jib, openOf, type House } from './house';
import { AT, CROOKED, ENDS, RAD, RING, TERRACE, on, round } from './where';
import { SHRINE, nook, piers } from './piers';
import { tap } from './tap';
import { standsOpen, wayOf } from './open-house';
import { ROPE_BURN, roomAt } from './rooms-open';
import { drawRoom, shadeIn, solidIn } from '../../zone/rooms/open/room';

const CLOTH = { blue: [0.1, 0.2, 0.3], red: [0.5, 0.14, 0.09], ochre: [0.5, 0.34, 0.12], green: [0.12, 0.26, 0.17] } as const;
/** the houses of the street, by the angle of their middle */
export const HOUSES: readonly (House & { deg: number })[] = [
  // (the noodle shop: half of what it cooks leaves by basket)
  { deg: -5.8, wide: 6.9, high: 10.3, deep: 7.4, seed: 1, below: 'serves', room: ROOMS.noodleShop, word: '麵', cloth: CLOTH.red, tint: [0.92, 0.8, 0.6] },
  // the rope chandler; then two narrow ones behind the terrace, their upper doors onto it
  { deg: -15.7, wide: 5.8, high: 7.1, deep: 5.2, seed: 2, below: 'rope', cloth: CLOTH.blue },
  { deg: -26, wide: 3.4, high: 13.2, deep: 5.2, seed: 3, below: 'shop', room: ROOMS.tea, word: '茶', upper: TERRACE.y }, { deg: -30.95, wide: 3.2, high: 10.1, deep: 5.2, seed: 4, below: 'door' },
  { deg: -52.75, wide: 3.3, high: 10.2, deep: 4.4, seed: 6, below: 'shop', room: ROOMS.repairs, cloth: CLOTH.green }, { deg: -61.9, wide: 6.76, high: 8, deep: 7.9, seed: 7, below: 'room', way: [-1.063, 2.3, 2.3], word: '酒', tint: [0.72, 0.82, 0.78] },
];
/** the winch house: open to the street, with the great wheel that everybody's ropes run over */
export const WINCH = { deg: -39.6, wide: 5.4, deep: 3.9, high: 4.4 } as const;
/** the yard, where the ring is open as far as its rim: the toll men's */
export const YARD = { deg: -80, from: -68.2, to: -91.5 } as const;

const half = (deg: number): { x: number; y: number; z: number; w: number } => ({ x: 0, y: Math.sin((deg * RAD) / 2), z: 0, w: Math.cos((deg * RAD) / 2) });
/** a solid box at an angle, turned to the middle; `light`: it throws its shade too */
export function block(s: Set4, deg: number, r: number, by: number, y0: number, [wide, high, deep]: V3, light = false, turn = 0): void {
  const [x, , z] = on(deg, r, 0, by), y = y0 + high / 2; s.solids.push({ x, y, z, hx: wide / 2, hy: high / 2, hz: deep / 2, rot: half(deg + turn), tone: 'wall' } as Solid); if (light) s.light.push({ x, y, z, hx: wide / 2, hy: high / 2, hz: deep / 2, yaw: (deg + turn) * RAD });
}
/** a lamp under a black shade, on an arm from a wall or hung from above */
export function shade(s: Set4, colour: typeof WARM, power = 10): void { const { shape } = s; shape.box([-0.2, 0, -0.2], [0.2, 0.05, 0.2], P.black); /* (a glass in a cage: as a cube it was a glowing blob) */ shape.tube([[0, -0.03, 0], [0, -0.17, 0]], 0.036, { scan: 'plain', tint: colour, glow: 0.7 }, 6, true); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) shape.tube([[x * 0.062, 0, z * 0.062], [x * 0.062, -0.17, z * 0.062], [0, -0.215, 0]], 0.006, P.black, 3); shape.tube([[0, 0, 0], [0, -0.035, 0]], 0.05, P.black, 6); shape.lamp({ at: [0, -0.25, 0], colour, power, reach: 8.5, kind: 'lamp' }); }

function houses(s: Set4): void {
  for (const q of HOUSES) {
    const open = roomAt(q.deg, 0), h = open ? { ...q, below: 'room' as const, way: wayOf(open) } : q;
    const [x, z] = round(h.deg, RING.front); s.shape.at([x, 0, z], h.deg + 180, () => { house(s.shape, h); if (open) standsOpen(s, open); if (h.high > 9) jib(s.shape, h.wide / 2 - 1.1, h.high + 0.75, 1.5); });
    if (q.below === 'room') { const { made, foot, turn } = ROPE_BURN; s.shape.at([...foot], turn, () => { drawRoom(s.shape, made, s.phone, s.near); }); s.solids.push(...solidIn(made, foot, turn)); s.light.push(...shadeIn(made, foot, turn)); }
    const back = h.below === 'serves' || h.below === 'rope' ? STAND + 0.55 : 0.02, jamb = (h.wide - openOf(h.wide)) / 2; block(s, h.deg, RING.front + (back + h.deep) / 2, 0, 0, [h.wide, h.high, h.deep - back], true);
    if (back > 1) { block(s, h.deg, RING.front + back / 2, 0, 2.75, [h.wide, h.high - 2.75, back], true); block(s, h.deg, RING.front + 0.18, 0.45, 0, [3.75, 0.97, 0.62]); for (const q of [-1, 1]) block(s, h.deg, RING.front + back / 2, q * (h.wide / 2 - jamb / 2), 0, [jamb, 2.75, back]); }
  }
}
/** the wheel, its drum, the brake lever, and the board that tells where Mrs Yiu's lift is: a hand on a dial, eight landings */
function winch(s: Set4): void {
  const { shape } = s, { deg, wide, deep, high } = WINCH, w = wide / 2, [x, z] = round(deg, RING.front), post: Paint = { ...P.wood, tint: [0.6, 0.5, 0.4] }, tin: Paint = { ...P.roof, tint: [0.55, 0.45, 0.4] };
  shape.at([x, 0, z], deg + 180, () => {
    for (const q of [-w, 0.9, w]) for (const d of [0, -deep]) shape.box([q - 0.1, 0, d - 0.1], [q + 0.1, high, d + 0.1], post, { bevel: 0.015 }); for (const d of [0, -deep]) shape.box([-w - 0.2, high - 0.3, d - 0.09], [w + 0.2, high - 0.06, d + 0.09], post);
    shape.at([0, 0, -deep], 0, () => { wallWith(shape, [-w, 0, w, high], [[-2.2, 1.1, -0.6, 2.4]], P.brick, 0.15); window(shape, { at: [-2.2, 1.1], wide: 1.6, tall: 1.3, lit: 0.8, room: ROOMS.workshop }); }); for (const q of [-w, w]) shape.box([q - 0.04, 0, -deep], [q + 0.04, high, -0.9], P.brick);
    shape.quad([-w - 0.4, high - 0.1, 1.1], [w + 0.4, high - 0.1, 1.1], [w + 0.4, high + 0.5, -deep - 0.3], [-w - 0.4, high + 0.5, -deep - 0.3], tin); shape.quad([w + 0.4, high - 0.13, 1.1], [-w - 0.4, high - 0.13, 1.1], [-w - 0.4, high + 0.47, -deep - 0.3], [w + 0.4, high + 0.47, -deep - 0.3], tin);
    shape.quad([-w, 0.02, 0.1], [w, 0.02, 0.1], [w, 0.02, -deep], [-w, 0.02, -deep], P.planks);
    // the wheel stands still here; the one that turns is in ropes.ts, on the same axle
    for (const d of [-1.25, -2.35]) { shape.box([-2.5, 0, d - 0.09], [-2.3, 1.75, d + 0.09], P.iron); shape.box([0.3, 0, d - 0.09], [0.5, 1.75, d + 0.09], P.iron); shape.box([-2.6, 1.55, d - 0.08], [0.6, 1.72, d + 0.08], P.iron); }
    shape.at([1.55, 0, -1.2], 0, () => { shape.box([-0.3, 0, -0.25], [0.3, 0.22, 0.25], P.iron); shape.tube([[0, 0.2, 0], [0.16, 1.25, 0.05]], 0.03, P.iron, 6); shape.tube([[0.16, 1.2, 0.05], [0.19, 1.42, 0.06]], 0.045, P.brass, 8, true); });
    dial(s, 1.75, 3.05, 0.14);
    for (const q of [-1.4, 1.8]) shape.at([q, high - 0.5, -1.4], 0, () => shade(s, WARM, 14));
  });
  block(s, deg, RING.front + deep / 2 + 0.2, 0.95, 0, [3.3, 2.7, deep - 0.6], false); block(s, deg, RING.front + deep, 0, 0, [wide, high, 0.2], true); block(s, deg, RING.front + deep / 2, 0, high, [wide + 0.6, 0.4, deep + 1.2], true); for (const q of [-w, w]) block(s, deg, RING.front + deep / 2 + 0.3, q, 0, [0.15, high, deep - 0.7]);
}
/** where the lift is, for everybody who has an ear on it: a half circle of eight marks under a bell. The hand is in ropes.ts */
export const DIAL = { size: 0.62 } as const;
export function dial(s: Set4, x: number, y: number, z: number): void {
  const { shape } = s, q = DIAL.size; shape.box([x - q - 0.12, y - 0.16, z - 0.05], [x + q + 0.12, y + q + 0.14, z], { ...P.wood, tint: [0.4, 0.16, 0.1] }, { bevel: 0.02 }); shape.box([x - q - 0.04, y - 0.08, z], [x + q + 0.04, y + q + 0.06, z + 0.01], { scan: 'plain', tint: [0.62, 0.56, 0.42], wet: 0.1 });
  for (let k = 0; k < 8; k++) { const a = Math.PI * (k / 7), c = Math.cos(a), n = Math.sin(a); shape.tube([[x + c * q * 0.78, y + n * q * 0.78, z + 0.014], [x + c * q * 0.94, y + n * q * 0.94, z + 0.014]], k % 7 ? 0.011 : 0.018, P.black, 4); }
  shape.tube([[x, y, z], [x, y, z + 0.05]], 0.035, P.brass, 10, true); shape.at([x + q + 0.02, y + q + 0.26, z + 0.05], 0, () => bell(s, 0.1));
}
/** a small brass bell under its bracket */
export function bell(s: Set4, q: number): void { const { shape } = s; shape.tube([[0, q * 1.2, 0], [0, q * 0.7, 0]], q * 0.2, P.iron, 6); for (const [y0, y1, a, b] of [[0.7, 0.35, 0.35, 0.72], [0.35, -0.4, 0.72, 0.86], [-0.4, -0.75, 0.86, 1.15]] as const) for (let k = 0; k < 12; k++) { const u = (k / 12) * Math.PI * 2, v = ((k + 1) / 12) * Math.PI * 2, p = (g: number, r: number, y: number): V3 => [Math.cos(g) * r * q, y * q, Math.sin(g) * r * q]; shape.quad(p(v, b, y1), p(u, b, y1), p(u, a, y0), p(v, a, y0), P.brass); } }

/** over the way from the bridge: a room on two walls, so that one comes in under somebody's floor */
function gate(s: Set4): void {
  const { shape } = s, [x, z] = round(5.4, 40.4); shape.at([x, 0, z], 5.4 + 180, () => {
    shape.box([-2.7, 3.5, -3], [3.5, 3.75, 1.2], P.planks); for (const [d, turn] of [[1.1, 0], [-2.9, 180]] as const) shape.at([0.4, 3.75, d], turn, () => { wallWith(shape, [-3, 0, 3, 2.7], [[-2.4, 0.75, -0.6, 2.1], [0.6, 0.75, 2.4, 2.1]], { ...P.brick, tint: [0.62, 0.5, 0.42] }, 0.14); for (const q of [-2.4, 0.6]) window(shape, { at: [q, 0.75], wide: 1.8, tall: 1.35, lit: q > 0 ? 0.9 : 0.5, room: q > 0 ? ROOMS.mahjong : ROOMS.living }); });
    for (const q of [-2.6, 3.4]) shape.box([q - 0.05, 3.75, -2.9], [q + 0.05, 6.45, 1.1], P.brick); shape.box([-3, 6.45, -3.3], [3.8, 6.54, 1.6], { ...P.roof, tint: [0.5, 0.42, 0.38] });
    for (const q of [-2.55, 3.35]) for (const d of [-2.8, 1]) shape.box([q - 0.11, 0, d - 0.11], [q + 0.11, 3.5, d + 0.11], P.iron); for (const d of [-2.2, 0.4]) shape.at([0.4, 3.32, d], 0, () => shade(s, d > 0 ? WARM : COLD, 13));
    shape.at([2.9, 1.9, 1.25], 0, () => { shape.at([0, 1.55, 0], 0, () => lantern(shape, { size: 0.3, colour: [1, 0.3, 0.1] })); }); shape.at([-2.1, 3.45, 1.25], 0, () => lantern(shape, { size: 0.3, colour: [1, 0.3, 0.1] }));
  });
  // at the wall's two ends, where the deck comes in: lamps on brackets, baskets on pegs
  for (const [q, side] of [[0.5, 1], [9.2, -1]] as const) for (const d of [47.6, 49.3]) shape.at([q + side * 0.1, 2.15, d], 0, () => { shape.tube([[-side * 0.15, 0.25, 0], [side * 0.45, 0.25, 0], [side * 0.45, 0.04, 0]], 0.018, P.iron, 5); shape.at([side * 0.45, 0, 0], 0, () => shade(s, WARM, 12)); });
  for (const q of [-3.35, 2.55]) for (const d of [-0.9, 2.8]) block(s, 5.4, 40.4 + d, q, 0, [0.24, 3.5, 0.24]); block(s, 5.4, 41.3, -0.4, 3.5, [6.3, 3, 4.2], true);
}
/** the terrace over the street: boards, a rail, and what stands on it is somebody's kitchen. Under it hang the street's best lamps */
function terrace(s: Set4): void {
  const { shape } = s, { deg, half: w, in: a, out: b, y } = TERRACE, m = (a + b) / 2, d = (b - a) / 2, [x, z] = round(deg, m); shape.at([x, y, z], deg + 180, () => {
    shape.quad([-w, 0.05, d], [w, 0.05, d], [w, 0.05, -d - 0.8], [-w, 0.05, -d - 0.8], P.planks); shape.box([-w, -0.1, -d - 0.8], [w, 0.04, -d], P.planks);
    rail(shape, [[-w + 0.05, 0.05, -d + 0.3], [-w + 0.05, 0.05, GAP.from]]); rail(shape, [[-w + 0.05, 0.05, GAP.to], [-w + 0.05, 0.05, d - 0.05], [-1.1, 0.05, d - 0.05]]); rail(shape, [[1.1, 0.05, d - 0.05], [w - 0.05, 0.05, d - 0.05], [w - 0.05, 0.05, -d + 0.3]]);
    for (const q of [-w + 0.4, w - 0.4]) shape.box([q - 0.06, 0.05, d - 0.5], [q + 0.06, 3, d - 0.38], P.wood); shape.tube([[-w + 0.4, 2.95, d - 0.44], [0, 2.6, d - 0.44], [w - 0.4, 2.95, d - 0.44]], 0.012, P.black, 4);
    for (let k = 1; k < 7; k++) shape.at([-w + 0.4 + (k * (2 * w - 0.8)) / 7, 2.42 - Math.sin((k / 7) * Math.PI) * 0.3, d - 0.44], 0, () => lantern(shape, { size: 0.17, colour: k % 3 ? [1, 0.45, 0.16] : [0.2, 0.9, 0.7] }));
    for (const [q, e] of [[-3.6, -1.2], [2.4, -2.1]] as const) shape.at([q, 0.05, e], 0, () => { shape.box([-0.55, 0.62, -0.4], [0.55, 0.68, 0.4], P.wood); for (const k of [-0.45, 0.45]) shape.box([k - 0.03, 0, -0.3], [k + 0.03, 0.62, 0.3], P.wood); for (const k of [-0.75, 0.75]) shape.at([k, 0, 0], 20 * k, () => stool(shape)); });
    for (const q of [-4.6, -1.2, 2, 4.8]) shape.at([q, -0.55, -0.6 + (q > 0 ? 0.8 : 0)], 0, () => { shape.tube([[0, 0.05, 0], [0, 0.4, 0]], 0.008, P.black, 4); shade(s, q === 2 ? TEAL : WARM, 15); });
  });
  block(s, deg, b + 0.4, 0, y - 0.1, [2 * w, 0.15, 0.8]);
}
/** A foot's side towards the street: old painted boards, a small lamp over them, what grows on the shelf hangs down, and two towels to dry. `row`: like a
 *  counter, with seven small pots side by side on it and nothing hanging before the lamp */
function dressed(s: Set4, i: number, paint: Paint, row: boolean): void {
  const { shape } = s, r = (k: number): number => hash2(i + 610, k), own = (paint as { tint: V3 }).tint;
  for (let k = 0; k < 10; k++) { const u = -1.43 + k * 0.287, b = 0.72 + r(k) * 0.55, bare = r(k + 20) < 0.16; shape.box([u, 0.13, 1.45], [u + 0.272, 0.8 + r(k + 40) * 0.015, 1.466 + r(k + 60) * 0.012], bare ? { ...P.planks, tint: [0.85, 0.68, 0.5] } : { ...paint, tint: [own[0] * b, own[1] * b, own[2] * b] } as Paint, { bevel: 0.006 }); }
  shape.tube([[0.35, 1.2, 1.44], [0.35, 1.27, 1.58], [0.35, 1.2, 1.66]], 0.014, P.black, 5); shape.at([0.35, 1.16, 1.66], 0, () => { shape.tube([[0, 0.02, 0], [0, -0.05, 0]], 0.1, P.black, 12, true); shape.box([-0.04, -0.09, -0.04], [0.04, -0.05, 0.04], { scan: 'plain', tint: WARM, glow: 0.5 }, { bevel: 0.015 }); shape.lamp({ at: [-0.12, -0.2, 0.1], colour: WARM, power: 2.6, reach: 2.6, kind: 'lamp' }); });
  if (row) for (let k = 0; k < 7; k++) s.place([-1.2 + k * 0.4 + (r(k + 100) - 0.5) * 0.08, 1.245, 1.27 + (r(k + 110) - 0.5) * 0.08], r(k + 120) * 360, () => s.pot(0.25 + r(k + 130) * 0.11, i * 7 + k + 200));
  else for (const [k, u] of [-0.62, 0.02, 0.6].entries()) s.place([u, 1.245, 1.2], r(k + 80) * 360, () => s.pot(0.3 + r(k + 83) * 0.1, i * 5 + k + 60));
  if (!row) for (const [k, u] of [-0.95, 0.98].entries()) s.leaves.at([u, 1.245, 1.47], 0, () => climber(s.leaves, { seed: i * 3 + k + 2, near: 1, wide: 0.8, drop: 0.55 + r(k + 90) * 0.25, out: 0.14, crown: 0.15, loose: 0.7 }));
  shape.tube([[-0.75, 1.02, 1.5], [0.12, 1.02, 1.5]], 0.011, P.iron, 5); s.wash.at([0, 0, 0], 0, () => { hang(s.wash, 'towel', [-0.68, 1.02, 1.505], { seed: i + 4, near: 1, size: 0.78 }); hang(s.wash, 'towel', [-0.12, 1.02, 1.51], { seed: i + 13, near: 1, size: 0.55 }); });
}
/** The feet of the great struts stand in the way, so people use them: boarded round, painted, billed, with a shelf on top for whatever waits for its rope */
export const FEET = [2, 14, -9, -43, -60, -76] as const;
/** the two by the noodle shop: used as counters */ const ROWS: readonly number[] = [2, -9];
function feet(s: Set4): void {
  const { shape } = s; for (const [i, deg] of FEET.entries()) {
    const [x, z] = round(deg, 34.3), r = (k: number): number => hash2(i + 340, k), paint: Paint = [{ ...P.teal, tint: [0.42, 0.6, 0.58] as V3 }, { ...P.red, tint: [1.5, 0.5, 0.36] as V3 }, { ...P.plaster, tint: [0.9, 0.7, 0.42] as V3 }][[0, 1, 0, 2, 1, 0][i]!]!, row = ROWS.includes(deg);
    s.place([x, 0, z], deg, () => {
      for (const turn of [0, 90, 180, 270]) shape.at([0, 0, 0], turn, () => { shape.box([-1.45, 0, 1.41], [1.45, 0.82, 1.45], paint); shape.box([-1.47, 0.82, 1.4], [1.47, 0.9, 1.48], P.wood); shape.box([-1.45, 0, 1.45], [1.45, 0.12, 1.48], P.black); if (r(turn) < 0.75) shape.bill(Math.floor(r(turn + 1) * 12), [-1.1 + r(turn + 2), 0.2, 1.462], 0.5); if (r(turn + 3) < 0.5) shape.bill(Math.floor(r(turn + 4) * 12), [0.2 + r(turn + 5) * 0.5, 0.24, 1.463], 0.46); });
      for (const turn of [0, 90]) s.place([0, 0, 0], turn, () => dressed(s, i + turn / 9, paint, row));
      shape.box([-1.5, 1.2, -1.5], [1.5, 1.245, 1.5], P.planks, { bevel: 0.01 }); for (const [u, v] of [[-1.15, 1.05], [1.1, 1.1]] as const) s.place([u, 1.245, v], r(u * 9) * 90, () => { if (row) return; if (r(v) < 0.5) s.pot(0.6, i + 11); else { shape.box([-0.24, 0, -0.18], [0.24, 0.26, 0.18], P.planks, { bevel: 0.012 }); shape.box([-0.18, 0.26, -0.15], [0.2, 0.46, 0.15], { ...P.planks, tint: [0.75, 0.55, 0.35] }, { bevel: 0.012 }); } });
    });
  }
  const [x, z] = round(-48, 36.5); shape.at([x, 0, z], -49, () => { for (const turn of [0, 90, 180, 270]) shape.at([0, 0, 0], turn, () => shape.box([-1.14, 0, 1.105], [1.14, 0.88, 1.14], { ...P.red, tint: [1.5, 0.5, 0.36] })); });
}
/** the toll: a pole across the way that somebody has to lift, and the board that says who. It stands open while nobody holds the yard */
function toll(s: Set4): void {
  const { shape } = s, deg = -67.6, [x, z] = round(deg, 38.2); shape.at([x, 0, z], deg + 180, () => {
    shape.box([-0.14, 0, -0.14], [0.14, 1.15, 0.14], P.iron, { bevel: 0.015 }); shape.box([-0.32, 0, -0.32], [0.32, 0.1, 0.32], P.cast, { bevel: 0.015 });
    const from: V3 = [0.02, 1, 0.16], at = (k: number): V3 => [0.02, 1 + k * 3.75, 0.16 + k * 0.85]; for (let k = 0; k < 9; k++) shape.tube([at(k / 9), at((k + 1) / 9)], 0.045, k % 2 ? { ...P.plaster, tint: [1.5, 1.45, 1.3] } : { ...P.red, tint: [2, 0.32, 0.22] }, 10, k === 8); shape.tube([from, [0.02, 0.62, -0.13]], 0.05, P.iron, 8); shape.box([-0.17, 0.3, -0.42], [0.2, 0.66, -0.12], P.iron, { bevel: 0.03 });
  }); block(s, deg, 38.2, 0, 0, [0.5, 1.2, 0.5]);
}
/** what hangs over the yard from the outer deck to the struts: lines with washing and lamps. And along the rim tin, shelves, old bills */
function over(s: Set4): void {
  const { shape } = s; for (const [i, [a, ra, b, rb, y]] of ([[-69, 46, -75.5, 34.6, 5.3], [-79, 46, -77, 34.4, 5.1], [-90, 46, -79, 34.6, 4.7], [-66.6, 38.8, -76, 35.4, 3.9]] as const).entries()) {
    const [ax, az] = round(a, ra), [bx, bz] = round(b, rb), line = (t: number): V3 => [ax + (bx - ax) * t, y - Math.sin(t * Math.PI) * 0.55, az + (bz - az) * t]; if (i === 0) { washing(s.wash, shape, [ax, y, az], [bx, y, bz], { seed: 71, near: 1, smooth: 0.55, only: 'whites' }); continue; } shape.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(line), 0.01, P.black, 4); if (i === 2) continue;
    for (let k = 1; k < 12; k++) { const p = line(k / 12); if (k % 3 === 1) shape.at([p[0], p[1] - 0.42, p[2]], 0, () => lantern(shape, { size: 0.2, colour: k === 7 ? [0.3, 0.9, 0.7] : [1, 0.42, 0.14] })); }
  }
  for (let k = 0; k < 11; k++) { const deg = -67.4 - k * 2.25, r = hash2(k, 81), [x, z] = round(deg, RING.rim - 0.06); shape.at([x, 0, z], deg + 180, () => { const high = 1.7 + r * 1.5; shape.box([-0.92, 0, 0], [0.88, high, 0.05 + r * 0.04], r < 0.4 ? { ...P.roof, tint: [0.46, 0.36, 0.3] } : r < 0.7 ? P.planks : { ...P.roof, tint: [0.28, 0.42, 0.4] }); if (r < 0.65) shape.bill(k % 12, [-0.5, 0.95 + r * 0.3, 0.1], 0.7); if (r > 0.6) { shape.box([-0.8, 1.35, 0.05], [0.8, 1.39, 0.36], P.wood); for (const q of [-0.55, -0.1, 0.4]) shape.tube([[q, 1.39, 0.2], [q, 1.62 + r * 0.1, 0.2]], 0.1, { ...P.tiles, tint: [0.7, 0.42, 0.28] }, 10, true); } }); }
}
/** the yard's own: a low wall of crates is art (look.ts); here the marks on its floor, its lamps and the line that says who pays */
function yard(s: Set4): void {
  const { shape } = s; for (const [d, r, c] of [[-70.5, 45.6, WARM], [-76.6, 45.4, COLD], [-82, 45.6, WARM], [-87.4, 45.4, COLD], [-99, 45.4, WARM], [-103.5, 38.4, COLD], [-68.6, 38.6, WARM], [-48.2, 42.6, WARM]] as const) { const [x, z] = round(d, r); shape.at([x, 0, z], d + 180, () => { shape.box([-0.05, 0, -0.05], [0.05, 3.3, 0.05], P.iron); shape.box([-0.04, 3.25, 0], [0.04, 3.32, 0.6], P.iron); shape.at([0, 3.2, 0.55], 0, () => shade(s, c, d === -68.6 ? 7 : 20)); }); block(s, d, r, 0, 0, [0.14, 3.3, 0.14]); }
  // (a fire in an oil drum, by which they sit)
  { const [u, v] = round(-73.1, 41.6); shape.at([u, 0, v], 0, () => { shape.tube([[0, 0, 0], [0, 0.72, 0]], 0.29, { ...P.iron, tint: [0.62, 0.36, 0.24] }, 16); shape.tube([[0, 0.5, 0], [0, 0.62, 0]], 0.26, { scan: 'plain', tint: [1, 0.36, 0.06], glow: 0.7 }, 12, true); for (let k = 0; k < 5; k++) shape.tube([[Math.cos(k * 1.3) * 0.2, 0.5, Math.sin(k * 1.3) * 0.2], [Math.cos(k * 1.3 + 2.6) * 0.16, 0.86, Math.sin(k * 1.3 + 2.6) * 0.16]], 0.03, P.wood, 5); shape.lamp({ at: [0, 1.05, 0], colour: [1, 0.46, 0.14], power: 26, reach: 9, kind: 'lamp' }); }); block(s, -73.1, 41.6, 0, 0, [0.6, 0.8, 0.6]); }
  // a hut against the rim under the outer platform: tin, one window, the chair before it
  const [x, z] = round(-86.6, 45.2); shape.at([x, 0, z], -86.6 + 180, () => { wallWith(shape, [-1.5, 0, 1.5, 2.5], [[-1.1, 0.9, 0.1, 1.9]], P.roof, 0.1); window(shape, { at: [-1.1, 0.9], wide: 1.2, tall: 1, lit: 0.9, room: ROOMS.living }); for (const q of [-1.5, 1.5]) shape.box([q - 0.04, 0, -1.3], [q + 0.04, 2.5, 0], P.roof); shape.box([-1.7, 2.5, -1.4], [1.7, 2.57, 0.7], { ...P.roof, tint: [0.4, 0.32, 0.28] }); }); block(s, -86.6, 45.85, 0, 0, [3, 2.5, 1.3], true);
}
/** Where the first street ends: boards and tin between posts, from the edge to the rim, bills on them. The bridge's far end is shut the same way */
function ends(s: Set4): void {
  const { shape } = s, wall = (at: V3, turn: number, wide: number, high: number, seed: number): void => shape.at(at, turn, () => {
    for (const side of [0, 180]) shape.at([0, 0, 0], side, () => { const n = Math.round(wide / 1.1); for (let k = 0; k < n; k++) { const a = -wide / 2 + (k * wide) / n, r = hash2(seed + k, side + 3), tin = r < 0.5; shape.box([a, 0, 0.03], [a + wide / n - 0.02, high - hash2(k, seed) * 0.5, 0.07 + r * 0.03], tin ? { ...P.roof, tint: r < 0.25 ? [0.5, 0.42, 0.36] : [0.3, 0.42, 0.42] } : P.planks); } for (const h of [0.7, high - 0.8]) shape.box([-wide / 2, h, 0.1], [wide / 2, h + 0.12, 0.16], P.wood); for (let k = 0; k < 4; k++) shape.bill((seed + k * 5) % 12, [-wide / 2 + 1 + k * (wide - 2.5) / 3, 1.05 + hash2(k, 7) * 0.5, 0.165], 0.62); });
    for (let q = -wide / 2; q <= wide / 2 + 0.1; q += wide / 4) shape.box([q - 0.09, 0, -0.09], [q + 0.09, high + 0.3, 0.09], P.wood);
  });
  for (const [i, deg] of ENDS.entries()) { const [x, z] = round(deg, 39.9); wall([x, 0, z], deg + 90, 13.6, 4.4, 20 + i * 9); block(s, deg, 39.9, 0, 0, [13.6, 5.6, 0.3], true, 90); }
  const [x, z] = CROOKED[4]!, [a, b] = CROOKED[3]!, turn = Math.atan2(x - a, z - b) / RAD; wall([x - 1.6 * Math.sin(turn * RAD), 0, z - 1.6 * Math.cos(turn * RAD)], turn, 2.6, 3.2, 41); s.solids.push({ x: x - 1.6 * Math.sin(turn * RAD), y: 2.3, z: z - 1.6 * Math.cos(turn * RAD), hx: 1.6, hy: 2.6, hz: 0.15, rot: half(turn), tone: 'wall' } as Solid);
}
/** The lowest flight of the tower's two stairs, from the ring at 178 m up: the city's own is hidden with all the rest up here, and well.json has it not. (Its body is the city's.) First and last tread, city metres */
const LOWEST = [27.742, 178.171, 22.243, 24.914, 181.429, 25.688] as const, TREADS = 20;
function lowest({ shape }: Set4): void {
  for (const e of [1, -1]) {
    const [x0, y0, z0, x1, y1, z1] = LOWEST, a: V3 = [e * (x0 - AT.x), y0 - AT.y, e * (z0 - AT.z)], b: V3 = [e * (x1 - AT.x), y1 - AT.y, e * (z1 - AT.z)], turn = Math.atan2(a[2] - b[2], b[0] - a[0]) / RAD, run = Math.hypot(b[0] - a[0], b[2] - a[2]), up = b[1] - a[1], step = up / (TREADS - 1);
    shape.at(a, turn, () => {
      for (let k = 0; k < TREADS; k++) { const x = run * k / (TREADS - 1), y = step * k; shape.box([x - 0.13, y - 0.3, -1.25], [x + 0.13, y, 1.25], P.paving, { bevel: 0.012 }); }
      for (const z of [-1.2, 1.2]) { for (const h of [0.95, 0.5]) shape.tube([[0, h, z], [run, up + h, z]], h > 0.9 ? 0.03 : 0.016, P.iron, 6); for (let k = 0; k <= 4; k++) shape.tube([[run * k / 4, up * k / 4 - 0.1, z], [run * k / 4, up * k / 4 + 0.95, z]], 0.02, P.iron, 5); }
    });
  }
}
/** (the list: below.ts) */
function below(s: Set4): void {
  lower(s);
  for (const { y, deg, half, r } of BELOW) {
    const [x, z] = round(deg, r); s.shape.at([x, y, z], deg, () => { for (const h of [0.12, 0.6, 1.08]) s.shape.tube([[-half, h, 0], [half, h, 0]], h > 1 ? 0.035 : 0.02, P.iron, 6); for (let k = 0; k <= 4; k++) { const at = -half + half * k / 2; s.shape.tube([[at, 0, 0], [at, 1.08, 0]], k % 4 ? 0.014 : 0.035, P.iron, 5); } });
    block(s, deg, r, 0, y, [half * 2, 1.1, 0.1]);
  }
}
/** the inner edge: a rail all the way round, open where a stair or the bridge begins, and hung with whatever has to dry */
function edge(s: Set4): void {
  const { shape } = s, n = 128, open = [[-102, 2.4], [82, 2.4], [-88.4, 3.3], [91.6, 3.3], ...school.map(g => [g.angle, g.half] as const), /* the gangway of the lift from the round hall (../tower-lift) */ ...(STANDS ? [[-56, 2] as const] : [])] as const, r = RING.edge + 0.1; guards(s, open);
  for (let k = 0; k < n; k++) {
    const a = (k * 360) / n, b = ((k + 1) * 360) / n, mid = (a + b) / 2; const [ax, az] = round(a, r), [bx, bz] = round(b, r); if (open.some(([d, w]) => Math.abs(((mid - d + 540) % 360) - 180) < w)) continue;
    for (const [h, q] of [[1.08, 0.028], [0.6, 0.015], [0.18, 0.015]] as const) shape.tube([[ax, h, az], [bx, h, bz]], q, P.iron, 6); shape.tube([[ax, 0, az], [ax, 1.08, az]], 0.024, P.iron, 6); block(s, mid, r, 0, 0, [1.66, 1.1, 0.1]);
    if (mid > 260 && k % 3 === 0 && hash2(k, 9) < 0.7) s.wash.at([ax, 1.11, az], mid, () => { const c = hash2(k, 10); hang(s.dyed(c < 0.35 ? [0.55, 0.075, 0.068] : c < 0.65 ? [0.075, 0.24, 0.27] : [0.8, 0.72, 0.58]), 'towel', [-0.35, 0, 0.03], { seed: k + 3, near: 1, size: 1.05 }); });
  }
  lowest(s); below(s);
  // the stair down in the west is barred until the low bridge at its foot is open
  if (LOW_BRIDGE) return; const [x, z] = round(-86.2, 31.6); shape.at([x, 0, z], -86.2 + 90, () => { for (let k = 0; k <= 9; k++) shape.tube([[-1.3 + k * 0.29, -0.6, 0], [-1.3 + k * 0.29, 2.3, 0]], k % 9 ? 0.014 : 0.04, P.iron, 5); for (const h of [0.1, 1.2, 2.25]) shape.box([-1.33, h, -0.03], [1.34, h + 0.06, 0.03], P.iron); }); block(s, -86.2, 31.6, 0, -0.6, [2.8, 3, 0.12], false, 90);
}
/** worn stone in the middle of the way, a gutter along the houses, boards where the loads come down */
function floor(s: Set4): void {
  for (let k = 0; k < 24; k++) { const a = 14 - k * 5.2, b = a - 5.2, q = (deg: number, r: number): V3 => { const [x, z] = round(deg, r); return [x, 0.008, z]; }; s.wet.quad(q(b, RING.front), q(a, RING.front), q(a, RING.edge), q(b, RING.edge), { ...P.wetPaving, tint: [0.7, 0.68, 0.64] }, { normal: [0, 1, 0] }); if (k > 1) s.wet.quad(q(b, RING.rim), q(a, RING.rim), q(a, RING.front), q(b, RING.front), { ...P.paving, wet: 0.35 }, { normal: [0, 1, 0] }); }
  for (let k = 0; k < 40; k++) { const deg = 10 - k * 2.9, [x, z] = round(deg, RING.front - 0.28); s.shape.at([x, 0, z], deg, () => s.shape.box([-0.95, 0.004, -0.13], [0.95, 0.022, 0.13], P.black)); }
}
/** pipes and wires from house to house, pots where nobody walks */
function between(s: Set4): void {
  const { shape } = s; for (let k = 0; k < HOUSES.length; k++) { const a = HOUSES[k]!, b = HOUSES[k + 1]; if (!b || Math.abs(a.deg - b.deg) > 14) continue; for (const [h, sag] of [[4.4, 0.35], [4.75, 0.5], [5.9, 0.4]] as const) shape.tube([on(a.deg, RING.front - 0.15, h), on((a.deg + b.deg) / 2, RING.front - 0.4, h - sag), on(b.deg, RING.front - 0.15, h)], 0.014, P.black, 4); }
  for (const [deg, r] of [[-10.9, 37.9], [-35, 38.1], [-54.9, 38], [2.3, 38]] as const) for (let k = 0; k < 2; k++) { const p = on(deg, r, 0, k * 0.55 - 0.2); s.place(p, k * 70, () => s.pot(0.65 + hash2(k, deg) * 0.3, Math.round(deg) + k + 80)); }
  for (const [deg, high] of [[-66.4, 6]] as const) { const [x, z] = round(deg, RING.front + 0.4); shape.at([x, 0, z], deg + 180, () => pipes(shape, { from: 0, to: high, count: 3, radius: 0.06 })); }
  const [x, z] = round(-21.2, RING.front + 0.2); shape.at([x, 3.1, z], -21.2 + 180, () => awning(shape, { wide: 1.2, out: 0.9, drop: 0.25, tin: true }));
}
export function street(s: Set4): void { floor(s); houses(s); winch(s); gate(s); terrace(s); frame(s); nook(s); block(s, SHRINE, RING.front - 0.2, 0, 0, [1.1, 0.95, 0.4]); piers(s); marks(s); behind(s); tap(s); feet(s); toll(s); yard(s); over(s); ends(s); edge(s); between(s); }
