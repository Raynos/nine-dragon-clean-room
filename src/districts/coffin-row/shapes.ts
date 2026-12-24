// What of Coffin Row stands still: drawn in a worker (src/zone/city/shapes.ts), so that the picture goes on as he comes near.
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import { Green } from '../../look/green/green';
import { line } from '../../look/green/washing';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { HOMES, RISE, STANDS } from './climb';
import { doorway, doorwaySolids, hallSolids, shadeOfHall } from './hall';
import { doorLamps, insides, RAIL_GAP, WARM } from './homes-look';
import { letters, letterSolids } from './letters';
import { INSIDE, lived } from './lived';
import { linings, mouths } from './mouths';
import { kept, keptSolids } from './kept';
import { cells, frame, FULL, hung as hangs, RACKS } from './racks';
import { boardSolids } from './roads';
import { growth, rock } from './rock';
import { stairs } from './stairs';
import { counters, stalls } from './stalls';
import { balconyGuard, frameSolids, guards, railSolids, roads, roofGuard, workLamps } from './way';
import { BAY, on, solidOf } from './where';

/** the railing's body, less the gap */
const rails = (): Solid[] => ([[-2.9, RAIL_GAP.x[0]], [RAIL_GAP.x[1], 2.9]] as const).map((x) => solidOf({ x, y: [RISE, RISE + 1.05], z: [RAIL_GAP.z - .04, RAIL_GAP.z + .04] }));
/** One light to a rack: its homes' small lamps together. On a road it reaches the planks and whoever walks there, higher up only the homes round it */
const COOL = [.7, .87, 1] as const;
const lamps = (): Shape['lamps'] => { const s = new Shape(); for (const r of RACKS) { const lit = cells(r).filter((c) => c.lit);
  // (at the foot of the climb each row has its own small lamp, inside: one before the rack burned its beams yellow and left the beds dark)
  if (FULL.includes(r.id)) { s.at([r.x, r.y, r.z], r.turn, () => { for (const c of cells(r)) if (INSIDE(c)) s.lamp({ at: [c.at[0], c.at[1] + .6, .8], colour: c.row === 2 && r.id === 8 ? COOL : WARM, power: 1.7, reach: 1.7, kind: 'lamp' }); s.lamp({ at: [0, 1.7, 2.1], colour: WARM, power: 2.6, reach: 6, kind: 'lamp' }); }); continue; }
  if (lit.length) s.at([r.x, r.y, r.z], r.turn, () => s.lamp({ at: [0, r.up ? 1.2 : 1.7, 1.8], colour: hash2(r.id, 87) < .14 ? COOL : WARM, power: (r.up ? 2 : 3) + 1.5 * lit.length, reach: r.up ? 5 : 7.5, kind: 'lamp' })); } return s.lamps; };
/** Washing outside the upper road's railing, as high as its hand rail: whoever stands on the lower road has it against the sky. Two iron arms hold each line */
const DRY = [[-99.2, -94.7, 11], [-83.6, -79.4, 12]] as const;
function washing(c: Green, s: Shape): void {
  for (const [z0, z1, seed] of DRY) { const [a, b] = [z1, z0].map((z): [number, number, number] => { const p = on('high', z, 2.62), q = on('high', z, 2.15); s.tube([[q.x, q.y + 1.02, q.z], [p.x, p.y + 1.06, p.z]], .014, { scan: 'plain', tint: [.05, .045, .04], metal: 1, wet: .4 }, 5, true); return [p.x, p.y + 1.05, p.z]; }) as [[number, number, number], [number, number, number]]; line(c, s, a, b, { seed, near: 1, only: 'faded', pegs: 2, sag: .045 }); }
}
export const shapes: Shapes = () => {
  const inner = new Shape(), way = new Shape(), low = new Shape(), high = new Shape();
  inner.at(BAY.at, BAY.turn, () => { insides(inner); doorLamps(inner); }); doorway(way);
  roads(way); workLamps(way); mouths(way); linings(way); stairs(way); stalls(way); kept(way); letters(way); const dries = new Green(); washing(dries, way); for (const r of RACKS) { const into = r.y > 155 ? high : low; into.at([r.x, r.y, r.z], r.turn, () => { hangs(into, r); lived(into, r); frame(into, r, !RACKS.some((q) => q.up === r.up + 1 && Math.hypot(q.x - r.x, q.z - r.z) < 1 && Math.abs(q.y - r.y) < 4)); }); }
  return {
    look: { rock: rock(142.5, 173, -126.5, -49.5), green: growth(), cloth: dries, shapes: { 'coffin-row-homes': inner, 'coffin-row-way': way, 'coffin-row-low': low, 'coffin-row-high': high } },
    prints: [], lamps: [...inner.lamps, ...way.lamps, ...lamps()], solids: [...HOMES.map((h) => solidOf(h.box)), ...STANDS.filter((q) => q.what === 'balcony').map((b) => solidOf(b)), ...doorwaySolids(), ...shadeOfHall()], ground: { solids: [...rails(), ...railSolids(), ...guards(), balconyGuard(), ...frameSolids(), ...roofGuard(), ...boardSolids(), ...counters(), ...keptSolids(), ...letterSolids(), ...doorwaySolids(), ...hallSolids()] },
  };
};
