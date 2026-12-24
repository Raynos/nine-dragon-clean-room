// What the night market draws besides mission 1's hall, and what of it stops feet, lens and light: the stalls whole again, the trader's table, the corner
// to play in, the passages, the bills on the pillars. No pictures and no `document`, so that a worker can do it (src/zone/city/shapes.ts). What comes out
// of the art catalogue, and the painted signs, are in dress.ts.
import { greatFloor } from './floor';
import { HOLE, WELL_WALLS, railingSolids, stairHouse } from './stair-house';
import type { Solid } from '../core/place';
import { HALL } from '../kit/wreck-hall';
import { Block, type Ask, type PartName } from '../look/kit/block';
import { PILLARS, TABLE } from '../look/market/hall';
import { melon } from '../look/green/goods';
import type { MarketPlace } from '../look/market/market';
import type { Lamp, Shape } from '../look/parts/shape';
import { dice } from '../look/stand/street';

/** by their numbers in the hall's list, from 1: the heap under the sign; the gap to look out of; the trader's place */
export const HEAP = 1, GAP = 8, TRADER = 9;
/** a fruit counter that is there in peace only: with the two beside it the southern row begins at the pillar */
export const COUNTER = { x: 6.85, z: 2.3, hx: 1.2, hz: 0.5 } as const;
/** crates between two stalls of the southern row: 0.65 m were open there, it looked like a way, and whoever ran at it was caught between the tables */
export const WARES = { x: 1.445, z: 2.3, hx: 0.32, hz: 0.32, high: 1.1 } as const;
/** how the stalls stand in peace, `n` from 1. The trader's has nothing on it, for his own table stands there */
export const standsAs = (n: number): 'whole' | 'broken' | 'gone' => (n === GAP || n === TRADER ? 'gone' : n === HEAP ? 'broken' : 'whole');
const WARM: Lamp['colour'] = [1, 0.66, 0.34], COLD: Lamp['colour'] = [0.75, 0.95, 1];
const IRON = { scan: 'plain', tint: [0.03, 0.032, 0.035], wet: 0.8 } as const;
/** the light of what glows, on the floor and the walls round it. (Hung high: lower, each stood as a star in the shop's pane at the end) */
const GLOWS: readonly Lamp[] = [
  { at: [-6.2, 2.2, 0.9], colour: [1, 0.2, 0.22], power: 40, reach: 7, kind: 'sign' }, { at: [-9.9, 2.5, 0.2], colour: WARM, power: 95, reach: 8, kind: 'lamp' }, { at: [-7.2, 1.6, 10.7], colour: [1, 0.5, 0.2], power: 60, reach: 7, kind: 'lamp' }, { at: [-9.6, 3, 9.6], colour: [0.5, 0.9, 1], power: 60, reach: 7, kind: 'lamp' },
  { at: [17.9, 3, 9.9], colour: WARM, power: 95, reach: 8, kind: 'lamp' }, { at: [20.6, 3, 10.3], colour: WARM, power: 42, reach: 6, kind: 'lamp' }, { at: [-1.2, 1.4, 14.1], colour: [1, 0.5, 0.2], power: 18, reach: 5, kind: 'lamp' },
];
export const box = (x: number, z: number, hx: number, high: number, hz: number, y = 0): Solid => ({ tone: 'wall', x, y: y + high / 2, z, hx, hy: high / 2, hz });
/** The great pillars, as high as a hand reaches: bills over bills, a cable down to its box, and a lamp on an arm */
function pillars(s: Shape): void {
  for (const [i, [x, z]] of PILLARS.slice(0, 2).entries()) for (const turn of [0, 90, 180, 270]) { const r = dice(40 + i * 10 + turn); s.at([x, 0, z], turn, () => {
    for (let k = 0; k < 6; k++) s.bill(Math.floor(r() * 12), [(r() - 0.5) * 0.75, 1.35 + r() * 0.75, 0.634 + k * 0.0015], 0.32 + r() * 0.2);
    if (turn === 90 || turn === 270) { s.tube([[0.42, 3.9, 0.65], [0.42, 1.9, 0.65]], 0.014, IRON, 5); s.tube([[0, 3.35, 0.63], [0, 3.5, 0.85], [0, 3.42, 1.1], [0, 3.3, 1.12]], 0.016, IRON, 6); s.box([-0.15, 3.18, 0.98], [0.15, 3.3, 1.26], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.9 }, { bevel: 0.03 }); s.box([-0.05, 3.12, 1.07], [0.05, 3.18, 1.17], { scan: 'plain', tint: [1, 0.74, 0.42], glow: 0.8 }); s.lamp({ at: [0, 2.95, 1.12], colour: WARM, power: 26, reach: 6, kind: 'lamp' }); }
  }); }
}

