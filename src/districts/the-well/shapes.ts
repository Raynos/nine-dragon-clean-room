// What The Well draws and reckons, in a worker while he is still somewhere else (src/zone/city/shapes.ts): walls, street, deck, hall and stair, the ropes'
// booms, what is solid, and what the lens keeps out of. What moves, and all art, is in look.ts; where the art stands, in stands.ts.
import type { Solid } from '../../core/place';
import type { Veil } from '../../core/physics';
import type { V3 } from '../../look/parts/shape';
import type { Drawn, Shapes } from '../../zone/city/shapes';
import { deck } from './deck';
import { hall, stairwell } from './hall';
import { lift } from './lift';
import { middle } from './middle';
import { Set4 } from './own';
import { booms } from './ropes';
import { KITCHEN, LOADS, WEST } from './stands';
import { fronts } from './house';
import { FLOORS, ringRooms } from './rooms-open';
import { FEET, HOUSES, street } from './street';
import { small } from '../../fronts/small';
import { AT, RAD, RING, on, round } from './where';

/** What he bumps into: half its width, its height, half its depth. All else is small, or lies against a wall */
const HARD: Partial<Record<string, V3>> = { 'crate-sling': [0.5, 1, 0.45], hoist: [0.62, 1.3, 0.24], 'loading-basket': [0.5, 0.75, 0.38], 'platform-scale': [0.3, 0.95, 0.22], 'sling-stand': [0.72, 1.2, 0.28], 'tea-counter': [1.03, 1.05, 0.37], 'round-table': [0.38, 0.72, 0.38], 'rice-jar': [0.2, 0.6, 0.2] };
/** the big things' solids; and the hook over a hanging crate, which only the lens has to keep out of */
function hard(s: Set4): Veil[] {
  const hooks: Veil[] = [], one = (name: string, [x, y, z]: V3, turn: number): void => {
    const h = HARD[name]; if (!h || y > 1) return; const box = { x, y: y + h[1] / 2, z, hx: h[0], hy: h[1] / 2, hz: h[2], rot: { x: 0, y: Math.sin((turn * RAD) / 2), z: 0, w: Math.cos((turn * RAD) / 2) } };
    s.solids.push({ ...box, tone: 'wall' } as Solid); if (name === 'crate-sling') hooks.push({ ...box, y: 1.45, hy: 0.45, hx: 0.35, hz: 0.35 });
  };
  for (const [name, deg, r, turn, y = 0, by = 0] of [...WEST, ...KITCHEN]) one(name, [...on(deg, r, y, by)] as V3, deg + turn); for (const [name, x, z, turn, y = 0] of LOADS) one(name, [x, y, z], turn); return hooks;
}
/** The lens stays in the street: out of the gaps between the houses, where a wall would stand between it and him */
/** (but where he walks himself it stays open: the gap beside the great leg, the one beside the chandler, and the passage behind his shop) */
const POCKETS = Array.from({ length: 22 }, (_, i) => { const deg = -8 - i * 2.7, back = deg > -20 ? 2.55 : 4, [x, z] = round(deg, RING.front + 0.1 + back); return { x, y: 2.5, z, hx: 1, hy: 2.5, hz: back, rot: { x: 0, y: Math.sin((deg * RAD) / 2), z: 0, w: Math.cos((deg * RAD) / 2) }, deg }; }).filter(({ deg }) => (deg > -45 || deg < -51) && Math.abs(deg + 20.15) > 1.5).map(({ deg: _, ...box }) => box);
/** What hangs over the way, for the lens alone, or in a fight it climbs up among signs, wires and lanterns and looks at him through them. By hand, a slab over
 *  the lane and one under the deck's roof, a box an awning: read out of the drawing (overWay) it would be 1433 boxes and 5 s */
function overhead(): Veil[] {
  const slab = (deg: number, r: number, wide: number, deep: number, y0: number, y1: number): Veil => { const [x, z] = round(deg, r), a = (deg * RAD) / 2; return { x, y: (y0 + y1) / 2, z, hx: wide / 2, hy: (y1 - y0) / 2, hz: deep / 2, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; };
  // (from the bridge to the open toll pole, which leans over the way as well; but open over the hoist, where he goes up himself)
  const lane = Array.from({ length: 12 }, (_, i) => (i === 2 ? slab(-7.5, 36.4, 4.2, 5, 3.4, 3.9) : i === 4 ? slab(-25.3, 36.4, 3.2, 5, 3.4, 3.9) : slab(7 - i * 7.6, 36.4, 5.1, 5, 3.4, 3.9))).filter((_, i) => i !== 3), awnings = HOUSES.map((h) => slab(h.deg, 37.95, h.wide + 0.3, 1.5, 2.7, 3.4));
  // (and the low string of lanterns from the pole into the yard)
  // (and what grows on the shelves round the struts' feet, or a pot stands before him in the picture)
  const shelves = FEET.map((deg) => slab(deg, 34.3, 2.96, 2.96, 1.25, 2.2));
  return [...lane, ...awnings, ...shelves, slab(-71.3, 36.9, 6, 2.6, 2.7, 3.4), { x: 4.9, y: 3.6, z: 64.4, hx: 4.4, hy: 0.3, hz: 14.5 }];
}
/** the street's and the rings' new house fronts (src/fronts/street-house.ts) on a computer: ready, but they wait until the ring is cheaper */ const NEW_FRONTS = false;
/** the rooms of its rings, by the names they are cut with (a phone has them painted, and nothing hangs there either) */ const RINGS = ringRooms();
export const shapes: Shapes = ({ phone }) => {
  fronts.old = phone || !NEW_FRONTS; const s = new Set4(); s.phone = phone; small.into = phone ? null : s.near; s.shape.at([0, 0, 0], 0, () => { middle(s); street(s); deck(s); lift(s); hall(s); stairwell(s); booms(s.shape); }); fronts.old = true; small.into = null; const lens = [...POCKETS, ...hard(s), ...overhead(), ...s.veils];
  return { look: { shapes: { 'the-well': s.shape }, wet: s.wet, green: s.leaves, cloth: s.wash, sails: s.sails, near: s.near, lens }, lamps: s.shape.lamps, prints: [], solids: s.light as Drawn['solids'], at: AT, ground: { solids: s.solids }, veiled: RINGS, floors: FLOORS };
};
