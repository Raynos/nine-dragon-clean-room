// The shapes of the east stair, for a worker (src/zone/city/shapes.ts): worn concrete, tiles and iron with a lamp over every landing, two ropes of red lanterns down its whole face, a noodle counter.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { streetShapes } from '../../look/street/look';
import { turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { GOLD, RED, WARM } from '../quarter';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { COUNTER } from './counter';
import { FLIGHTS, GOODS, LAMPS, LINES, PLAN, PLATE, POSTS, ROPES, solids } from './plan';
import { LEVELS, on, TO } from './where';

const DARK: Paint = { scan: 'plain', tint: [.03, .022, .018], wet: .3 }, silk = (glow: number): Paint => ({ scan: 'plain', tint: [.8, .022, .012], glow }), WOOD: Paint = { scan: 'wood-dark', tint: [.9, .6, .42], wet: .5, grime: .6 };
/** one red lantern: ribs of paper, brightest where its flame is, with its caps and tassel */
function lantern(s: Shape, [x, y, z]: V3, r: number): void {
  const h = r * 1.7; turned(s, [x, y - h, z], Array.from({ length: 11 }, (_, i) => { const f = i / 10; return [r * (.5 + .5 * Math.sin(f * Math.PI) ** .7) + (i % 2 ? .016 : 0), f * h] as const; }), silk(.1), 12, { paints: Array.from({ length: 11 }, (_, i) => silk((.012 + .06 * Math.sin((i / 10) ** .8 * Math.PI)) * (i % 2 ? 1.25 : .7))) });
  for (const k of [y - h - .03, y - .01]) turned(s, [x, k, z], [[0, 0], [r * .55, 0], [r * .55, .04], [0, .04]], GOLD, 7); s.tube([[x, y - h - .03, z], [x, y - h - .3, z]], .014, RED, 3);
}
/** From the ring road to the market: a lantern every two metres, a great one at every landing, and a light there */
function ropes(s: Shape): void {
  for (const { at: [x, z], from, to } of ROPES) {
    s.tube([[x, from, z], [x, to, z]], .014, DARK, 4); for (let y = from - .4, i = 0; y > to + .6; y -= 2.15, i++) lantern(s, [x, y, z], i % 4 ? .24 : .36);
    for (const y of LEVELS) if (y < from - 1 && y > to) s.lamp({ at: [x + .5, y + 2.4, z], colour: [1, .2, .09], power: 34, reach: 7, kind: 'lamp' });
  }
}
/** the noodle counter: a board on a red front, a pot that steams, bowls, a cloth roof and a lamp over it */
function counter(b: Block): void {
  const s = b.walls, [x, z] = on(COUNTER.level, COUNTER.a, COUNTER.b), y = LEVELS[COUNTER.level]; s.at([x, y, z], TO.west, () => {
    s.box([-1.2, 0, -.33], [1.2, .92, .3], RED, { bevel: .02, skip: 'y' }); s.box([-1.3, .92, -.38], [1.3, 1, .42], WOOD, { bevel: .015 }); for (const q of [-.8, 0, .8]) s.box([q - .32, .2, .3], [q + .32, .74, .32], GOLD);
    turned(s, [-.75, 1, -.05], [[0, 0], [.24, 0], [.27, .2], [.28, .24], [.22, .25], [0, .23]], { scan: 'metal-flaking', tint: [.7, .7, .72], metal: .4, wet: .8 }, 16); for (const [q, r] of [[.1, .1], [.42, .12], [.78, .08], [1.02, .16]] as const) turned(s, [q, 1, r], [[.05, 0], [.1, .05], [.115, .09], [.1, .088], [0, .05]], { scan: 'tile-white', tint: [1, .98, .9], wet: .8 }, 12);
    for (const q of [-1.24, 1.24]) s.box([q - .04, 0, -.36], [q + .04, 2.5, -.28], RED); s.box([-1.4, 2.42, -.42], [1.4, 2.5, .75], RED, { bevel: .02 });
  }); b.at([x, y, z], TO.west, () => { s.lamp({ at: [0, 2.2, .3], colour: WARM, power: 44, reach: 6, kind: 'lamp' }); });
}
export const shapes: Shapes = () => {
  const climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LAMPS) lampOver(climb, [x, y, z], top); ropes(climb); climb.at([...PLATE.at], PLATE.turn, () => { const [w, h, d] = PLATE.size; climb.box([-w / 2, -h / 2, -d / 2], [w / 2, h / 2, d / 2], { scan: 'tile-worn', tint: [1.2, 1.12, 1], wet: .7, grime: .9 }, { bevel: .02 }); });
  const { look, solids: more, lamps, prints } = streetShapes(PLAN, (b) => { counter(b); for (const [l, a, along, turn] of POSTS) { const [x, z] = on(l, a, along); b.walls.at([x, LEVELS[l], z], turn, () => yardLamp(b.walls)); } for (const [i, [a0, b0, a1, b1]] of LINES.entries()) { const [ax, az] = on(3, a0, b0), [bx, bz] = on(3, a1, b1), y = LEVELS[3]; lanterns(b.walls, [ax, y + 4.1, az], [bx, y + 3.5, bz], { seed: 40 + i, count: 7 }); } for (const [part, level, a, along, turn, seed] of GOODS) { const [x, z] = on(level, a, along); b.draw(part, [x, LEVELS[level], z], turn, { seed, ...(part === 'pot' ? { high: .8 } : {}) }); } });
  // (under the lantern lines of the terrace)
  for (const [a, b] of [[.6, -3.4], [3.6, 3], [5.8, -3.6]] as const) { const [x, z] = on(3, a, b); climb.lamp({ at: [x, LEVELS[3] + 3.3, z], colour: [1, .55, .28], power: 85, reach: 8.5, kind: 'lamp' }); }
  look.shapes['the east stairs'] = climb;
  return { look, prints, solids: more, lamps: [...lamps, ...climb.lamps], ground: { solids: [...more.map((q) => ({ ...q, tone: 'wall' as const })), ...solids()] } };
};
