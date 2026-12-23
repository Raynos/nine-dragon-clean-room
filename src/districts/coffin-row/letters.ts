// The letter landing on the upper road, beside the head of the climb: 306 letterboxes, 18 to a line and 17 lines high, on a board before the rock. One for each bed of the row,
// 288 of them; the top line's homes the company has emptied, so there is no name on those and no post in them. And four small rows of boxes along the postman's round, on the railing. (The story: He Never Used to Write.)
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { cells, MOVED, RACKS } from './racks';
import { on, type Road } from './where';

export const BEDS = RACKS.reduce((n, r) => n + cells(r).length, MOVED), ACROSS = 18, UP = 17, BOXES = ACROSS * UP;
/** whose homes are gone */
const gone = (i: number): boolean => i < BOXES - BEDS;
const W = .15, H = .128, FOOT = .32, WARM = [1, .78, .5] as const;
/** the middle of the board's foot */
export const BOARD = { road: 'high' as Road, z: -84.4, away: -1.78, turn: 87 };
/** rows on the railing, one near each stop of the round: two lines of five, slots at hand height, towards the road */
export const ROWS: readonly { road: Road; z: number }[] = [{ road: 'high', z: -97.6 }, { road: 'high', z: -114 }, { road: 'low', z: -112.4 }, { road: 'low', z: -84.4 }];
const TINS: readonly (readonly [number, number, number])[] = [[.52, .2, .15], [.2, .36, .34], [.24, .31, .46], [.55, .44, .2], [.42, .4, .36], [.3, .38, .22], [.6, .55, .45]];
const WOOD: Paint = { scan: 'wood-dark', tint: [1.7, 1.3, .95], wet: .15, grime: .4 }, DARK: Paint = { scan: 'plain', tint: [.03, .025, .02], wet: 0, grime: .2 }, IRON: Paint = { scan: 'metal-sheet', tint: [.45, .42, .4], wet: .4, grime: .5 };
const plain = (tint: readonly [number, number, number], grime = .5): Paint => ({ scan: 'plain', tint, wet: .1, grime }), PAPER = [plain([.62, .56, .44], .3), plain([.42, .56, .72], .15), plain([.78, .62, .5], .15)];

/** one box, its front at z: a lid, a slot, now and then a letter that does not go in */
function box(s: Shape, x: number, y: number, z: number, n: number, empty = false): void {
  const w = W / 2 - .006, h = H - .012, tint = TINS[Math.floor(hash2(n, 3) * TINS.length)]!, k = .34 + .3 * hash2(n, 5);
  s.box([x - w, y, z - .12], [x + w, y + h, z], plain([tint[0] * k, tint[1] * k, tint[2] * k])); s.quad([x - w * .7, y + h * .62, z + .002], [x + w * .7, y + h * .62, z + .002], [x + w * .7, y + h * .8, z + .002], [x - w * .7, y + h * .8, z + .002], DARK);
  if (empty) return;
  // (a bit of paper with a name under the slot)
  s.quad([x - w * .45, y + h * .16, z + .003], [x + w * .45, y + h * .16, z + .003], [x + w * .45, y + h * .42, z + .003], [x - w * .45, y + h * .42, z + .003], PAPER[0]!);
  if (hash2(n, 7) < .24) { const a = .02 * (hash2(n, 9) - .5), out = .03 + .05 * hash2(n, 11); s.box([x - w * .6, y + h * .67 + a * .2, z - .02], [x + w * .6, y + h * .73 + a * .2, z + out], PAPER[Math.floor(hash2(n, 13) * 3)]!); }
}
export function letters(s: Shape): void {
  const { x, y, z } = on(BOARD.road, BOARD.z, BOARD.away), half = ACROSS * W / 2, top = FOOT + UP * H;
  s.at([x, y, z], BOARD.turn, () => {
    for (let i = 0; i < BOXES; i++) box(s, -half + W * (i % ACROSS + .5), top - H * (Math.floor(i / ACROSS) + 1), .06, i, gone(i));
    s.box([-half - .05, FOOT - .03, -.12], [half + .05, top + .04, -.07], WOOD); for (const a of [-half - .09, half + .01]) s.box([a, 0, -.12], [a + .08, top + .26, .07], WOOD, { bevel: .01 });
    // a little roof of tin over it, a lamp under that, and a bench below for whoever waits for the post
    const back: V3 = [-half - .2, top + .42, -.3], front: V3 = [-half - .2, top + .24, .5]; s.quad(front, [half + .2, front[1], front[2]], [half + .2, back[1], back[2]], back, IRON); s.quad(back, [half + .2, back[1], back[2]], [half + .2, front[1], front[2]], front, IRON);
    s.tube([[0, top + .3, .3], [0, top + .1, .3]], .01, IRON, 5); s.tube([[0, top + .16, .3], [0, top + .06, .3]], .09, IRON, 9); s.box([-.035, top + .02, .265], [.035, top + .09, .335], plain(WARM, 0), { bevel: .02 }); s.lamp({ at: [0, top - .1, .75], colour: WARM, power: 13, reach: 6, kind: 'lamp' });
  });
  ROWS.forEach((r, k) => { const p = on(r.road, r.z, 2.16); s.at([p.x, p.y, p.z], BOARD.turn + 180, () => { s.box([-.44, .98, -.1], [.44, 1.36, -.06], WOOD); for (let i = 0; i < 10; i++) box(s, -.3 + W * (i % 5), 1.02 + H * Math.floor(i / 5) * 1.15, .05, 400 + k * 10 + i); }); });
}
/** the board stops whoever walks against it */
export const letterSolids = (): Solid[] => { const { x, y, z } = on(BOARD.road, BOARD.z, BOARD.away), a = BOARD.turn * Math.PI / 360; return [{ x, y: y + 1.3, z, hx: ACROSS * W / 2 + .09, hy: 1.3, hz: .13, tone: 'wall', rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }]; };