/** what stands in his way in peace, for a hall whose stalls can change */
export const stands = (): Solid[] => [...HALL.stalls.flatMap((q, i) => (i + 1 === GAP ? [] : [box(q.at.x, q.at.z, q.hx, i + 1 === HEAP ? 0.6 : 1, q.hz)])), box(COUNTER.x, COUNTER.z, COUNTER.hx, 1, COUNTER.hz), box(WARES.x, WARES.z, WARES.hx, WARES.high, WARES.hz)];
/** `city`: in the great city, where the hall has the city over it: no slab of its own under the square's opening. `down`: the flights to the district below it
 *  are open. `up`: the way to the square is open, and this draws it. All is drawn into `m`, which it changes */
export function hall(m: MarketPlace, { city = false, down = false, up = null, breaks = false, phone = false }: { city?: boolean; phone?: boolean; down?: boolean; up?: ((s: Shape) => void) | null; /** a mission is fought here yet: the stalls, and what stands here in peace only (`peace`: there, gone), can change, and whoever asks for it makes them solid (`stands`) */ breaks?: boolean } = {}): void {
  const { look, states, ground, solids, lamps } = m, b = Object.assign(new Block(), { goods: look.goods, awnings: look.awnings, leaves: look.green, washing: look.cloth }), s = b.walls;
  const put = (part: PartName, x: number, z: number, turn = 0, o: Partial<Ask> = {}, y = 0): void => b.draw(part, [x, y, z], turn, { seed: Math.round(Math.abs(x * 31 + z * 57)) + 1, ...o });
  if (city) {
    // no slab over it, and nothing round the stair: there the city's own floors bear him. Its towers stand outside, so the painted ones go
    for (const all of [ground.solids, solids] as { x: number; y: number; z: number; hx: number }[][]) all.splice(0, Infinity, ...all.filter((q) => !(q.y > 20 && q.hx > 5) && !(q.x > 15 && Math.abs(q.z) < 5)));
    delete (look.shapes as Record<string, unknown>).far; lamps.splice(0, Infinity, ...lamps.filter((l) => Math.hypot(l.at[0] - 4.5, l.at[2] - 4) < 40));
  }
  // Where the flights go on down, the floor's one solid has their hole as well, or he walks on air over it
  if (down) for (const all of [ground.solids, solids] as { x: number; y: number; z: number; hx: number; hy: number; hz: number }[][]) all.splice(0, Infinity, ...all.flatMap((q) => {
    const [a, c, d, e] = HOLE, x0 = q.x - q.hx, x1 = q.x + q.hx, z0 = q.z - q.hz, z1 = q.z + q.hz; if (q.y > 0 || q.hx < 5 || x1 <= a || x0 >= d || z1 <= c || z0 >= e) return [q];
    return [[x0, a, z0, z1], [d, x1, z0, z1], [a, d, z0, c], [a, d, e, z1]].filter(([u, v, w, t]) => v! > u! && t! > w!).map(([u, v, w, t]) => ({ ...q, x: (u! + v!) / 2, z: (w! + t!) / 2, hx: (v! - u!) / 2, hz: (t! - w!) / 2 }));
  }));
  // the stalls are whole again, but for the heap; two are gone altogether
  for (const [i, q] of HALL.stalls.entries()) { const n = i + 1; if (n === GAP || n === TRADER) { states.add(`stall ${n}`, 'gone', () => {}); states.show(`stall ${n}`, 'gone'); if (n === GAP || breaks) continue; } else states.show(`stall ${n}`, n === HEAP ? 'broken' : 'whole'); if (!breaks) ground.solids.push(box(q.at.x, q.at.z, q.hx, n === HEAP ? 0.6 : 1, q.hz)); }
  states.show('roof west', 'up', true); states.show('roof east', 'up', true); states.show('tank', 'whole'); if (city) { stairHouse(b, down); ground.solids.push(...railingSolids(down)); }
  // The stair to the square: once that is open the grille is up, with its sign and light, and he may go as far as its first steps. Until then it is shut, for him and for the lens
  m.grille(!city && !up, true); if (!city) ground.solids.push(up ? box(17.75, 0, 0.1, 4.6, 3.3) : box(14.35, 0, 0.06, 4.6, 1.75));
  // the trader's table: its back is on the south side
  const { at: his } = HALL.stalls[TRADER - 1], back = his.z + TABLE.deep / 2, tables = (put: (part: PartName, x: number, z: number, turn?: number, o?: Partial<Ask>) => void): void => {
    put('stall', his.x, back, 180, { seed: 96, wide: TABLE.wide, out: TABLE.deep + 0.1, bare: true });
    put('stall', COUNTER.x, COUNTER.z + TABLE.deep / 2, 180, { seed: 131, wide: TABLE.wide, out: TABLE.deep + 0.1, pieces: true }); put('crates', WARES.x, WARES.z, 0, { seed: 132 });
    for (const [i, [x, z]] of ([[5.98, 2.3], [6.3, 2.42], [6.22, 2.1], [6.6, 2.24], [6.92, 2.4]] as const).entries()) look.goods.at([x, 0.83, z], 25 + i * 47, () => melon(look.goods, { seed: 40 + i, long: 0.34 + (i % 3) * 0.03, near: 1 }));
  };
  if (breaks) { states.add('peace', 'there', (into) => tables((part, x, z, turn = 0, o = {}) => Object.assign(new Block(), { goods: look.goods, awnings: look.awnings, walls: into }).draw(part, [x, 0, z], turn, { seed: 1, ...o }))); states.add('peace', 'gone', () => {}); } else { tables(put); ground.solids.push(box(COUNTER.x, COUNTER.z, COUNTER.hx, 1, COUNTER.hz), box(WARES.x, WARES.z, WARES.hx, WARES.high, WARES.hz)); }
  // the corner to play in: a wire over the table; and lamps on brackets along the walk, for whoever goes there
  s.tube([[-4.9, 3.5, 13.3], [-3.5, 3.38, 13.3], [-2.1, 3.5, 13.3]], 0.014, IRON, 5); lamps.push({ at: [-3.55, 1.75, 13.3], colour: WARM, power: 26, reach: 5, kind: 'lamp' });
  for (const [x, cold] of [[1.5, 0], [8.8, 0], [12.4, 1]] as const) { s.tube([[x, 3.1, 13.1], [x, 3.25, 13.35], [x, 3.2, 13.75], [x, 3.02, 13.8]], 0.018, IRON, 6); s.box([x - 0.16, 2.92, 13.64], [x + 0.16, 3.02, 13.96], { scan: 'plain', tint: [0.03, 0.1, 0.07], wet: 0.9 }, { bevel: 0.03 }); s.box([x - 0.05, 2.86, 13.75], [x + 0.05, 2.92, 13.85], { scan: 'plain', tint: cold ? [0.8, 0.95, 1] : [1, 0.74, 0.42], glow: 0.8 }); lamps.push({ at: [x, 2.7, 13.8], colour: cold ? COLD : WARM, power: 30, reach: 8, kind: 'lamp' }); }
  // (the lamp by the western passage burns the white tiles beside it out, seen from this darker side)
  for (const [i, l] of lamps.entries()) if (Math.hypot(l.at[0] + 3.5, l.at[2] - 10.6) < 0.3) lamps[i] = { ...l, power: l.power * 0.35 };
  for (const [x, z, t] of [[13.55, 12.4, 90]] as const) put('crates', x, z, t);
  pillars(s); up?.(s); if (city) { const { feet, shade, lens } = greatFloor(b, look.wet, phone); ground.solids.push(...feet); solids.push(...shade); m.lens.push(...lens); }
  (look.shapes as Record<string, typeof s>).peace = s; m.lamps.push(...s.lamps, ...GLOWS);
  // A lamp ends where it gives less than 1, which among so many nobody sees: every spot then reckons with fewer of them (1.3 ms of 16 at 1920x1200).
  // Tried side by side: a half saves nothing, and at 1.6 crates and walls between the stalls sink into the dark
  for (const [i, l] of lamps.entries()) lamps[i] = { ...l, reach: Math.min(l.reach, Math.max(2, Math.sqrt(l.power * Math.max(...l.colour)))) };

  // Where the lens may not go: between the cloths on their line in the lane, under the two striped roofs, behind the noodle sign on the pillar and what hangs over the cakes
  m.lens.push(box(4.5, 9.2, 1.9, 2, 0.1, 1.1), box(12.45, 5, 1.5, 1.7, 2, 1.7), box(-3.45, 5, 1.5, 1.7, 2, 1.7), box(5.92, 5, 0.8, 2.25, 0.18, 3.25), box(7.87, 5.97, 1.2, 0.27, 0.3, 2.43), box(7.7, 6.03, 0.7, 0.6, 0.28, 3.6));
  if (city) m.lens.push(...WELL_WALLS.map(([x, z, hx, high, hz]) => Object.assign(box(x, z, hx, high, hz), { fixed: true })));
}
