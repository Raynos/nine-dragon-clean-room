// The Well's throat: the hall under the Night Market where the deck ends, and the stair that comes down into it from the market's floor. It is 15 m
// high, and all of it is hoisting: ropes from the beams, dinner in baskets, steam. Whoever comes down smells the street before he sees it.
// In metres from the middle of the tower: the hall is x -1 to 8.4, z 78.8 to 90; the stairwell x 9.6 to 19, z 81.7 to 88.3, its foot in the west.
import { STANDS } from '../under-market/where';
import { hash2 } from '../../core/rng';
import type { Solid } from '../../core/place';
import { ROOMS } from '../../look/parts/panes';
import { COLD, RED, TEAL, WARM, awning, lantern, neonSign, pipes } from '../../look/parts/parts';
import type { Set4 } from './own';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { house } from './house';
import { shade } from './street';

const TILE: Paint = { ...P.counter, tint: [0.52, 0.66, 0.62] };
/** a wall's clothes: tiles to the hip, plaster over them, a red line between, bills. In the plane z = 0, from x0 to x1 */
function clothe(s: Set4, x0: number, x1: number, y0: number, y1: number, plaster: Paint, seed: number): void {
  const { shape } = s; shape.box([x0, y0, 0], [x1, Math.min(y1, y0 + 1.25), 0.035], TILE); shape.box([x0, y0 + 1.25, 0], [x1, y0 + 1.32, 0.05], P.red); if (y1 > y0 + 1.4) shape.box([x0, y0 + 1.32, 0], [x1, y1, 0.025], plaster);
  for (let k = 0, x = x0 + 0.3; x < x1 - 0.8; k++, x += 1 + hash2(seed, k) * 1.4) if (hash2(seed + 3, k) < 0.7) shape.bill(Math.floor(hash2(seed + 5, k) * 12), [x, y0 + 1.45 + hash2(seed + 7, k) * 0.4, 0.04], 0.6);
}
const wall = (s: Set4, x: number, y: number, z: number, hx: number, hy: number, hz: number, light = true): void => { s.solids.push({ x, y, z, hx, hy, hz, tone: 'wall' } as Solid); if (light) s.light.push({ x, y, z, hx, hy, hz }); };

/** a pillar of the market's floor: tiled to the hip, plaster over it */
function pillar(s: Set4, x0: number, x1: number, z0: number, z1: number, high: number): void { const { shape } = s; for (const [y0, y1, t, paint] of [[0, 1.25, 0.035, TILE], [1.25, 1.32, 0.05, P.red], [1.32, high, 0.025, { ...P.plaster, tint: [0.82, 0.7, 0.52] }]] as const) shape.box([x0 - t, y0, z0 - t], [x1 + t, y1, z1 + t], paint as Paint); }

