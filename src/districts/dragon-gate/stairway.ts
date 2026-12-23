// The way down to the Night Market, under the little house beside the gate: a flight of granite steps, tiled walls, and at its foot a red door with the
// market's light in it. The market's name hangs over the head of the stair. The city has its own plain stair there, solid, which goes on down behind the
// tiles: the card leaves its first flight undrawn (`covers`), and his feet stand on it. City metres.
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { CARDS, settledBy } from '../../zone/city/district';
import { FLOOR } from './plan';

/** the flight: its head in the west and its foot in the east (x), its sides (z), and the landing's floor */
const HEAD = 13.6, FOOT = 17.68, SIDE = [89.1, 92.25] as const, LOW = FLOOR - 3, /** the wall with the door */ END = 19.4, MID = 90.7;
const TILE: Paint = { scan: 'tile-white', tint: [.8, .9, .82], wet: .7, grime: .6 }, STEP: Paint = { scan: 'paving-granite', tint: [.86, .8, .72], wet: .85, grime: .45 }, RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .9, grime: .4 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .8, grime: .3 }, PLANK: Paint = { scan: 'wood-planks', tint: [.8, .62, .46], wet: .6, grime: .7 };
const WARM = [1, .62, .3] as const, ROSE = [1, .36, .2] as const;

/** Does the market's hall stand in the city? Then its own open stair comes up here, and of this one only the name, the lanterns and their lamps stay */
export const hallStands = (): boolean => CARDS.some((c) => c.id === 'night-market');

/** The way to Red Door goes over the bridge to The New Tower and along Station Road: a post before the gap in the square's eastern railing says so as long as he may go there, and after the mission
 *  in which the theatre falls that it is shut. Null: the terrace has not been opened yet */
export function redDoor(): 'red-door' | 'closed-collapse' | null { const c = CARDS.find((q) => q.id === 'red-door'); return !c ? null : c.open ? 'red-door' : c.after && settledBy().includes(c.after.mission) ? 'closed-collapse' : null; }
const POST = [30.9, 144.9] as const, TURN = 225;
function signpost(b: Block): void {
  const sign = redDoor(), s = b.walls, [x, z] = POST; if (!sign) return;
  s.box([x - .16, FLOOR, z - .16], [x + .16, FLOOR + .16, z + .16], STEP, { skip: 'y', bevel: .02 }); s.tube([[x, FLOOR + .16, z], [x, FLOOR + 2.72, z]], .045, RED, 8, true); s.tube([[x, FLOOR + 2.72, z], [x, FLOOR + 2.84, z]], .07, GOLD, 8, true);
  b.draw('board', [x - .045, FLOOR + 1.92, z - .045], TURN, { seed: 87, wide: 1.7, high: .62, sign, open: true }); s.lamp({ at: [x - .57, FLOOR + 2.6, z - .57], colour: WARM, power: 16, reach: 4, kind: 'sign' });
  // an arrow of gold straight on, on a plate of its own: the gap is behind the post
  if (sign === 'red-door') s.at([x - .045, FLOOR + 1.3, z - .045], TURN, () => { s.box([-.46, -.24, 0], [.46, .24, .04], RED, { bevel: .015 }); const bar = (ax: number, ay: number, bx: number, by: number): void => s.tube([[ax, ay, .055], [bx, by, .055]], .028, GOLD, 6, true); bar(0, -.17, 0, .17); bar(0, .17, -.13, .03); bar(0, .17, .13, .03); });
}

