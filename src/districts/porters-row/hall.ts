// The road's hall in the cliff south of the first street, where loads come in from the valley: two piers, a long lit board, a room of shutters and
// stacks. And the doorway on the other side, over the stair down to the Night Market. Drawn in the city's own metres.
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { dye, p } from '../../look/things/make';
import { lamp, load, roofBoard, sacks } from '../west-market/made';
import { ROAD, SHELF } from '../west-market/where';
import { DOWN, HALL, SLITS } from './plan';

const OIL: Paint = p('concrete-stained', [.2, .42, .34], { grime: .7, wet: .5 }), PIER: Paint = p('concrete-stained', [.95, .88, .8], { grime: .8, wet: .3 }), TILE: Paint = p('tile-white', [.42, .47, .4], { grime: .95, wet: .4 }), IRON: Paint = p('metal-flaking', [.55, .5, .47], { grime: .8, wet: .3 }), RED: Paint = p('wood-planks', [.95, .13, .08], { grime: .5, wet: .4 }), TIN: Paint = p('roof-tin', [.62, .72, .66], { grime: .8 }), FLOOR: Paint = { scan: 'concrete-stained', tint: [.62, .58, .52], wet: .6, grime: .8 };
export function hall(b: Block): void {
  const s = b.walls, { z, half, front, back, roof } = HALL, y = SHELF, H = roof - SHELF, top = 262.6;
  // floor, piers with an iron foot, the wall over them, sides, ceiling and back
  for (let x = back; x < -227.6; x += 2.4) for (let w = -half; w < half; w += 3) s.quad([x, y + .03, z + w + 3], [Math.min(-227.4, x + 2.4), y + .03, z + w + 3], [Math.min(-227.4, x + 2.4), y + .03, z + w], [x, y + .03, z + w], FLOOR, { u0: x, v0: w });
  for (const k of [-1, 1]) { s.box([front - 3.3, y, z + k * 6.7 - .75], [front, roof + .5, z + k * 6.7 + .75], PIER, { bevel: .05 }); s.box([front - 3.36, y, z + k * 6.7 - .81], [front + .06, y + 1.1, z + k * 6.7 + .81], IRON, { bevel: .03 }); s.box([back, y, z + k * (half + .1) - .1], [front - 3.2, roof, z + k * (half + .1) + .1], TILE); }
  s.box([front - 3.3, roof + .5, z - 7.45], [front, top, z + 7.45], PIER, { bevel: .05 }); s.box([back, roof - .12, z - half], [front - 3.2, roof, z + half], PIER); s.box([back - .1, y, z - half], [back, roof, z + half], TILE);
  for (let i = 0; i < 4; i++) { s.box([front - 6.2 + i * 1.9, roof - .5, z - half], [front - 6 + i * 1.9, roof - .12, z + half], IRON); }
  // three shutters in the back wall, one half up
  for (const k of [-1, 0, 1]) b.at([back + .34, y + .03, z + k * 3.7], 90, () => { b.draw('shutter', [0, 0, 0], 0, { seed: 31 + k, wide: 3.1, high: 3.4 }); s.box([-1.75, 3.4, -.34], [1.75, 3.85, .16], IRON, { bevel: .02 }); for (const e of [-1.7, 1.7]) s.box([e - .15, 0, -.34], [e + .15, 3.4, .1], IRON, { bevel: .02 }); });
  // the walls in two colours: oil paint to breast height, as in every hall of this kind
  for (const k of [-1, 1]) { s.box([back + .02, y, z + k * (half - .03) - .03], [front - 3.3, y + 1.35, z + k * (half - .03) + .03], OIL); s.box([back + .02, y + 1.35, z + k * (half - .05) - .05], [front - 3.3, y + 1.43, z + k * (half - .05) + .05], IRON); }
  s.box([back + .01, y, z - half], [back + .05, y + 1.35, z + half], OIL)
  // a gallery over the shutters, where the dry goods are kept, and the ladder up to it
  s.box([back, y + 4.1, z - half], [back + 2.5, y + 4.24, z + half], { scan: 'wood-planks', tint: [.8, .62, .46], wet: .2, grime: .7 }); s.box([back + 2.4, y + 3.85, z - half], [back + 2.6, y + 4.26, z + half], IRON, { bevel: .02 });
  for (const e of [-3.7, -1.85, 1.85, 3.7]) s.tube([[back + 2.45, y + 4.2, z + e], [back + 2.45, roof - .1, z + e]], .05, IRON, 6);
  for (const h of [.5, 1]) s.tube([[back + 2.45, y + 4.2 + h, z - half], [back + 2.45, y + 4.2 + h, z + half]], .028, IRON, 5);
  for (const e of [4.75, 5.25]) s.tube([[back + 2.7, y + .03, z + e], [back + 2.62, y + 5.2, z + e]], .03, IRON, 5); for (let h = .35; h < 4.3; h += .33) s.tube([[back + 2.69, y + h, z + 4.75], [back + 2.69, y + h, z + 5.25]], .018, IRON, 4);
  for (const [e, wide, high] of [[-4.6, 3, 5], [-2.2, 3, 7], [.4, 4, 4], [3.1, 3, 6]] as const) b.at([back + .75, y + 4.24, z + e], 90, () => sacks(b, { wide, high, seed: Math.round(e * 10 + 700) }));
  for (const [e, what] of [[-3.3, 'bale'], [-1, 'basket'], [1.9, 'bale'], [4.6, 'basket']] as const) load(b, what, [back + 1.6, y + 4.24, z + e], e * 40, Math.round(e * 7 + 90));
  // light before it: a lamp on each pier, down on whoever loads
  for (const k of [-1, 1]) { const at: V3 = [front + 1.1, y + 5.2, z + k * 6.7]; s.tube([[front, y + 5.5, at[2]], [front + .7, y + 5.62, at[2]], [at[0], y + 5.4, at[2]]], .03, IRON, 6); s.tube([[at[0], at[1], at[2]], [at[0], at[1] + .24, at[2]]], .24, p('metal-green', [.9, 1, .9], { grime: .5 }), 12, true); s.lamp({ at: [at[0], at[1] - .25, at[2]], colour: [1, .72, .42], power: 120, reach: 15, kind: 'lamp' }); }
  // what this hall is: freight. And lamps on arms from the wall over the way in
  b.at([front + .02, roof - .1, z], 90, () => roofBoard(b, 'freight', 7.4, 1.9, 77));
  for (const k of [-1, 0, 1]) { const at: V3 = [front - 4.6, roof - 1.6, z + k * 3.6]; s.tube([[at[0], roof - .12, at[2]], [at[0], at[1] + .2, at[2]]], .012, IRON, 4); s.tube([[at[0], at[1], at[2]], [at[0], at[1] + .22, at[2]]], .24, p('metal-green', [.9, 1, .9], { grime: .5 }), 12, true); s.tube([[at[0], at[1] - .03, at[2]], [at[0], at[1], at[2]]], .1, { scan: 'plain', tint: [1, .8, .5], glow: .9 }, 10, true); s.lamp({ at: [at[0], at[1] - .3, at[2]], colour: [1, .76, .46], power: 62, reach: 12, kind: 'lamp' }); }
  // today's loads, along both walls and beside the piers
  for (const [x, w, wide, high, turn] of [[-247.6, 4.9, 3, 7, 180], [-245, 4.9, 2, 5, 180], [-247.4, -4.9, 3, 6, 0], [-244.6, -4.9, 2, 4, 0], [-236.8, -6.9, 3, 5, 0], [-235.6, 6.6, 3, 6, 180]] as const) b.at([x, y + .03, z + w], turn, () => sacks(b, { wide, high, seed: Math.round(-x * 10) }));
  for (const [x, w, what] of [[-242.4, 4.6, 'bale'], [-241.6, 4.9, 'bale'], [-242, 4.7, 'basket'], [-233.2, 6, 'basket'], [-232.6, 6.4, 'basket'], [-234, -6.2, 'bale'], [-233.1, -6.4, 'bale'], [-233.6, -5.5, 'basket'], [-243.4, .4, 'bale'], [-242.6, .5, 'bale'], [-243, .45, 'sack']] as const) load(b, what, [x, y + (what === 'sack' ? .44 : .03), z + w], x * 37, Math.round(-x * 7));
}
/** over the stair down: a red frame with a tin roof, two lanterns and a board */
export function doorDown(b: Block): void {
  const s = b.walls, { x, z, wide, high } = DOWN, W = wide / 2 + .15;
  b.at([x - .5, ROAD, z], -90, () => {
    for (const k of [-W, W]) { s.box([k - .13, -.1, -.13], [k + .13, high + .3, .13], RED, { bevel: .02 }); s.box([k - .2, -.1, -.2], [k + .2, .35, .2], PIER, { bevel: .03 }); lamp(s, [k * .8, high - .62, .28], .2); }
    s.box([-W - .45, high, -.12], [W + .45, high + .3, .12], RED, { bevel: .02 }); s.quad([-W - .6, high + .32, .95], [W + .6, high + .32, .95], [W + .6, high + .95, -.5], [-W - .6, high + .95, -.5], TIN); s.quad([-W - .6, high + .93, -.5], [W + .6, high + .93, -.5], [W + .6, high + .29, .95], [-W - .6, high + .29, .95], dye(TIN, .6)); for (const k of [-W, 0, W]) s.box([k - .05, high + .28, -.5], [k + .05, high + .36, .9], RED);
    b.draw('board', [0, high + .34, .98], 0, { seed: 5, wide: 2.8, high: .7, open: true, sign: 'carter' }); s.lamp({ at: [0, high - .5, .6], colour: [1, .6, .32], power: 55, reach: 10, kind: 'lamp' });
  });
}
/** what of both stops feet */
export function hallStops(): { at: V3; half: [number, number, number]; turn: number }[] {
  const { z, front, back, half } = HALL, y = SHELF;
  // (walls between the houses, and the rock beside the hall and at the road's end)
  const rock = (x: number, from: number, to: number) => ({ at: [x - .5, y, (from + to) / 2] as V3, half: [.5, 5, (to - from) / 2] as [number, number, number], turn: 0 });
  return [...SLITS.map((q) => ({ at: [q.x, y, q.z] as V3, half: [q.half, 2.8, .2] as [number, number, number], turn: q.turn })), rock(-241.2, 185.6, 192.4), rock(-236.3, 239.4, 251), ...[-1, 1].map((k) => ({ at: [front - 1.65, y, z + k * 6.7] as V3, half: [1.68, 5, .8] as [number, number, number], turn: 0 })), { at: [back, y, z], half: [.15, 4.5, half], turn: 0 }, /* the gallery: one can stand on it */ { at: [back + 1.25, y + 4.1, z], half: [1.25, .07, half], turn: 0 }, ...[[-246.6, 5.2, 2], [-246.4, -5.2, 2], [-236.8, -7.3, 1.2], [-235.6, 7, 1.2]].map(([x, w, l]) => ({ at: [x!, y, z + w!] as V3, half: [l!, .55, .5] as [number, number, number], turn: 0 })), ...[-1, 1].map((k) => ({ at: [DOWN.x - .5, ROAD - .1, DOWN.z + k * (DOWN.wide / 2 + .15)] as V3, half: [.16, 2, .16] as [number, number, number], turn: 0 }))];
}
