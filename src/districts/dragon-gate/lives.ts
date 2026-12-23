// What people hang out over the square: washing before the upper floors, and green over the edges of roofs and balconies. All of it hangs higher
// than anybody reaches, so it is drawn as for afar; and the temple's two great lanterns and its board with the dragon.
import { climber } from '../../look/green/plants';
import { poles, type Piece } from '../../look/green/washing';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { FLOOR, HOUSES, TEMPLE } from './plan';

const y = FLOOR, GOLD: Paint = { scan: 'plain', tint: [.95, .6, .18], metal: .7, glow: .06, wet: .6, grime: .2 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.3, .2, .12], wet: .5, grime: .3 };
type Side = 'e' | 'w' | 'n';
/** `along` metres from the house's north or west corner, `up` over the ground, on its side that looks east, west or north */
function on(id: string, side: Side, along: number, up: number, out = .04): { at: V3; turn: number } {
  const [x0, x1, z0] = HOUSES[id]!; return side === 'e' ? { at: [x1 + out, y + up, z0 + along], turn: 90 } : side === 'w' ? { at: [x0 - out, y + up, z0 + along], turn: 270 } : { at: [x0 + along, y + up, z0 - out], turn: 180 };
}
/** house, side, metres along it, metres up, how wide */
const WASHING = [['tea', 'n', 4.9, 6.6, 3], ['tea', 'e', 4.3, 7.3, 2.6], ['w3', 'e', 5.6, 8.2, 3.4], ['w4', 'e', 3, 6.9, 3.2], ['w5', 'e', 5.4, 10.4, 3.4], ['e3', 'w', 4.2, 7.6, 3.2]] as const;
/** the same, and how far it hangs down */
const GREEN = [['tea', 'e', 1.1, 9.7, 1.7, 1.9], ['tea', 'n', 1.2, 9.7, 2.2, 1.6], ['tea', 'n', 6.4, 9.7, 1.6, 2.4], ['w2', 'e', 7.8, 12.7, 2, 2.6], ['w3', 'e', 1.4, 11.6, 1.8, 2.2], ['w3', 'e', 7.8, 7.4, 1.6, 1.7], ['w4', 'e', 6.8, 12, 2.2, 2.4], ['w5', 'e', 1.6, 8.2, 1.7, 2], ['w5', 'e', 7.6, 14, 2, 2.6], ['e2', 'w', 2.6, 6.7, 2.2, 1.5], ['e3', 'w', 7.6, 11, 1.8, 2.3]] as const;

/** light and coloured things, or one sees nothing up there in the evening */
const WORN: readonly Piece[] = ['shirt', 'blouse', 'towel', 'vest', 'dress', 'linen', 'shorts'];
export function lives(b: Block): void {
  b.distant = true;
  WASHING.forEach(([id, side, along, up, wide], i) => { const q = on(id, side, along, up); b.at(q.at, q.turn, () => poles(b.washing, b.walls, { seed: 90 + i * 3, near: 0, wide, out: .9, rows: 1, only: WORN })); });
  GREEN.forEach(([id, side, along, up, wide, high], i) => { const q = on(id, side, along, up); b.at(q.at, q.turn, () => climber(b.leaves, { seed: 61 + i * 5, wide, drop: high, near: 0, coarse: 2.2 })); });
  b.distant = false;
}

/** The dragon in gold on dark red, 3 m wide, drawn as tubes: one long body in four bends, its mane, its legs, the pearl before its mouth. The origin is the board's middle */
const BODY: readonly (readonly [number, number])[] = [[-1.22, -.3], [-1.06, .1], [-.8, .3], [-.52, .16], [-.38, -.16], [-.12, -.32], [.14, -.14], [.24, .16], [.5, .32], [.76, .2], [.86, -.02], [1.02, -.06]];
const LEGS: readonly (readonly (readonly [number, number])[])[] = [[[-.74, .28], [-.86, .02], [-.72, -.1], [-.62, -.04]], [[-.72, -.1], [-.78, -.2]], [[-.2, -.3], [-.32, -.46], [-.16, -.5]], [[.22, .1], [.38, -.08], [.52, -.02]], [[.38, -.08], [.36, -.22]], [[.6, .3], [.72, .46], [.86, .42]]];
const HEAD: readonly (readonly (readonly [number, number])[])[] = [[[.86, -.02], [.94, .16], [.82, .36]], [[.9, .06], [1.02, .22], [.98, .42]], [[1.02, -.06], [1.2, .06], [1.26, .24]], [[1, -.1], [1.12, -.26], [1.02, -.4]], [[.88, -.08], [.78, -.22], [.84, -.36]]];
export function dragonBoard(b: Block): void {
  // under the upper roof, where it stands over all the awnings
  const s = b.walls, { x, z, high, upper } = TEMPLE, w = 1.6, h = .64;
  s.at([x, high - .5, z - upper[1] - .75], 180, () => {
    s.box([-w, -h * 2, -.05], [w, 0, .03], WOOD); for (const [lo, hi] of [[[-w - .07, -.05, -.06], [w + .07, .06, .08]], [[-w - .07, -h * 2 - .06, -.06], [w + .07, -h * 2 + .05, .08]], [[-w - .07, -h * 2, -.06], [-w + .05, 0, .08]], [[w - .05, -h * 2, -.06], [w + .07, 0, .08]]] as const) s.box(lo, hi, GOLD, { skip: 'z' });
    const put = (q: readonly (readonly [number, number])[], r: number): void => { s.tube(q.map(([a, c]): V3 => [a, c * .92 - h, .06]), r, GOLD, 5, true); };
    put(BODY.slice(0, 3), .035); put(BODY.slice(2, 8), .062); put(BODY.slice(7), .05); for (const l of LEGS) put(l, .022); for (const l of HEAD) put(l, .02); s.tube([[1.36, -h - .02, .05], [1.36, -h - .02, .12]], .075, GOLD, 10, true);
    for (const a of [-1.2, 1.2]) s.tube([[a, .06, 0], [a, .7, 0]], .012, GOLD, 3); s.lamp({ at: [0, -h * 2 - .3, 1.5], colour: [1, .66, .32], power: 30, reach: 6, kind: 'sign' });
  });
  // two crimson lanterns, .7 m across, on both sides of it; their light is what gilds the eaves from below
  for (const e of [-1, 1]) {
    const at: V3 = [x + e * 4.6, high - .5, z - 4.6]; s.tube([[at[0], high + .1, at[2]], [at[0], at[1], at[2]]], .012, GOLD, 4); turned(s, [at[0], at[1] - .72, at[2]], Array.from({ length: 13 }, (_, j) => [.12 + .24 * Math.sin(j / 12 * Math.PI) ** .7 + (j % 2 ? .008 : 0), j / 12 * .7] as const), { scan: 'plain', tint: [.74, .045, .02], glow: .7 }, 18);
    for (const h of [at[1], at[1] - .74]) s.tube([[at[0], h - .03, at[2]], [at[0], h + .03, at[2]]], .13, GOLD, 12, true); s.tube([[at[0], at[1] - .76, at[2]], [at[0], at[1] - 1.15, at[2]]], .03, { scan: 'plain', tint: [.74, .06, .03], glow: .3 }, 5);
    s.lamp({ at: [at[0], at[1] - .95, at[2] - .25], colour: [1, .5, .2], power: 34, reach: 6, kind: 'lamp' });
  }
}