export function hall(s: Set4): void {
  const { shape } = s; s.wet.quad([-1, 0.008, 90], [8.4, 0.008, 90], [8.4, 0.008, 78.8], [-1, 0.008, 78.8], { ...P.wetPaving, tint: [0.72, 0.7, 0.66] }, { normal: [0, 1, 0] }); s.wet.quad([8.4, 0.008, 86.7], [11.6, 0.008, 86.7], [11.6, 0.008, 83.3], [8.4, 0.008, 83.3], P.wetPaving, { normal: [0, 1, 0] });
  // its back: two houses five storeys high, a third in the west; their fronts look at whoever comes off the stair
  for (const [x, wide, high, seed, below, room, word] of [[1.3, 4.6, 14.6, 101, 'serves', ROOMS.noodleShop, '麵'], [6, 4.6, 12.2, 102, 'serves', ROOMS.roast, '臘']] as const) { shape.at([x, 0, 89.6], 180, () => house(shape, { wide, high, deep: 2.32, under: true, seed, below, room, word: word === '臘' ? undefined : word, cloth: seed % 2 ? [0.5, 0.14, 0.09] : [0.12, 0.26, 0.17] })); wall(s, x, high / 2, 91.9, wide / 2, high / 2, 0.05); wall(s, x, 0.48, 89.82, wide / 2 - 0.3, 0.48, 0.26, false); }
  shape.at([-1.1, 0, 84.4], 90, () => house(shape, { wide: 9.6, high: 13.4, deep: 0.7, under: true, seed: 104, below: 'shut' })); wall(s, -1.5, 6.7, 84.4, 0.38, 6.7, 4.8);
  shape.at([6, 3.75, 89.5], 180, () => neonSign(shape, '臘', { size: 0.8, colour: RED, power: 9 }));
  // the west of the hall is closed by the backs of houses: behind them the city is still bare
  shape.at([-6, 0, 79], 180, () => house(shape, { wide: 9.4, high: 14, deep: 0.7, under: true, seed: 106, below: 'shut' })); wall(s, -6, 7, 79.4, 4.7, 7, 0.38);
  for (const [x0, x1, z0, z1] of [[-1.7, -0.3, 79.3, 80.7], [-1.9, -0.1, 89.1, 90.9], [18.3, 19.7, 79.3, 80.7]] as const) pillar(s, x0, x1, z0, z1, 14.6);
  for (const [z, side] of [[83.3, 1], [86.7, -1], [78.8, -1]] as const) { const face = (t: number): [number, number] => [Math.min(z, z + side * t), Math.max(z, z + side * t)], put = (y0: number, y1: number, t: number, paint: Paint): void => { const [a, b] = face(t); shape.box([8.38, y0, a], [9.62, y1, b], paint); }; put(0, 1.25, 0.035, TILE); put(1.25, 1.32, 0.05, P.red); put(1.32, z < 80 ? 14.6 : 4.6, 0.025, { ...P.plaster, tint: [0.9, 0.74, 0.5] }); }
  shape.box([8.38, 4.56, 83.3], [9.62, 4.6, 86.7], P.planks);
  // the wall to the stair, on both its sides, and the way through it
  for (const [x, turn] of [[8.4, -90], [9.6, 90]] as const) shape.at([x, 0, 84.4], turn, () => { const at = (z: number): number => (turn < 0 ? z - 84.4 : 84.4 - z), span = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))]; for (const [a, b, k] of [[78.8, 83.3, 1], [86.7, 90, 2]] as const) clothe(s, ...span(a, b), 0, 4.6, { ...P.plaster, tint: [0.9, 0.74, 0.5] }, 30 + k + turn); shape.box([span(78.8, 90)[0], 4.6, 0], [span(78.8, 90)[1], 14.6, 0.03], { ...P.plaster, tint: [0.8, 0.68, 0.5] }); const [p, q] = span(83.3, 86.7); shape.box([p - 0.12, 0, 0], [p + 0.02, 4.7, 0.1], P.red); shape.box([q - 0.02, 0, 0], [q + 0.12, 4.7, 0.1], P.red); shape.box([p - 0.3, 4.55, 0], [q + 0.3, 4.75, 0.16], P.red); for (const k of [p + 0.5, q - 0.5]) shape.at([k, 4.1, 0.35], 0, () => lantern(shape, { size: 0.3, colour: [1, 0.3, 0.1] })); });
  // hoisting beams under the market's floor, and what hangs from them at all heights
  for (const [z, y] of [[80.6, 11.6], [84.6, 12.4], [87.6, 10.8]] as const) { shape.box([-1, y, z - 0.09], [8.4, y + 0.24, z + 0.09], P.iron); for (let k = 0; k < 5; k++) { const x = 0.2 + k * 1.75 + hash2(k, z) * 0.8, long = 1.2 + hash2(k + 9, z) * 5.4, what = hash2(k + 20, z); shape.tube([[x, y, z], [x, y - long, z]], 0.012, P.wood, 4); shape.at([x, y - long, z], what * 180, () => { if (what < 0.34) lantern(shape, { size: 0.32, colour: what < 0.17 ? [1, 0.42, 0.14] : [1, 0.2, 0.08] }); else if (what < 0.66) basket(s, 0.36 + what * 0.2, k + Math.round(z)); else shade(s, what < 0.86 ? WARM : COLD, 18); }); } }
  for (const [x, z] of [[2.2, 82.4], [6.1, 82.8], [3.7, 87]] as const) shape.at([x, 3.6, z], 0, () => { shape.tube([[0, 0.05, 0], [0, 8, 0]], 0.008, P.black, 4); shade(s, WARM, 20); });
  // (a kitchen under a tin roof at the west side: the steam that comes up the stair is hers)
  shape.at([-0.7, 2.95, 81.9], 90, () => awning(shape, { wide: 4.4, out: 2.2, drop: 0.5, tin: true })); for (const z of [79.9, 83.9]) { shape.tube([[1.45, 0, z], [1.45, 2.45, z]], 0.04, P.wood, 6); s.solids.push({ x: 1.45, y: 1.2, z, hx: 0.06, hy: 1.2, hz: 0.06, tone: 'wall' } as Solid); } shape.box([0.6, 0, 80.2], [1.25, 0.9, 83.4], TILE, { bevel: 0.02 }); shape.box([0.55, 0.9, 80.15], [1.32, 0.95, 83.45], P.wood, { bevel: 0.01 }); wall(s, 0.92, 0.48, 81.8, 0.36, 0.48, 1.62, false);
}
/** a hung basket: a ring of staves, a rope from each corner */
function basket(s: Set4, q: number, seed: number): void {
  const { shape } = s, weave: Paint = { ...P.planks, tint: [0.95, 0.68, 0.38] }, n = 14, ring = (y: number, r: number, k: number): V3 => [Math.cos((k / n) * Math.PI * 2) * r, y, Math.sin((k / n) * Math.PI * 2) * r];
  for (let k = 0; k < n; k++) for (const [y0, r0, y1, r1] of [[-1.15, q * 0.72, -0.9, q * 0.95], [-0.9, q * 0.95, -0.66, q]] as const) { shape.quad(ring(y0, r0, k + 1), ring(y0, r0, k), ring(y1, r1, k), ring(y1, r1, k + 1), weave); shape.quad(ring(y0, r0, k), ring(y0, r0, k + 1), ring(y1, r1, k + 1), ring(y1, r1, k), weave); }
  shape.tube([[0, -1.15, 0], [0, -1.1, 0]], q * 0.72, weave, n, true); for (let k = 0; k < 4; k++) shape.tube([[0, 0, 0], ring(-0.66, q, k * 3.5)], 0.008, P.wood, 4);
  for (let k = 0; k < 5; k++) { const a = k * 1.9 + seed, green = hash2(seed, k) < 0.5; shape.tube([[Math.cos(a) * q * 0.45, -0.95, Math.sin(a) * q * 0.45], [Math.cos(a) * q * 0.5, -0.66 + hash2(k, seed) * 0.12, Math.sin(a) * q * 0.5]], q * 0.27, { scan: 'plain', tint: green ? [0.12, 0.26, 0.06] : [0.55, 0.24, 0.06], wet: 0.3 }, 9, true); }
}

