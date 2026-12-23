// The hall of the Red Door Theatre as the city has room for it: behind the door lies a house of three rooms side by side, and this is the one the door leads into, 7.6 m wide
// and 10 deep. The door is at its left end as he comes in, and a row of columns that carry the house stands down its middle: they are painted red here. In the doorway's own
// metres (leaves.ts): its middle on the sill at the origin, out to +z. At its back, straight across from the door, the old stair goes down into the rock.
import { wallWith } from '../parts/parts';
import type { Paint, Shape } from '../parts/shape';
import { BRASS, CARPET, DARK, DOORWAY, PLASTER, RED } from './leaves';

export const HALL = { left: -1.43, right: 6.13, back: -10, high: 4.4, /** the city's wall that the doorway goes through */ wall: -0.62, /** what the city has over it: the wall of the next storey */ over: 2.74,
  /** the columns: x, half their width and depth, where each stands; and the beam on them */ columns: { x: 2.16, hx: 0.42, hz: 0.47, z: [-1.41, -5.11, -8.91], beam: 3.48 }, /** the ticket box, along the right wall */ box: { x: 5.3, z: -3.6, hx: 0.5, hz: 0.85, high: 1.1 }, /** where the new door leans until it is hung */ leans: { x: 5.9, z: -7 },
  /** the opening of the old stair */ stair: { half: 0.95, high: 2.5 } } as const;

