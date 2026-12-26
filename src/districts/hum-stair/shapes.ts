// The shapes of the way from Station Road down to Hum Street, for a worker (src/zone/city/shapes.ts): the ring road's paving between a wall and the drop, the public stair in worn
// concrete, tiles and iron with a lamp over every landing, and the iron steps up to Hum Street.
import type { Solid } from '../../core/place';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import { painted } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { CURB, HAND, pave, RIM, terrace, yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { walls, wallSolids } from '../station-road/walls';
import { BACK, climbSolids, EDGE, EDGES, FLIGHTS, HUM, KERB, LAMPS, LANDINGS, LONG, LOW, on, PLAN, treads, WALLS } from './plan';

const PLATE: Paint = { scan: 'metal-sheet', tint: [.9, .92, .88], metal: .25, wet: .55, grime: .7 }, FRAME = painted([.05, .13, .1], { wet: .7, grime: .8 }), NOSE = painted([.42, .27, .03], { wet: .5 });
const TILE: Paint = { scan: 'tile-worn', tint: [1.2, 1.12, 1], wet: .7, grime: .9 };
/** treads of ribbed plate between two strings, on brackets from the rock's side */
function iron(s: Shape): void {
  const { x0, x1, out, y, z0, z1, foot } = HUM; s.box([x0, y - .06, z0], [out, y, z1], PLATE, { bevel: .01 }); for (const z of [z0 + .05, z1 - .05]) s.box([x0, y - .2, z - .04], [out, y - .06, z + .04], FRAME);
  for (const q of treads()) { s.box([x0 + .06, q.y - .045, q.z0 - .02], [x1 - .06, q.y, q.z1], PLATE); s.box([x0 + .06, q.y, q.z1 - .035], [x1 - .06, q.y + .004, q.z1], NOSE, { skip: 'y' }); }
  for (const x of [x0 + .03, x1 - .03]) for (const k of [-.07, 0, .07]) s.tube([[x, y - .12 + k, z1], [x, LOW - .02 + Math.max(0, k), foot]], .04, FRAME, 5);
  for (const z of [-115.7, -113.3]) { const up = z < z1 ? y : y - (y - LOW) * (z - z1) / (foot - z1); s.tube([[x0, up - .2, z], [x1 + 1.4, up - 1.9, z]], .05, FRAME, 6); s.tube([[x0, up - .18, z], [x1 + 1.4, up - .18, z]], .05, FRAME, 6); }
}
const PIPE = painted([.32, .13, .07], { wet: .7, grime: .9 }), BOX = painted([.2, .27, .24], { wet: .6, grime: .9 }), BLIND: Paint = { scan: 'metal-sheet', tint: [.42, .55, .5], metal: .2, wet: .5, grime: .9 };
/** the homes' wall beside the lowest street, from z -109.6 to -103.9 (its face at `face`): rain pipes, meters with their wires, two shop blinds pulled down for the night, a gutter and a bulb */
function homes(s: Shape): void {
  const face = (z: number): number => 71.56 + (z + 109.5) * .05, y = LOW;
  for (const z of [-109.5, -106.55, -104.05]) { s.tube([[face(z) - .09, y, z], [face(z) - .09, y + 5.2, z]], .055, PIPE, 7); for (const h of [.5, 2.1, 3.7]) s.box([face(z) - .16, y + h, z - .09], [face(z), y + h + .05, z + .09], PIPE); }
  for (const [a, b] of [[-109.15, -107], [-106.2, -104.45]] as const) {
    const x = Math.min(face(a), face(b)); s.box([x - .1, y, a - .1], [x + .02, y + 2.62, a], FRAME); s.box([x - .1, y, b], [x + .02, y + 2.62, b + .1], FRAME); s.box([x - .34, y + 2.4, a - .1], [x + .02, y + 2.72, b + .1], BLIND, { bevel: .03 });
    for (let k = 0; k < 20; k++) s.box([x - .055 - (k % 2) * .018, y + .02 + k * .12, a], [x, y + .02 + (k + 1) * .12, b], BLIND, { skip: 'z' });
    s.box([x - .11, y + .02, a], [x, y + .1, b], FRAME); s.box([x - .12, y + .3, (a + b) / 2 - .12], [x - .05, y + .36, (a + b) / 2 + .12], FRAME);
  }
  for (const [z, h] of [[-106.78, 1.35], [-106.78, 1.85], [-104.27, 1.5]] as const) { s.box([face(z) - .2, y + h, z - .15], [face(z), y + h + .4, z + .15], BOX, { bevel: .015 }); s.tube([[face(z) - .05, y + h + .4, z], [face(z) - .04, y + 3.1, z + .04]], .014, FRAME, 4); }
  s.tube([[face(-109.6) - .05, y + 3.12, -109.6], [face(-106.5) - .06, y + 3.06, -106.5], [face(-104) - .05, y + 3.12, -104]], .02, FRAME, 5);
  lampOver(s, [face(-106.6) - .75, y, -106.6], y + 3.35); s.tube([[face(-106.6) - .75, y + 3.35, -106.6], [face(-106.6), y + 3.45, -106.6]], .02, FRAME, 5);
}
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); iron(climb); homes(climb); for (const [x, y, z, top] of LANDINGS) lampOver(climb, [x, y, z], top); lampOver(climb, [70.7, HUM.y, -115.75], HUM.y + 3.1);
  const { look, solids, lamps, prints } = streetShapes(PLAN, ({ walls: s }) => {
    EDGES.kerb(s); walls(s, WALLS); s.sweep(CURB, Array.from({ length: 14 }, (_, i): V3 => on(LONG * i / 13, EDGE).at), RIM);
    for (const a of LAMPS) { const { at, turn } = on(a, KERB + .55, HAND); s.at(at, turn, () => yardLamp(s)); }
  });
  for (const l of lamps) if (l.kind !== 'lamp') l.power *= .38;
  pave(look.wet, { on, LONG }, EDGE, KERB); const back: Solid[] = terrace(look.wet, look.shapes[PLAN.id]!, { on, LONG }, KERB, BACK);
  // the stair's head: tiles over the bare slab, from the road to its roof house
  const [x0, x1, z0, z1, y] = [71.6, 84.3, -110.3, -104.35, 250.015]; look.wet.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], TILE, { uv: [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]] });
  look.shapes['the stair to Hum Street'] = climb;
  return { look, prints, solids, lamps: [...lamps, ...climb.lamps], ground: { solids: [...back, ...solids.map((q) => ({ ...q, tone: 'wall' as const })), ...EDGES.solids(), ...wallSolids(WALLS), ...climbSolids()] } };
};
