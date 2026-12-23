// The first garden's shapes: all that is drawn and reckoned, without a picture, so that a worker can do it while he is still elsewhere (src/zone/city/shapes.ts).
// The lawn's sheet and the art set's things are in look.ts.
import type { Solid } from '../../core/place';
import { Green } from '../../look/green/green';
import { climber } from '../../look/green/plants';
import { Shape } from '../../look/parts/shape';
import type { Shapes } from '../../zone/city/shapes';
import { redBridge } from './bridge';
import { climb, climbSolids } from './climb';
import { shut } from './gate';
import { bamboo, blades, cloudPine, fallen, flowerbed, hedge } from './plants';
import { BEDS, STOPS } from './puts';
import { footSolids, footbridge } from './foot';
import { lastLawn, lastSolids } from './last';
import { guards } from './rails';
import { RAILS, UPPER, WALLS, edges, floor, gate, stairs, stoneLantern, sweptRoof, teaHouse } from './stone';
import { WHET_STOPS, whet } from './whet';
import { BRIDGE, CLOUDS, END, FLOORS, GATE, HEDGES, LAWNS, PATH, PIER, Y } from './where';

export const LANTERNS: readonly (readonly [number, number])[] = [[208.9, -121.5], [217.6, -121.6], [225.2, -121.6], [208.7, -141.3], [224.9, -141.6], [209.7, -126.8], [224.1, -126.8]];
interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number }
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Flat => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hy: (y1 - y0) / 2, hz: Math.abs(z1 - z0) / 2 });
/** what of ours one bumps into. The tea house, the stair and the landing's block are the city's own */
export function solidsOf(shut = true): Flat[] {
  const { x, thick, z0, z1, high, r } = GATE, h = thick / 2, out = [box(x - h, x + h, Y, Y + high + 4, z0, BRIDGE.z - r + .3), box(x - h, x + h, Y, Y + high + 4, BRIDGE.z + r - .3, z1), box(x - h, x + h, Y + 3.5, Y + high + 4, z0, z1)]; if (shut) out.push(box(x - .1, x + .1, Y, Y + 4, BRIDGE.z - r, BRIDGE.z + r));
  for (const [a, b] of RAILS) out.push(box(Math.min(a[0], b[0]) - .13, Math.max(a[0], b[0]) + .13, Y, Y + 1.05, Math.min(a[1], b[1]) - .13, Math.max(a[1], b[1]) + .13)); for (const w of WALLS) out.push(box(w.from[0], w.to[0], Y, Y + w.high + 3, w.from[1] - .2, w.to[1] + .2));
  out.push(box(END.x0, END.x1, Y, Y + END.high + 3, END.z0, END.z1));
  for (const { from: a, to: b, y } of UPPER) out.push(box(Math.min(a[0], b[0]) - .13, Math.max(a[0], b[0]) + .13, y, y + 1.05, Math.min(a[1], b[1]) - .13, Math.max(a[1], b[1]) + .13));
  for (const q of HEDGES) out.push(box(Math.min(q.from[0], q.to[0]) - (q.from[0] === q.to[0] ? q.half : 0), Math.max(q.from[0], q.to[0]) + (q.from[0] === q.to[0] ? q.half : 0), Y, Y + q.high, Math.min(q.from[1], q.to[1]) - (q.from[1] === q.to[1] ? q.half : 0), Math.max(q.from[1], q.to[1]) + (q.from[1] === q.to[1] ? q.half : 0)));
  for (const { at, high: tall } of CLOUDS) out.push(box(at[0] - .2, at[0] + .2, Y, Y + tall * .6, at[1] - .2, at[1] + .2)); for (const [lx, lz] of LANTERNS) out.push(box(lx - .2, lx + .2, Y, Y + .9, lz - .2, lz + .2)); for (const [wx, wz, hx, hz, tall] of WHET_STOPS) out.push(box(wx - hx, wx + hx, Y, Y + tall, wz - hz, wz + hz)); return [...out, ...STOPS];
}
const HOUSE = { x0: 236, x1: 246, z0: -152, z1: -140, y: 414.8 } as const;
export function grown(s: Shape): Green {
  const g = new Green(); CLOUDS.forEach((c, i) => { cloudPine(g, s, i + 1, c.at, Y, c.high, c.lean, /* (the landmark in full, the others are seen from further off) */ c.high > 5 ? .85 : .6); }); HEDGES.forEach((h, i) => { hedge(g, s, i + 1, h.from, h.to, Y, h.half, h.high); }); LAWNS.forEach((l, i) => { blades(g, i + 1, l, Y + .01); });
  fallen(g, 1, PATH, Y + .026, 420); BEDS.forEach(([x, z, turn, wide], i) => { flowerbed(g, i + 1, [x, z], Y, turn, wide); });
  // on the shelf behind the garden and beside it, so that the bare rock and the blind backs of the houses there are not seen
  bamboo(g, 1, { x0: 237.2, x1: 241.5, z0: -143, z1: -116 }, 395, 27, 150); bamboo(g, 2, { x0: 207, x1: 227, z0: -114.6, z1: -112.6 }, 395, 24.5, 70); bamboo(g, 3, { x0: 229, x1: 236, z0: -147.6, z1: -145 }, 395, 24, 26);
  // over the top storey of the plain house at the south-east corner, which stands in the view of the hills
  for (const [x, z, t, wide, drop, flowers] of [[235.95, -149.4, -90, 4.4, 3.4, .3], [235.95, -143.6, -90, 5, 2.6, 0], [238.4, -139.95, 0, 4.2, 3, .4], [243.4, -139.95, 0, 4, 2.2, 0]] as const) g.at([x, HOUSE.y, z], t, () => climber(g, { seed: Math.round(90 - z), near: 0, wide, drop, flowers }));
  // over the landing's block, and over the white wall
  g.at([PIER.x0 - .05, Y + 8.9, -120.6], -90, () => climber(g, { seed: 11, near: 0, wide: 2.6, drop: 5.4, flowers: .5 })); g.at([PIER.x0 - .05, Y + 8.9, -118], -90, () => climber(g, { seed: 12, near: 0, wide: 1.9, drop: 3.2 })); g.at([230.2, Y + 8.9, PIER.z0 - .05], 180, () => climber(g, { seed: 13, near: 0, wide: 2.2, drop: 3.4, flowers: .3 }));
  for (const [i, x] of [209.6, 214.8, 220.4, 225.6].entries()) g.at([x, Y + 2.95, -115.98], 180, () => climber(g, { seed: 20 + i, near: 0, wide: 2.4, drop: 1.3 + (i % 2) * .5, flowers: i % 2 ? .45 : 0, out: .4 })); return g;
}
export const shapes: Shapes = () => {
  const s = new Shape(), wet = new Shape(), far = new Shape(), foot = new Shape(), last = new Shape(), up = new Shape(); floor(wet, s); gate(s, shut()); edges(s); teaHouse(s); sweptRoof(far, HOUSE, HOUSE.y + .02, 1.5, [.7, .7, .7, .7]); stairs(s); whet(s); redBridge(far); for (const [x, z] of LANTERNS) stoneLantern(s, x, z); const green = grown(s); footbridge(foot, green); lastLawn(last, wet, green); climb(up, green); const solids = solidsOf(shut());
  return { look: { shapes: { 'cloud-gardens': s, 'red-bridge': far, footbridge: foot, 'last-lawn': last, 'gardeners-stair': up }, wet, green }, lamps: [...s.lamps, ...far.lamps, ...foot.lamps, ...last.lamps, ...up.lamps], prints: [], solids: solids.filter((q) => q.hy > .8 && q.hx * q.hz > .1), ground: { solids: [...solids.map((q): Solid => ({ ...q, tone: 'wall' })), ...FLOORS.map((q): Solid => ({ ...box(q.x0, q.x1, Y - .58, Y, q.z0, q.z1), tone: 'floor' })), ...guards(), ...footSolids(), ...lastSolids(), ...climbSolids()] } };
};
