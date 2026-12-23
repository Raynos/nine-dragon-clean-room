// What his line needs at Red Door and the city hasn't got: the small house before the stair tower gets a flat roof at the very height of the city's box, on
// whose top he stands (the street kit draws it lower), and two iron beams brace the houses on both sides of the passage to the lane. His irons: hooks.ts.
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { ALONG, spot } from '../../look/street/where';

/** the small house in the city: the middle of its roof, how it is turned (degrees), half its size */
const HOUSE = { at: [145.464, 197.9, 25.857], turn: 122.71, hx: 1.6755, hz: 3.75 } as const;
/** the low wall round it: how far it stands out, its thickness, how high it is drawn (over the kit's own) and how high it stops him */
const OUT = .09, THICK = .32, EDGE = .66, STOPS = .5, BAND = .5;
/** the beams: metres out from the theatre's wall, from the one house to the other, and their height over the paving; a ring hangs `CHAIN` under each */
export const BEAMS = { q: [-5.5, -12], from: -8.05, to: -1.16, low: 5.6, high: 5.86 } as const, CHAIN = 1.5;
const TAR: Paint = { scan: 'concrete-stained', tint: [.62, .6, .6], wet: .9, grime: .7 }, COPING: Paint = { scan: 'concrete-cast', tint: [.8, .76, .7], wet: .8, grime: .8 }, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .6, grime: .8 };

const { hx, hz } = HOUSE, a = hx + OUT, c = hz + OUT, walls = [[-a, a, -c, -c + THICK], [-a, a, c - THICK, c], [-a, -a + THICK, -c + THICK, c - THICK], [a - THICK, a, -c + THICK, c - THICK]] as const;
export function lowRoof(b: Block): void {
  const s = b.walls;
  s.at([...HOUSE.at], HOUSE.turn, () => {
    s.box([-a, -BAND, -c], [a, 0, c], TAR, { skip: 'Y' }); s.box([-hx, -.02, -hz], [hx, 0, hz], TAR);
    for (const [x0, x1, z0, z1] of walls) { s.box([x0, 0, z0], [x1, EDGE - .08, z1], TAR, { skip: 'yY' }); s.box([x0 - .03, EDGE - .08, z0 - .03], [x1 + .03, EDGE, z1 + .03], COPING); }
    // a lamp on a post in the corner to the terrace, so that one sees from below that there is a roof to go to
    const x = -a + THICK / 2, z = -c + THICK / 2; s.tube([[x, EDGE, z], [x, 2.5, z], [x + .2, 2.72, z + .2], [x + .4, 2.6, z + .4]], .03, IRON, 6); s.tube([[x + .4, 2.42, z + .4], [x + .4, 2.6, z + .4]], .17, { scan: 'metal-green', tint: [.9, 1, .9], grime: .6, wet: .5 }, 10, true);
    s.tube([[x + .4, 2.35, z + .4], [x + .4, 2.43, z + .4]], .055, { scan: 'plain', tint: [1, .76, .44], glow: .9 }, 7, true); s.lamp({ at: [x + .5, 2.2, z + .5], colour: [1, .72, .42], power: 30, reach: 9, kind: 'lamp' });
  });
}
export function beams(b: Block): void {
  const s = b.walls, { q: all, from, to, low, high } = BEAMS;
  s.at(spot(0, 0), ALONG.turn, () => {
    for (const q of all) {
      s.box([from, low, q - .1], [to, low + .03, q + .1], IRON); s.box([from, high - .03, q - .1], [to, high, q + .1], IRON); s.box([from, low, q - .02], [to, high, q + .02], IRON);
      for (const [x, e] of [[from, 1], [to, -1]] as const) s.box([Math.min(x, x + e * .04), low - .16, q - .2], [Math.max(x, x + e * .04), high + .16, q + .2], IRON, { bevel: .01 });
    }
  });
}
export const roofSolids = (): Solid[] => {
  const t = HOUSE.turn * Math.PI / 180, cos = Math.cos(t), sin = Math.sin(t), rot = { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) }, [x, y, z] = HOUSE.at;
  return walls.map(([x0, x1, z0, z1]): Solid => { const u = (x0 + x1) / 2, v = (z0 + z1) / 2; return { tone: 'wall', x: x + u * cos + v * sin, y: y + STOPS / 2, z: z - u * sin + v * cos, hx: (x1 - x0) / 2, hy: STOPS / 2, hz: (z1 - z0) / 2, rot }; });
};