export function stairway(b: Block): void { if (!hallStands()) flight(b); over(b); signpost(b); }
function flight(b: Block): void {
  const s = b.walls, y = FLOOR, n = 16, go = (FOOT - HEAD) / n, rise = (y - LOW) / n, [z0, z1] = SIDE;
  // (each step's middle lies on the slope he walks on)
  for (let i = 0; i < n; i++) { const x = HEAD + i * go, top = y - rise * (i + .5); s.box([x, top - .4, z0], [x + go + .03, top, z1], STEP, { skip: 'y', bevel: .012 }); }
  s.box([FOOT, LOW - .1, z0], [END, LOW + .015, z1], STEP, { skip: 'y' });
  // its sides, with a red band under the deck and a rail of brass to hold on to
  for (const [z, e] of [[z0, 1], [z1, -1]] as const) { const back = z - e * .12; s.box([HEAD, LOW - .4, Math.min(z, back)], [END, y, Math.max(z, back)], TILE, { skip: 'yY' }); s.box([HEAD, y - .34, z + e * .005 - .01], [END, y - .2, z + e * .005 + .01], RED);
    s.tube([[HEAD + .1, y + .8, z + e * .09], [FOOT, LOW + .9, z + e * .09], [END - .1, LOW + .9, z + e * .09]], .028, GOLD, 7); }
  // over the other half, where the city's stair goes on down: planks
  for (let i = 0; i < 12; i++) s.box([HEAD - .02 + i * .345, y - .07, 85.66], [HEAD + .315 + i * .345, y + .01 + i % 3 * .004, z0 - .12], { ...PLANK, tint: [.8 - i % 4 * .06, .62 - i % 4 * .05, .46] }, { skip: 'y' });
  // the door at its foot: a red frame, gold over it, two leaves standing open and the market's light behind
  s.box([END, LOW - .1, z0], [END + .15, y, z1], TILE, { skip: 'yYX' });
  s.at([END, LOW + .015, MID], 270, () => {
    s.pane({ at: [-1, 0, .025], wide: 2, tall: 2.3, room: 8, lit: 1.7, colour: [1, .46, .2] });
    for (const e of [-1, 1]) { s.box([e * 1.1 - .12, 0, -.05], [e * 1.1 + .12, 2.46, .16], RED, { skip: 'y', bevel: .02 }); s.at([e * 1, 0, .06], e * 68, () => { s.box([e > 0 ? -.82 : 0, 0, -.025], [e > 0 ? 0 : .82, 2.26, .025], RED, { bevel: .01 }); for (let i = 0; i < 5; i++) s.box([(e > 0 ? -.62 : .54), .5 + i * .34, -.035], [(e > 0 ? -.54 : .62), .58 + i * .34, .035], GOLD); }); }
    s.box([-1.4, 2.3, -.05], [1.4, 2.5, .2], RED, { bevel: .02 }); s.box([-1.44, 2.5, -.05], [1.44, 2.56, .24], GOLD);
    s.lamp({ at: [0, 1.7, .7], colour: ROSE, power: 38, reach: 7, kind: 'room' });
  });
  lanterns(s, [END - .45, y - .28, z0 + .2], [END - .45, y - .28, z1 - .2], { seed: 57, count: 2 }); s.lamp({ at: [15.4, y - .5, MID], colour: WARM, power: 34, reach: 6, kind: 'lamp' });
}
/** the market's name over the head of the stair, under a lamp on each side, and lanterns below it */
function over(b: Block): void {
  const s = b.walls, y = FLOOR, [z0, z1] = SIDE;
  b.draw('board', [HEAD - .22, y + 2.95, MID], 270, { seed: 71, wide: 3, high: .8, sign: 'night-market', open: true });
  lanterns(s, [HEAD - .5, y + 2.6, z0 - .05], [HEAD - .5, y + 2.6, z1 + .1], { seed: 58, count: 4 }); for (const z of [z0 + .4, z1 - .4]) s.lamp({ at: [HEAD - .75, y + 3.1, z], colour: WARM, power: 30, reach: 6, kind: 'lamp' });
}
/** solid: what closes the pit to all sides but the flight's head. The slope and the landing are the city's */
export function stairwayStops(): Solid[] {
  const box = (x0: number, x1: number, y0: number, y1: number, za: number, zb: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (za + zb) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (zb - za) / 2 }), low = LOW - 1;
  const post = redDoor() ? [box(POST[0] - .12, POST[0] + .12, FLOOR, FLOOR + 2.8, POST[1] - .12, POST[1] + .12)] : []; if (hallStands()) return post;
  // the planks with the wall under them, the landing's other half, the far side and the door
  return [...post, box(HEAD - .05, END + .2, low, FLOOR, 85.6, SIDE[0]), box(HEAD, END + .2, low, FLOOR, SIDE[1], 92.6), box(END, END + .4, low, FLOOR, 89, 92.6)];
}
