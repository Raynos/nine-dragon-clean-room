// A deck of planks that hangs out over the gap beside the second street's topmost terrace, on four ropes from two booms out of the rock: a floor to train on
// under the open sky, with a rack of wooden swords. Nothing of the city is there between 358 and 370 m; the roofs across the gap end at 356.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { edge } from '../../zone/city/edges';
import { lantern, lashing, luck, slack } from './houses';
import { rockAt } from './rock';
import { poles } from './way';

/** its floor: the middle, half of it, and its height (the terrace's own) */
export const DECK = { x: -169.86, z: -137.4, half: 4.2, y: 362.5 } as const;
/** where he steps on to it through the terrace's rail: from z, to z */
export const GATE = [-138.15, -136.65] as const;
/** how far the booms reach out, and where they leave the rock */
const BOOMS = [DECK.z - DECK.half + .3, DECK.z + DECK.half - .3] as const, TIP = DECK.x + DECK.half - .15, ROOT = { x: -178.4, y: 367.6 }, RISE = 3;
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.3 * k, 1.06 * k, .82 * k], wet: .3, grime: .4 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 }, PALE: Paint = { scan: 'wood-dark', tint: [2.5, 2, 1.45], wet: .15, grime: .3 };
const HEMP: Paint = { scan: 'plain', tint: [.4, .285, .15], wet: 0, grime: .55 }, STRAW: Paint = { scan: 'plain', tint: [.52, .4, .17], wet: 0, grime: .45 };
const { x: X, z: Z, half: H, y: Y } = DECK, W = X - H, E = X + H, S = Z - H, N = Z + H;
/** how high a boom is over that x */
const boomAt = (x: number): number => ROOT.y + RISE * (x - ROOT.x) / (TIP - ROOT.x);
/** the terrace beside it: there its own rail stands */
const BESIDE = [-139.9, -134.88] as const;

