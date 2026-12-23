// The west quay's houses and its open ground: shops at the back of the arcade, the homes over it with their fronts to the river, paving from the shops to
// the bank, and what stands on it: stalls, lamps, nets hung up to dry.
import type { Block } from '../../look/kit/block';
import { WARM, arch, lantern } from '../../look/parts/parts';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { facade } from '../../look/street/dress';
import type { Front, StreetPlan, WayPoint } from '../../look/street/plan';
import { P } from '../../one/m4/paints';
import { roofedStall } from '../west-market/made';
import { BANK, HOMES, NORTH, SHOPS, SOUTH, STREET, arcade, by, over } from './where';

/** where the shops' houses begin and end, from south to north, and what they sell: the ends of the city's own bays */
const HOUSES: readonly (readonly [z0: number, z1: number, sells: Front['sells']])[] = [[-73, -78.4, ['fish']], [-78.7, -85, ['tea']], [-85.3, -91.6, ['hardware', 'fish']], [-91.9, -98, ['noodles']], [-100.6, -109, ['fish', 'herbs']], [-109.3, -117.4, ['hardware', 'tea']], [-117.8, -125.6, ['fish', 'fruit']]];
const WALK = 0.03, line = (z: number): WayPoint => { const [x, y] = arcade(z, -0.1); return { at: [x, STREET, y], free: 3, over: 5.1 }; };
export const PLAN: StreetPlan = {
  id: 'riverside-quay', seed: 1009, bare: true, way: [SOUTH - 1.5, -82, -88.5, -95, -105, -113.4, NORTH + 1].map(line), yard: 14,
  fronts: HOUSES.map(([a, b, sells], i): Front => ({ id: `quay ${i}`, left: arcade(a, SHOPS), right: arcade(b, SHOPS), foot: [STREET, STREET], top: STREET + 5.1, deep: 5.8, doors: [], lid: false, corner: true, sells })),
};
const SLABS: Paint = { scan: 'paving-granite', tint: [0.62, 0.6, 0.56], wet: 0.8, grime: 0.6 };
/** from the shops to the bank, in stones 2 m wide, each a little other than the next: a hair over the bare ground */
export function paving(wet: Shape): void {
  const r = dice(17), step = 2, n = Math.round((SOUTH - NORTH + 4) / step), rows = 11, y = STREET + WALK;
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) {
    const at = (z: number, u: number): V3 => { const [x, q] = arcade(z, SHOPS + 0.1), b = by(z, BANK + 0.1); return [x + (b.x - x) * u, y, q + (b.z - q) * u]; }, a = NORTH - 2 + i * step, u = k / rows, v = (k + 1) / rows, t = 0.8 + r() * 0.36, far = k > 7;
    wet.quad(at(a, u), at(a + step, u), at(a + step, v), at(a, v), { ...SLABS, tint: [0.62 * t, 0.6 * t, (far ? 0.52 : 0.56) * t], wet: far ? 1 : 0.55 + r() * 0.35, grime: 0.45 + r() * 0.4 }, { u0: a, v0: u * 14 });
  }
}
const IRON: Paint = { scan: 'metal-flaking', tint: [0.42, 0.4, 0.38], grime: 0.8, wet: 0.5 }, ROPE: Paint = { scan: 'plain', tint: [0.2, 0.15, 0.09], wet: 0.1 }, NET: Paint = { scan: 'plain', tint: [0.1, 0.16, 0.13], wet: 0.4 };
const RAD = 180 / Math.PI;
/** an iron post at the bank with an arm over the water and a lamp under it: every boat has its light */
function post(s: Shape, z: number, pink: boolean): void {
  const p = by(z, BANK + 0.75), hue: V3 = pink ? [1, 0.24, 0.42] : WARM; s.at([p.x, STREET, p.z], over(z) * RAD, () => {
    s.tube([[0, 0, 0], [0, 3.5, 0], [0, 3.75, 0.25], [0, 3.75, 1.5]], 0.045, IRON, 8); s.tube([[0, 2.9, 0], [0, 3.72, 0.9]], 0.02, IRON, 5); s.box([-0.16, 0, -0.16], [0.16, 0.22, 0.16], P.stone, { bevel: 0.03, skip: 'y' });
    s.at([0, 3.7, 1.45], 0, () => lantern(s, { size: 0.2, colour: hue })); s.lamp({ at: [0, 3.2, 1.45], colour: hue, power: 26, reach: 13, kind: 'lamp' });
  });
}
/** two poles with a net over the line between them */
function drying(s: Shape, z: number, out: number, wide: number, seed: number): void {
  const p = by(z, out), r = dice(seed); s.at([p.x, STREET, p.z], over(z) * RAD + 86, () => {
    const h = wide / 2, sag = (x: number): number => 2.35 - 0.22 * (1 - (x / h) ** 2); for (const k of [-h, h]) s.tube([[k, 0, 0], [k, 2.45, 0]], 0.045, P.wood, 7);
    s.tube(Array.from({ length: 9 }, (_, i): V3 => { const x = -h + (wide * i) / 8; return [x, sag(x), 0]; }), 0.012, ROPE, 4);
    for (let i = 0; i <= 16; i++) { const x = -h + 0.12 + ((wide - 0.24) * i) / 16, low = 0.55 + 0.35 * Math.abs(Math.sin(i * 0.9 + seed)) + r() * 0.1; s.tube([[x, sag(x), 0], [x + 0.03, (sag(x) + low) / 2, 0.09], [x - 0.02, low, 0.05]], 0.006, NET, 3); }
    for (let k = 1; k < 9; k++) s.tube(Array.from({ length: 9 }, (_, i): V3 => { const x = -h + 0.12 + ((wide - 0.24) * i) / 8; return [x, sag(x) - k * 0.19 + 0.03 * Math.sin(i * 1.7 + k), 0.05 + 0.03 * Math.sin(i + k)]; }), 0.005, NET, 3);
  });
}
/** the arcade's pillars: where the city has its own, which are hidden (card.ts) and stay solid */
const PIERS: readonly (readonly [x: number, z: number])[] = [[-72.5, -72], [-71.5, -78.5], [-70.8, -85.1], [-70.4, -91.6], [-70, -98], [-69.9, -100.7], [-69.7, -109.2], [-69.5, -117.6], [-69.5, -126.1]];
const WALL: Paint = { scan: 'concrete-stained', tint: [1.45, 1.28, 1.02], grime: 0.7, wet: 0.4 }, TIDE: Paint = { scan: 'concrete-stained', tint: [0.62, 0.66, 0.46], grime: 0.9, wet: 0.8 }, BOARDS: Paint = { scan: 'wood-planks', tint: [0.42, 0.32, 0.24], grime: 0.8, wet: 0 };
/** round arches from pillar to pillar, dark at the foot from floods of long ago, and over the arcade a ceiling of boards on beams */
function vault(s: Shape): void {
  for (let i = 1; i < PIERS.length; i++) {
    const [ax, az] = PIERS[i - 1]!, [bx, bz] = PIERS[i]!, long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * RAD; s.at([(ax + bx) / 2, STREET, (az + bz) / 2], turn, () => {
      if (long < 4) s.box([-long / 2, 4.2, -0.55], [long / 2, 6.1, 0.55], WALL, { bevel: 0.05 }); else arch(s, { span: long - 1.5, rise: long > 7 ? 4.7 : 4.3, deep: 1.1, over: long > 7 ? 1.2 : 1.6, foot: 0.75, paint: WALL });
      for (const k of [-1, 1]) { const x = (k * long) / 2; s.box([Math.min(x, x - k * 0.82), 0, -0.68], [Math.max(x, x - k * 0.82), 0.95, 0.72], TIDE, { bevel: 0.05, skip: 'y' }); }
      for (let k = 0; k < 3; k++) s.bill((i * 5 + k * 3) % 12, [long / 2 - 0.62 + k * 0.05, 1.5 + k * 0.42, 0.56 + k * 0.003], 0.42);
    });
  }
  // a lantern before every pillar, over the arches: without them the houses' front is a black wall at night
  PIERS.forEach(([x, z], i) => { const f = over(z), dx = Math.sin(f), dz = Math.cos(f), at = (out: number, y: number): V3 => [x + dx * out, STREET + y, z + dz * out]; s.tube([at(0.5, 6.7), at(1.25, 6.75)], 0.03, P.dark); s.at(at(1.2, 6.25), 0, () => lantern(s, { size: 0.26, colour: i % 3 === 1 ? [1, 0.3, 0.3] : WARM })); s.lamp({ at: at(2.3, 6.3), colour: i % 3 === 1 ? [1, 0.42, 0.34] : WARM, power: 34, reach: 11, kind: 'lamp' }); });
  for (let z = SOUTH - 1; z > NORTH - 1; z -= 1.5) { const at = (a: number, q: number, y: number): V3 => { const [x, w] = arcade(a, q); return [x, STREET + y, w]; }, b = z - 1.5; s.quad(at(z, HOMES + 0.4, 5.2), at(b, HOMES + 0.4, 5.2), at(b, SHOPS + 0.2, 5.2), at(z, SHOPS + 0.2, 5.2), BOARDS, { u0: z });
    const [x, w] = arcade(z, 0.4); s.at([x, STREET, w], over(z) * RAD, () => s.box([-0.09, 4.94, -1.95], [0.09, 5.2, 1.95], P.wood, { bevel: 0.015, skip: 'Y' })); }
}
const HEMP: Paint = { scan: 'plain', tint: [0.36, 0.28, 0.17], grime: 0.6 };
const POSTS = [-77.5, -84.2, -93, -100.5, -108, -121] as const;
export const STALLS = [[-79.5, 12.6, 2.7, 'teal'], [-90.4, 12.4, 2.5, 'red'], [-98, 12.7, 2.8, 'rose'], [-108, 12.7, 2.4, 'teal']] as const, NETS = [[-104.4, 11.6, 4.2], [-119.4, 11.8, 3.6]] as const;
/** hands the street kit's block all that is ours */
export function byHand(b: Block): void {
  const s = b.walls; vault(s); HOUSES.forEach(([a, z], i) => { facade(b, { left: arcade(a, HOMES), right: arcade(z, HOMES), from: STREET + 6.1, top: STREET + 12, seed: 211 + i * 3, reach: 0.9 }); });
  POSTS.forEach((z, i) => post(s, z, i % 3 === 1)); for (const [i, [z, out, wide]] of NETS.entries()) drying(s, z, out, wide, 5 + i * 8);
  STALLS.forEach(([z, out, wide, cloth], i) => { const p = by(z, out); b.at([p.x, STREET + WALK, p.z], over(z) * RAD, () => roofedStall(b, { seed: 31 + i * 7, wide, cloth, ground: STREET, reach: 1.8, lit: false })); /* (the kit's bulb burns out the cloth over it; this one hangs lower and lights the goods) */ s.at([p.x, STREET + WALK, p.z], over(z) * RAD, () => s.lamp({ at: [0.25, 1.8, 0.8], colour: WARM, power: 15, reach: 6, kind: 'lamp' })); });
  // rope by the bollards, one coil laid down with care and one thrown
  for (const [z, neat] of [[-94.5, true], [-108.5, false], [-81.6, true]] as const) { const p = by(z, BANK + 1.35), pts: V3[] = []; for (let i = 0; i <= 120; i++) { const a = (i / 24) * Math.PI * 2, r = neat ? 0.17 + 0.055 * (i / 24) : 0.3 + 0.12 * Math.sin(i * 0.31); pts.push([p.x + Math.cos(a) * r, STREET + WALK + 0.03 + (neat ? 0.02 * Math.sin(i * 0.2) + 0.015 : 0.028 * (i / 24)), p.z + Math.sin(a) * r * (neat ? 1 : 0.8)]); } s.tube(pts, 0.026, HEMP, 6); }
  // under the arcade a lantern between every two pillars, so that nobody walks in the dark
  for (const [i, z] of [-75.5, -82, -88.5, -95, -101, -109.2, -117.6, -124].entries()) { const [x, q] = arcade(z, 0); s.at([x, STREET + 3.5, q], over(z) * RAD, () => { s.tube([[0, 0.3, 0], [0, 1.7, 0]], 0.012, IRON, 4); lantern(s, { size: 0.24, colour: i % 4 === 2 ? [1, 0.24, 0.42] : WARM }); s.lamp({ at: [0, -0.1, 0], colour: i % 4 === 2 ? [1, 0.24, 0.42] : WARM, power: 18, reach: 9, kind: 'lamp' }); }); }
}
/** the lamps that lie in the river: where they hang, and their light */
export const SHINES: readonly { at: V3; hue: V3 }[] = POSTS.map((z, i) => { const p = by(z, BANK - 0.7); return { at: [p.x, STREET + 3.4, p.z], hue: i % 3 === 1 ? [1, 0.2, 0.38] : [1, 0.62, 0.3] }; });
/** what of it stands in his way: middle, half sizes, turn in radians */
export function stands(): { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number }[] {
  const at = (z: number, out: number, hx: number, hy: number, hz: number, more = 0) => { const p = by(z, out); return { x: p.x, y: STREET + hy, z: p.z, hx, hy, hz, yaw: over(z) + more }; };
  return [...POSTS.map((z) => at(z, BANK + 0.75, 0.12, 1.8, 0.12)), ...STALLS.map(([z, out, wide]) => at(z, out, wide / 2, 0.45, 0.5)), ...NETS.flatMap(([z, out, wide]) => [at(z, out, wide / 2, 1.2, 0.08, 86 / RAD)])];
}