/** the stair's own walls: homes in the south and east whose balconies hang into it, lamps at every landing, two ropes down its eye with a bell */
export function stairwell(s: Set4): void {
  // (the flight that goes on down is boarded over until the storey below is lived in: ../under-market)
  if (!STANDS) { const { shape } = s; for (let k = 0; k < 11; k++) shape.box([11.62 + k * 0.62, -0.06, 85.2], [11.62 + k * 0.62 + 0.6, hash2(k, 77) * 0.012, 88.3], { ...P.planks, tint: [0.7 + hash2(k, 78) * 0.3, 0.6 + hash2(k, 78) * 0.2, 0.46] }, { bevel: 0.01 }); wall(s, 15.03, -0.1, 86.75, 3.42, 0.1, 1.56, false);
    for (const z of [86.1, 87.4]) shape.box([11.6, 0.012, z], [18.4, 0.05, z + 0.12], P.wood, { bevel: 0.008 }); }
  const { shape } = s; shape.at([14.4, 0, 90.2], 180, () => house(shape, { wide: 9.4, high: 14.7, deep: 0.5, under: true, flat: true, seed: 111, below: 'shut' })); wall(s, 14.4, 7.3, 90.55, 4.7, 7.3, 0.33);
  shape.at([20.6, 0, 84.4], -90, () => house(shape, { wide: 11, high: 14.7, deep: 0.5, under: true, flat: true, seed: 112, below: 'shut' })); wall(s, 20.95, 7.3, 84.4, 0.33, 7.3, 5.5);
  for (const [x, y, z, c] of [[10.1, 3.1, 85, WARM], [17.6, 6.4, 87.8, COLD], [10.1, 10.4, 85, WARM], [17.6, 13.6, 87.8, WARM], [17.6, 6.4, 82, TEAL]] as const) shape.at([x, y, z], 0, () => { shape.tube([[0, 0.05, 0], [0, 0.6, 0]], 0.012, P.black, 4); shade(s, c, 17); });
  for (const x of [12.4, 15.6]) shape.tube([[x, 14.8, 85], [x, -4, 85]], 0.016, P.wood, 5);
  for (const [x, y, z] of [[10.3, 0, 82.3], [17.3, 3.8, 87.7], [10.3, 7.5, 82.4], [17.3, 11.2, 87.6]] as const) s.place([x, y, z], x * 40, () => s.pot(0.8, Math.round(y) + 3));
  shape.at([9.66, 4.7, 88], 90, () => pipes(shape, { from: 0, to: 10, count: 3, radius: 0.06 }));
  // to the north the stair is open: a rail of bars between two posts, and one sees the lift's head over the deck's roof
  for (const y of [0, 3.8, 7.5, 11.2]) { for (const h of [1.08, 0.6, 0.18]) shape.tube([[9.7, y + h, 79], [18.4, y + h, 79]], h > 1 ? 0.028 : 0.015, P.iron, 6); for (let k = 0; k <= 8; k++) shape.tube([[9.7 + k * 1.09, y, 79], [9.7 + k * 1.09, y + 1.08, 79]], 0.018, P.iron, 5); }
}