export function deck(s: Shape): void {
  const n = 28, w = 2 * H / n;
  for (let i = 0; i < n; i++) { const c = luck('deck', i), z = S + i * w; s.box([W, Y - .05, z + .006], [E + (c - .5) * .07, Y + .026 + (c - .5) * .008, z + w - .006], wood(.8 + c * .5), { skip: 'x' }); }
  for (const x of [W + .35, X - 1.35, X + 1.35, E - .35]) s.box([x - .08, Y - .27, S - .1], [x + .08, Y - .05, N + .1], OLD, { bevel: .012 });
  for (const z of BOOMS) s.box([W - .1, Y - .47, z - .1], [E + .16, Y - .27, z + .1], OLD, { bevel: .014 });
  // a boom at each side, a stay to hold it up, and its two ropes: at the outer corner and before the terrace
  for (const [i, z] of BOOMS.entries()) {
    s.tube([[Math.min(ROOT.x, rockAt(ROOT.y, z)) - .2, ROOT.y - .05, z], [X, boomAt(X), z], [TIP + .5, boomAt(TIP + .5), z]], .13, OLD, 9, true);
    s.tube([[rockAt(364.6, z) - .1, 364.6, z], [-174.6, boomAt(-174.6) - .1, z]], .09, OLD, 7, true); lashing(s, [-174.6, boomAt(-174.6) - .2, z], .17, 4);
    s.tube([[TIP - .1, boomAt(TIP) + .1, z], [rockAt(366, z) - .1, 374.4, z]], .03, HEMP, 5);
    for (const [k, x] of [TIP, W + .28].entries()) {
      const top = boomAt(x), laid = Array.from({ length: 9 }, (_, j): V3 => { const t = j / 8; return [x + Math.sin(t * 40) * .008, top + (Y - .4 - top) * t, z + Math.cos(t * 40) * .008]; });
      s.tube(laid, .055, HEMP, 7); lashing(s, [x, top - .12, z], .16, 4); lashing(s, [x, Y - .52, z], .15, 4); lashing(s, [x, Y + 1.02, z], .075, 3, { scan: 'plain', tint: [.33, .05, .034], wet: .05, grime: .3 });
      if (!k) slack(s, [x, top, z], [x + .3, top - 1.1 - i * .3, z + .1], -.05, .022);
    }
  }
  // its rail: round three sides, and beside the terrace up to the terrace's own
  poles(s, [[W + .1, Y, BESIDE[0]], [W + .1, Y, S + .1], [E - .1, Y, S + .1], [E - .1, Y, N - .1], [W + .1, Y, N - .1], [W + .1, Y, BESIDE[1] + .1]], 'deck');
  for (const z of GATE) { s.tube([[W - .05, Y - .3, z], [W - .05, Y + 1.12, z]], .048, wood(1.1), 7, true); lashing(s, [W - .05, Y + .9, z], .064, 2); }
  rack(s); post(s);
  // two lanterns on the outer corner posts, and one light for both: the sky does the rest
  for (const z of [S + .1, N - .1]) { const x = E - .1; s.tube([[x, Y + 1, z], [x, Y + 2.05, z], [x - .3, Y + 2.12, z]], .02, OLD, 5); lantern(s, [x - .4, Y + 1.74, z - .1], [x - .2, Y + 2.04, z + .1]); }
  s.lamp({ at: [E - .9, Y + 2.1, Z], colour: [1, .68, .36], power: 18, reach: 8, kind: 'lamp' });
}
/** where the rack is, for whoever puts something on it: the middle of its upper bar */
export const RACK: V3 = [X + .6, Y + 1.02, N - .3];
/** six wooden swords on two bars, along the north rail. The last hook but one is empty: he has that one in his hand */
function rack(s: Shape): void {
  const [x, y, z] = RACK, wide = 1.15;
  for (const e of [-1, 1]) { s.box([x + e * wide - .045, Y, z - .045], [x + e * wide + .045, y + .14, z + .045], PALE, { bevel: .01 }); s.box([x + e * wide - .05, Y, z - .24], [x + e * wide + .05, Y + .08, z + .14], PALE, { bevel: .01 }); }
  for (const h of [y, Y + .42]) s.box([x - wide, h - .035, z - .03], [x + wide, h + .035, z + .03], PALE, { bevel: .008 });
  for (let i = 0; i < 6; i++) { if (i === 4) continue; const a = x - .85 + i * .34, c = luck('sword', i); s.tube([[a, Y + .12, z - .075], [a + (c - .5) * .03, Y + .75, z - .085], [a + (c - .5) * .05, Y + 1.12, z - .075]], .019, wood(1.1 + c * .6), 7, true); s.tube([[a - .06, Y + .86, z - .08], [a + .06, Y + .86, z - .08]], .02, OLD, 6, true); }
}
/** a post to strike at, wound with straw, in the south-east corner */
function post(s: Shape): void {
  const x = E - .55, z = S + .6; s.tube([[x, Y - .1, z], [x, Y + 1.62, z]], .085, OLD, 9, true);
  for (let k = 0; k < 16; k++) { const y = Y + .7 + k * .048; s.tube(Array.from({ length: 11 }, (_, i): V3 => { const a = i / 10 * Math.PI * 2; return [x + Math.cos(a) * .1, y + Math.sin(a + k) * .006, z + Math.sin(a) * .1]; }), .026, { ...STRAW, tint: STRAW.tint!.map((v) => v * (.8 + luck('straw', k) * .4)) as unknown as V3 }, 5); }
}
/** its floor, its rail as it is drawn, the rack and the post */
export function deckSolids(): Solid[] {
  const wall = (x0: number, x1: number, z0: number, z1: number, high = 1.06): Solid => ({ x: (x0 + x1) / 2, y: Y + high / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: high / 2, hz: (z1 - z0) / 2, tone: 'wall' }), t = .045;
  return [
    { x: X, y: Y - .11, z: Z, hx: H, hy: .125, hz: H, tone: 'floor' },
// (and over the rails unseen edges, that hold him alone: two leaps took him off it, 185 m down. The walk found it)
    edge([E - .1, Y + 1, Z, H, 7, 90]), edge([X, Y + 1, S + .1, H, 7, 180]), edge([X, Y + 1, N - .1, H, 7, 0]), edge([W + .1, Y + 1, (S + BESIDE[0]) / 2, (BESIDE[0] - S) / 2, 7, 270]), edge([W + .1, Y + 1, (N + BESIDE[1]) / 2, (N - BESIDE[1]) / 2, 7, 270]),
    wall(E - .1 - t, E - .1 + t, S, N), wall(W, E, S + .1 - t, S + .1 + t), wall(W, E, N - .1 - t, N - .1 + t), wall(W + .1 - t, W + .1 + t, S, BESIDE[0]), wall(W + .1 - t, W + .1 + t, BESIDE[1], N),
    wall(RACK[0] - 1.2, RACK[0] + 1.2, RACK[2] - .12, RACK[2] + .06, 1.1), wall(E - .66, E - .44, S + .49, S + .71, 1.6),
  ];
}