export function hall(s: Shape): void {
  const { left, right, back, high, wall, over, columns: c, box: t, stair } = HALL, { half, high: top } = DOORWAY;
  const dado = (x0: number, x1: number): void => { if (x1 - x0 > 0.05) s.box([x0, 0, 0], [x1, 0.95, 0.05], DARK, { bevel: 0.01 }); }, globe = (x: number, z: number, side: number): void => { s.box([x - 0.05, 2.1, z - 0.09], [x + 0.05, 2.45, z + 0.09], { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.6 }, { bevel: 0.02 }); s.box([x + side * 0.05 - 0.02, 2.04, z - 0.05], [x + side * 0.05 + 0.02, 2.5, z + 0.05], BRASS); };
  // floor, ceiling, and the runner from the door to the stair
  s.box([left, -0.1, back], [right, 0.006, -0.1], DARK, { skip: 'yxXzZ' }); s.box([-half + 0.05, 0, back], [half - 0.05, 0.016, -0.12], CARPET, { skip: 'yz' }); s.box([left, high, back], [right, high + 0.1, wall], { scan: 'wood-planks', tint: [0.4, 0.26, 0.18] });
  // the doorway through the wall, 60 cm deep: its two sides, and the beam that lies in it
  for (const a of [-1, 1]) s.box([a < 0 ? -half - 0.24 : half, 0, wall - 0.18], [a < 0 ? -half : half + 0.24, top, -0.1], DARK, { bevel: 0.015 }); s.box([-half - 0.24, over - 0.04, wall - 0.19], [half + 0.24, top + 0.14, -0.13], DARK, { bevel: 0.015 });
  // its four walls. The front one and the back one have an opening each
  s.at([0, 0, wall - 0.14], 180, () => { wallWith(s, [-right, 0, -left, high], [[-half - 0.2, 0, half + 0.2, top]], PLASTER, 0.1); dado(-right, -half - 0.24); });
  s.at([0, 0, back], 0, () => { wallWith(s, [left, 0, right, high], [[-stair.half, 0, stair.half, stair.high]], PLASTER, 0.3); dado(stair.half + 0.15, right); for (const a of [-1, 1]) s.box([a < 0 ? -stair.half - 0.15 : stair.half, 0, -0.02], [a < 0 ? -stair.half : stair.half + 0.15, stair.high + 0.15, 0.08], DARK, { bevel: 0.01 }); s.box([-stair.half - 0.15, stair.high, -0.02], [stair.half + 0.15, stair.high + 0.15, 0.08], DARK, { bevel: 0.01 }); });
  for (const [x, turn] of [[left, 90], [right, -90]] as const) s.at([x, 0, back / 2], turn, () => { wallWith(s, [back / 2, 0, -back / 2, high], [], PLASTER, 0.02); dado(back / 2, -back / 2); });
  // nothing lights the stair: a few steps, and then dark
  s.box([-1, 0, back - 2.6], [1, 2.6, back - 2.5], { scan: 'rock-dark', tint: [0.05, 0.05, 0.055] }); for (const a of [-1, 1]) s.box([a < 0 ? -1.1 : 0.95, 0, back - 2.6], [a < 0 ? -0.95 : 1.1, 2.6, back - 0.3], { scan: 'rock-dark', tint: [0.3, 0.3, 0.32] }); s.box([-1, 2.5, back - 2.6], [1, 2.6, back - 0.3], { scan: 'rock-dark', tint: [0.2, 0.2, 0.2] }); s.box([-0.95, -0.02, back - 2.5], [0.95, 0.01, back - 0.3], { scan: 'rock-dark', tint: [0.1, 0.1, 0.11] });
  // the columns, lacquered, a brass ring at the foot and at the head of each; and the beam over them
  for (const z of c.z) { s.box([c.x - c.hx, 0, z - c.hz], [c.x + c.hx, c.beam, z + c.hz], RED, { bevel: 0.05 }); for (const y of [0.12, c.beam - 0.34]) s.box([c.x - c.hx - 0.025, y, z - c.hz - 0.025], [c.x + c.hx + 0.025, y + 0.07, z + c.hz + 0.025], BRASS, { bevel: 0.01 }); }
  s.box([c.x - 0.34, c.beam, back], [c.x + 0.34, high, wall], { ...DARK, tint: [0.42, 0.26, 0.19] }, { bevel: 0.03 });
  // the box where the tickets are sold: a counter, a grille over it, and the hatch in that
  s.box([t.x - t.hx, 0, t.z - t.hz], [t.x + t.hx, 1.05, t.z + t.hz], RED, { bevel: 0.02 }); s.box([t.x - t.hx - 0.05, 1.05, t.z - t.hz - 0.04], [t.x + t.hx, t.high, t.z + t.hz + 0.04], BRASS, { bevel: 0.01 });
  for (let i = 0; i <= 12; i++) { const z = t.z - t.hz + 0.03 + i * (t.hz * 2 - 0.06) / 12; if (Math.abs(z - t.z) > 0.2) s.tube([[t.x - t.hx + 0.06, t.high, z], [t.x - t.hx + 0.06, 2.1, z]], 0.009, BRASS, 5); } s.box([t.x - t.hx, 2.1, t.z - t.hz - 0.04], [t.x + t.hx, 2.2, t.z + t.hz + 0.04], RED, { bevel: 0.02 });
  // One lamp hangs in the way from the door to the stair, so whoever is pushed in over the sill stands dark against it; two burn on the walls, one of them over the tickets
  // (between 13 and 22 they would take a line in the wet terrace from the lamps out there: src/districts/red-door/look.ts)
  const L = -5.6; s.tube([[0, high, L], [0, 3.28, L]], 0.012, DARK, 6); s.box([-0.17, 2.86, L - 0.17], [0.17, 3.24, L + 0.17], { scan: 'plain', tint: [1, 0.64, 0.32], glow: 0.7 }, { bevel: 0.05 }); for (const y of [2.82, 3.24]) s.box([-0.2, y, L - 0.2], [0.2, y + 0.05, L + 0.2], BRASS, { bevel: 0.015 });
  s.lamp({ at: [0, 2.7, L], colour: [1, 0.62, 0.32], power: 23, reach: 9, kind: 'lamp' });
  globe(right - 0.12, t.z, 1); s.lamp({ at: [right - 0.6, 2.4, t.z], colour: [1, 0.6, 0.31], power: 12, reach: 8, kind: 'lamp' }); globe(left + 0.12, -2.6, -1); globe(right - 0.12, -8.2, 1); s.lamp({ at: [right - 0.6, 2.3, -8.2], colour: [1, 0.6, 0.31], power: 9, reach: 7, kind: 'lamp' });
  // plays that have been: a row of framed bills on the right wall, and a bench under them
  for (const z of [-5.6, -6.6]) s.box([right - 0.06, 1.35, z - 0.36], [right - 0.02, 2.4, z + 0.36], { scan: 'plain', tint: [0.42, 0.3, 0.17] }, { bevel: 0.01 }); s.box([right - 0.5, 0.42, -6.95], [right - 0.08, 0.48, -5.25], DARK, { bevel: 0.012 }); for (const z of [-6.8, -5.4]) s.box([right - 0.46, 0, z - 0.04], [right - 0.1, 0.42, z + 0.04], DARK);
}
