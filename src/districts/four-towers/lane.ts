// The servants' side. A garden wall closes the gap between the first two towers, with a climber over it and one small green door that stands ajar; behind it is the
// lane where a hundred and forty people work: pipes, sheets on lines, crates, a hatch out of the kitchen. Nothing here can be seen from the road but the door.
import type { Block } from '../../look/kit/block';
import type { Shape } from '../../look/parts/shape';
import { HOIST } from '../mill-roofs/plan';
import { DICE, DOOR, HATCH, LANE, LIFT, ROCK } from './plan';
import { shop } from './shop';
import { BRONZE, BULB, COVE, DOORGREEN, PALE, PLASTER, TILES, WALL, WARM, YARD, shaded } from './stone';

const { x0, x1, z0, z1, high } = LANE;
export function laneFloor(wet: Shape): void { for (let x = x0 - .3; x < x1; x += 2.2) wet.quad([x, ROCK + .016, z1], [Math.min(x1, x + 2.2), ROCK + .016, z1], [Math.min(x1, x + 2.2), ROCK + .016, z0], [x, ROCK + .016, z0], { ...YARD, wet: Math.round(x) % 3 ? .45 : .9 }, { u0: x, v0: 0 }); }

/** to the road it is fine render that has seen rain, over a foot of pale stone; smooth and bare it was one flat brown sheet as large as the picture */
const RENDER = { scan: 'concrete-plain', tint: [.98, .88, .72], wet: .3, grime: .38 } as const;
/** the wall to the road: smooth on that side, bare brickwork on this one */
function gardenWall(s: Shape): void {
  const { x, z, wide, high: h } = DOOR, a = z - wide / 2, b = z + wide / 2, far = x + .3, y = ROCK;
  for (const [c, d] of [[z0 - .3, a], [b, z1 + .3]] as const) { s.box([x, y, c], [far, y + high, d], RENDER, { skip: 'y' }); /* (its foot, the course over the door, and joints between slabs as wide as a man is tall) */ s.box([x - .04, y, c], [x, y + .56, d], PALE, { skip: 'yX', bevel: .012 }); s.box([x - .03, y + h + .2, c], [x, y + h + .32, d], PALE, { skip: 'X', bevel: .01 }); } s.box([x, y + h, a], [far, y + high, b], RENDER); s.box([x - .03, y + h + .2, a], [x, y + h + .32, b], PALE, { skip: 'zZX' }); /* the stone round the door */ for (const [c, d] of [[a - .24, a - .04], [b + .04, b + .24]] as const) s.box([x - .05, y, c], [x, y + h + .2, d], PALE, { skip: 'yX', bevel: .012 }); s.box([x - .05, y + h, a - .24], [x, y + h + .2, b + .24], PALE, { skip: 'X', bevel: .012 });
  /* a line of light under the course, as the towers have it, and what it throws on the door */ s.box([x - .028, y + h + .18, a - .9], [x - .006, y + h + .2, b + .9], { ...COVE, glow: .35 }); s.lamp({ at: [x - .5, y + h + .1, z], colour: WARM, power: 13, reach: 5, kind: 'lamp' }); s.box([x - .06, y + high, z0 - .3], [far + .06, y + high + .12, z1 + .3], WALL, { bevel: .02 });
  for (const q of [a, b]) s.box([x - .02, y, q - .04], [far + .02, y + h, q + .04], DOORGREEN, { skip: 'y' }); s.box([x - .02, y + h - .06, a], [far + .02, y + h, b], DOORGREEN);
  // the leaf stands open, against the wall inside; a brass plate for the hand
  s.at([far + .02, y, a + .02], -8, () => { s.box([0, .03, -.045], [wide - .08, h - .08, 0], DOORGREEN, { bevel: .008 }); s.box([wide - .3, .95, 0], [wide - .18, 1.25, .008], BRONZE); });
}
export function lane(b: Block): void {
  const s = b.walls, y = ROCK; gardenWall(s);
  // its two long walls, tiled as high as a tray is carried
  for (const [z, turn] of [[z1, 180], [z0, 0]] as const) s.at([(x0 + x1) / 2, y, z], turn, () => {
    const l = (x1 - x0) / 2, hole = z === z0 ? HATCH.x - (x0 + x1) / 2 : NaN, part = (a: number, c: number, lo = 0, hi: number = high): void => { if (lo < 1.5) s.box([a, lo, -.14], [c, Math.min(1.5, hi), .02], TILES, { skip: 'zxXy' }); if (hi > 1.5) s.box([a, Math.max(1.5, lo), -.14], [c, hi, 0], PLASTER, { skip: 'zxXy' }); };
    if (Number.isNaN(hole)) part(-l, l); else { part(-l, hole - HATCH.half); part(hole + HATCH.half, l); part(hole - HATCH.half, hole + HATCH.half, 0, HATCH.from); part(hole - HATCH.half, hole + HATCH.half, HATCH.to); }
    s.box([-l, high, -.24], [l, high + .08, .06], WALL, { skip: 'xX' });
  });
  // the lane ends at the cliff: a wall of tiles, and in it the goods lift (its shutter moves: lift.ts)
  s.at([LIFT.x, y, LIFT.z], -90, () => {
    const l = (z1 - z0) / 2 + .02, steel = { scan: 'metal-shutter', tint: [.62, .64, .6], wet: .3, grime: .7 } as const, w: number = LIFT.half, h: number = LIFT.high, back = LIFT.x - x1;
    s.box([-l, 0, -.1], [-w - .12, 1.5, .02], TILES, { skip: 'zxy' }); s.box([w + .12, 0, -.1], [l, 1.5, .02], TILES, { skip: 'zXy' }); s.box([-l, 1.5, -.1], [-w - .12, high, 0], PLASTER, { skip: 'zxy' }); s.box([w + .12, 1.5, -.1], [l, high, 0], PLASTER, { skip: 'zXy' });
    s.box([-w - .12, h, -.1], [w + .12, high, 0], PLASTER, { skip: 'zxX' }); s.box([-l, high, -.24], [l, high + .08, .06], WALL, { skip: 'xX' }); s.box([-l, high + .08, -.2], [l, 9, -.1], PLASTER, { skip: 'zy' });
    for (const e of [-1, 1]) s.box([e * (w + .06) - .06, 0, -.16], [e * (w + .06) + .06, h + .12, .08], DOORGREEN, { skip: 'y', bevel: .01 }); s.box([-w, h, -.16], [w, h + .12, .08], DOORGREEN, { bevel: .01 });
    // the car: sheet steel, a rail all round it at the height of a trolley, a mat of ribbed iron, a plate with two buttons
    for (const e of [-1, 1]) { s.quad([e * w, 0, e > 0 ? back : -.16], [e * w, 0, e > 0 ? -.16 : back], [e * w, h, e > 0 ? -.16 : back], [e * w, h, e > 0 ? back : -.16], steel); s.box([Math.min(e * w, e * (w - .05)), .86, back + .05], [Math.max(e * w, e * (w - .05)), .98, -.2], DOORGREEN, { bevel: .01 }); }
    s.quad([-w, 0, back], [w, 0, back], [w, h, back], [-w, h, back], steel); s.box([-w, .86, back], [w, .98, back + .05], DOORGREEN, { skip: 'zxX' }); s.quad([-w, h, back], [w, h, back], [w, h, -.16], [-w, h, -.16], steel); s.quad([-w, .03, -.1], [w, .03, -.1], [w, .03, back], [-w, .03, back], { scan: 'metal-flaking', tint: [.3, .3, .29], wet: .4, grime: .6 });
    s.box([-.2, h - .06, back / 2 - .3], [.2, h - .01, back / 2 + .3], { ...COVE, glow: .5 }); s.lamp({ at: [0, h - .3, back / 2], colour: BULB, power: 24, reach: 5, kind: 'lamp' }); s.box([w - .04, 1.15, -.62], [w, 1.5, -.42], { scan: 'plain', tint: [.42, .43, .44], metal: 1, wet: .5, grime: .4 }); for (const q of [1.22, 1.36]) s.box([w - .05, q, -.55], [w - .04, q + .06, -.49], { ...COVE, glow: .3 });
    // the two that call it, and over the shutter the lamp that says where it is: upstairs, as ever
    s.box([w + .2, 1.05, .02], [w + .36, 1.36, .05], { scan: 'plain', tint: [.42, .43, .44], metal: 1, wet: .5, grime: .4 }, { bevel: .006 }); for (const q of [1.13, 1.25]) s.box([w + .255, q, .05], [w + .305, q + .05, .06], { ...COVE, glow: .15 }); s.box([-.16, h + .2, 0], [.16, h + .34, .05], { ...DOORGREEN }); s.box([.04, h + .23, .05], [.13, h + .31, .056], { ...COVE, glow: .5 });
    s.lamp({ at: [0, h + .1, .7], colour: BULB, power: 22, reach: 6, kind: 'lamp' });
  });
  // the kitchen's hatch: a counter of steel, light and steam behind it, a tin roof over it
  s.at([HATCH.x, y, z0], 0, () => { const h = HATCH.half; s.box([-h - .05, HATCH.from - .05, -.5], [h + .05, HATCH.from, .34], { scan: 'plain', tint: [.42, .43, .44], metal: 1, wet: .5, grime: .4 }, { bevel: .01 }); s.quad([-h - .4, .6, -1.6], [h + .4, .6, -1.6], [h + .4, HATCH.to + .3, -1.6], [-h - .4, HATCH.to + .3, -1.6], { ...TILES, glow: .012 }); for (const e of [-1, 1]) s.box([e * (h + .3) - .1, .6, -1.6], [e * (h + .3) + .1, HATCH.to + .3, -.14], TILES, { skip: 'zZy' }); for (let i = 0; i < 6; i++) s.box([-h + .2 + i * .42, HATCH.from + .62, -1.58], [-h + .5 + i * .42, HATCH.from + .8, -1.42], { scan: 'plain', tint: [.7, .7, .66], wet: .9 }); s.lamp({ at: [0, 1.95, -.5], colour: BULB, power: 30, reach: 6, kind: 'room' }); s.lamp({ at: [0, 2.3, .6], colour: BULB, power: 30, reach: 7, kind: 'lamp' }); });
  b.draw('roof', [HATCH.x, y + 2.6, z0 + .02], 0, { seed: 4, wide: 3 });
  // the water carriers' hoist: a door of bars, the shaft behind it, its two ropes up the wall, a jar that waits, and a lamp (../mill-roofs/hoist.ts)
  s.at([HOIST.lane, y, z0], 0, () => { const RED = { scan: 'metal-flaking', tint: [1.9, .34, .18], wet: .5, grime: .45 } as const; s.quad([-.7, 0, .012], [.7, 0, .012], [.7, 2.3, .012], [-.7, 2.3, .012], { scan: 'plain', tint: [.012, .011, .012], wet: .1 }); for (const e of [-1, 1]) { s.box([e * .72 - .07, 0, 0], [e * .72 + .07, 2.45, .13], RED, { bevel: .015 }); s.tube([[e * .3, 2.4, .1], [e * .3, high + .6, .1]], .018, { scan: 'plain', tint: [.3, .24, .15], grime: .5 }, 5); } for (const h of [.06, 1.15, 2.38]) s.box([-.72, h - .05, .02], [.72, h + .05, .11], RED, { bevel: .012 }); for (let i = 1; i < 9; i++) s.tube([[-.72 + i * .16, .05, .07], [-.72 + i * .16, 2.35, .07]], .013, RED, 5); s.lamp({ at: [0, 2.75, .45], colour: BULB, power: 20, reach: 5, kind: 'lamp' }); s.box([-.05, 2.68, .02], [.05, 2.78, .5], DOORGREEN, {}); });
  // pipes up the walls, and what is delivered in the morning
  for (const [x, seed] of [[139.4, 3], [146.6, 8], [155.2, 5], [160.4, 12]] as const) b.draw('pipes', [x, y + .1, z0 + .03], 0, { seed, high: 8.5 });
  for (const [x, seed] of [[141.6, 6], [150.6, 9], [157.6, 2]] as const) b.draw('pipes', [x, y + .1, z1 - .03], 180, { seed, high: 8.8 });
  for (const [x, z, part, seed] of [[138.3, z1 - .35, 'crates', 4], [139.1, z1 - .35, 'crates', 7], [153.4, z0 + .35, 'gas', 2], [153.8, z0 + .35, 'gas', 5]] as const) b.draw(part, [x, y, z], seed * 7 % 11 - 5, { seed });
  // by the wall a crate with a bowl on it, for dice (the carts of linen opposite are the art set's: things.ts)
  const linen = { scan: 'plain', tint: [.66, .64, .58], wet: .05, grime: .15 } as const;
  s.box([DICE.x - .22, y, DICE.z - .22], [DICE.x + .22, y + .62, DICE.z + .22], { scan: 'plain', tint: [.26, .17, .09], wet: .1, grime: .6 }, { skip: 'y' }); s.box([DICE.x - .12, y + .62, DICE.z - .1], [DICE.x + .1, y + .68, DICE.z + .12], TILES, { skip: 'y' }); for (const [a, c] of [[-.04, .02], [.03, -.03]] as const) s.box([DICE.x + a, y + .68, DICE.z + c], [DICE.x + a + .025, y + .705, DICE.z + c + .025], linen, { skip: 'y' });
  shop(s);
  // the houses' linen, on lines from wall to wall, one behind the other
  [138.6, 142.2, 146.4, 151.8, 154.6, 158.2].forEach((x, i) => b.draw('line', [x, /* (over the lens, which rises between the walls in a fight) */ y + 6.8 + (i % 3) * .9, z0 + .1], -90, { seed: 21 + i * 4, to: [z1 - z0 - .2, .15, 0] }));
  // bare bulbs on iron arms
  for (const x of [137.6, 144.2, 155.8, 159.9]) s.at([x, y, z1], 180, () => { s.tube([[0, 2.75, 0], [0, 2.9, .3], [0, 2.8, .45]], .014, DOORGREEN, 6); s.box([-.035, 2.68, .415], [.035, 2.78, .485], { ...COVE, glow: .6 }); /* (the second hangs between the hatch's lamps and the one that sells, who has her own) */ if (x !== 144.2) s.lamp({ at: [0, 2.65, .5], colour: BULB, power: 26, reach: 7, kind: 'lamp' }); });
  // what grows over the wall to the road
  shaded(b.leaves, () => { b.draw('climber', [DOOR.x, y + high + .1, z1 - .55], -90, { seed: 7, wide: 1.5, high: 2.4 }); b.draw('climber', [DOOR.x, y + high + .1, z0 + .55], -90, { seed: 10, wide: 1.7, high: 1.1 }); });
}
