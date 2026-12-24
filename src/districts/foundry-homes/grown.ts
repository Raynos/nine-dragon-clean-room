// What has grown along the two lanes between the homes: the furnace's waste heat goes past every house in an iron pipe over the shutters, and whoever lives there dries what he has on it. At the houses'
// corners, where no door is, stand barrows, pig iron, coal, a ladder, wooden shoes, and small stoves that slag keeps warm. (The yard is ./yard.ts, the furnace and the crane ./works.ts.)
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { Y } from './where';

type XZ = readonly [x: number, z: number]; type Kind = 'barrow' | 'pigs' | 'coal' | 'ladder' | 'shoes' | 'stove';
const IRON: Paint = { scan: 'metal-flaking', tint: [.5, .3, .2], wet: .5, grime: .9 }, DARK: Paint = { scan: 'metal-flaking', tint: [.2, .17, .16], wet: .4, grime: .9 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.25, .9, .6], wet: .3, grime: .6 }, COAL: Paint = { scan: 'concrete-dark', tint: [.12, .11, .12], wet: .8 }, PIG: Paint = { scan: 'metal-sheet', tint: [.5, .42, .38], wet: .5, grime: .7 }, EMBER: Paint = { scan: 'plain', tint: [1, .22, .03], glow: .4 };
const CLOTH: readonly Paint[] = ([[.62, .1, .06], [.12, .3, .42], [.8, .72, .58], [.78, .46, .12], [.2, .38, .24], [.5, .16, .3], [.34, .38, .5]] as const).map((tint) => ({ scan: 'plain', tint, grime: .6 }));
/** a number from 0 to 1 that stays the same */ const luck = (i: number): number => { const v = Math.sin(i * 73.3 + 5.1) * 43758.5453; return v - Math.floor(v); };
/** The houses' walls on the lanes, each from its left to its right end as one sees it, and what stands at its two corners */
const WALLS: readonly (readonly [a: XZ, b: XZ, left: Kind | null, right: Kind | null])[] = [
  // the lane behind: its northern side, then its southern one
  [[-178.09, 167.04], [-168.87, 168.33], 'barrow', 'stove'], [[-163.81, 166.37], [-155.84, 167.49], 'pigs', 'shoes'], [[-151.24, 167.58], [-141.46, 167.75], 'stove', 'coal'], [[-170.83, 172.76], [-180.76, 171.36], 'ladder', 'coal'], [[-157.1, 173.13], [-166.13, 171.86], 'stove', 'barrow'],
  // the first lane
  [[-181.35, 155.06], [-173.87, 156.11], 'coal', null], [[-167.11, 154.09], [-159.16, 155.2], null, 'pigs'], [[-167.84, 161.03], [-177.06, 159.73], 'shoes', 'ladder'], [[-141.32, 159.28], [-151.09, 159.11], 'pigs', 'stove'],
];
const UP = 2.98, OUT = .3;
/** half as wide, as high and half as deep as each of them is */ const SIZE: Readonly<Record<Kind, V3>> = { barrow: [.42, .8, .3], pigs: [.4, .62, .24], coal: [.4, .6, .28], ladder: [.3, 2.4, .2], shoes: [.42, .4, .2], stove: [.24, .62, .24] };

const DRAWN: Readonly<Record<Kind, (s: Shape, seed: number) => void>> = {
  // tipped up against the wall: its tray, its wheel above, two handles on the ground
  barrow(s) { s.box([-.36, .16, -.2], [.36, .74, -.12], DARK, { bevel: .02 }); for (const x of [-.36, .32]) s.box([x, .16, -.16], [x + .04, .74, .12], DARK); s.box([-.36, .7, -.16], [.36, .74, .12], DARK); s.tube([[-.05, .92, -.08], [.05, .92, -.08]], .16, IRON, 12, true); for (const x of [-.24, .24]) s.tube([[x, .02, .24], [x, .4, -.08], [x * .4, .92, -.1]], .024, WOOD, 6, true); },
  // pig iron, stacked crosswise
  pigs(s, seed) { for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { const c = (luck(seed + j * 3 + i) - .5) * .04, y = j * .12; if (j === 4 && i === 1) continue; if (j % 2) s.box([-.36 + c, y, -.2 + i * .15], [.36 + c, y + .11, -.09 + i * .15], PIG, { bevel: .02 }); else s.box([-.36 + i * .27, y, -.22 + c], [-.18 + i * .27, y + .11, .22 + c], PIG, { bevel: .02 }); } },
  // a crate of coal, heaped, with a shovel in it
  coal(s, seed) { for (const z of [-.26, .22]) s.box([-.4, 0, z], [.4, .42, z + .04], WOOD, { bevel: .01 }); for (const x of [-.4, .36]) s.box([x, 0, -.26], [x + .04, .42, .26], WOOD, { bevel: .01 }); for (let i = 0; i < 16; i++) { const x = -.28 + luck(seed + i) * .56, z = -.17 + luck(seed + i + 40) * .32, h = .36 + (1 - Math.abs(x) * 2.4) * .16, r = .06 + luck(seed + i + 80) * .05; s.box([x - r, h - r, z - r], [x + r, h + r, z + r], COAL, { bevel: .03 }); } s.tube([[.1, .42, .02], [.26, 1.3, -.22]], .02, WOOD, 6, true); },
  ladder(s) { for (const x of [-.22, .22]) s.tube([[x, 0, .16], [x, 2.5, -.22]], .028, WOOD, 6, true); for (let i = 1; i < 8; i++) { const t = i / 8; s.tube([[-.22, 2.5 * t, .16 - .38 * t], [.22, 2.5 * t, .16 - .38 * t]], .018, WOOD, 5); } },
  // a rack of two boards with wooden shoes on it, in pairs, one pair always askew
  shoes(s, seed) { for (const y of [.06, .3]) s.box([-.42, y, -.18], [.42, y + .03, .16], WOOD, { bevel: .008 }); for (const x of [-.42, .39]) s.box([x, 0, -.18], [x + .03, .36, .16], WOOD); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { const x = -.27 + i * .27 + e * .05, y = [.09, .33][j]!, skew = luck(seed + i + j * 3) > .75 ? .05 : 0; s.box([x - .04 + skew * e, y, -.13], [x + .04 + skew * e, y + .07, .1 + skew], CLOTH[(seed + i * 2 + j) % CLOTH.length]!, { bevel: .025 }); } },
  // an iron box on feet, filled with slag each evening: its slots glow, and a kettle stands on it
  stove(s) { s.box([-.22, .1, -.2], [.22, .52, .2], DARK, { bevel: .03 }); for (const x of [-.17, .17]) for (const z of [-.15, .15]) s.box([x - .03, 0, z - .03], [x + .03, .1, z + .03], DARK); for (let i = 0; i < 4; i++) s.box([-.15 + i * .085, .2, .19], [-.11 + i * .085, .42, .206], EMBER); s.tube([[0, .52, 0], [.0, .56, 0], [0, .7, 0]], .12, PIG, 10, true); s.tube([[.1, .6, 0], [.2, .7, 0]], .02, PIG, 5); s.tube([[-.1, .7, 0], [0, .82, 0], [.1, .7, 0]], .01, DARK, 4); },
};
const turnOf = ([ax, az]: XZ, [bx, bz]: XZ): number => Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
/** where a corner's thing stands along its wall */ const corners = ([a, b, left, right]: typeof WALLS[number]): [Kind, number][] => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); return [...(left ? [[left, .55] as [Kind, number]] : []), ...(right ? [[right, long - .55] as [Kind, number]] : [])]; };

export function grown(b: Block): void {
  const s = b.walls; let stoves = 0; for (const [n, w] of WALLS.entries()) {
    const [a, z] = w, long = Math.hypot(z[0] - a[0], z[1] - a[1]), turn = turnOf(a, z); s.at([a[0], Y, a[1]], turn, () => {
      // the pipe: flanges with a seam that still glows where the hot end is, brackets, and at each end a bend into the wall
      s.tube([[.25, UP, -.05], [.25, UP, OUT - .06], [.32, UP, OUT], [long - .32, UP, OUT], [long - .25, UP, OUT - .06], [long - .25, UP, -.05]], .085, IRON, 9);
      const m = Math.round(long / 2.2); for (let i = 0; i < m; i++) { const x = (i + .5) * long / m; s.tube([[x - .05, UP, OUT], [x + .05, UP, OUT]], .135, DARK, 10, true); if ((i + n) % 3 === 0) s.tube([[x + .05, UP, OUT], [x + .075, UP, OUT]], .1, EMBER, 9); s.tube([[x + .3, UP - .3, 0], [x + .3, UP - .09, OUT]], .016, DARK, 5); }
      // what dries on it: a cloth over the pipe hangs down before and behind it, no two alike
      const k = Math.floor(long / .72); for (let i = 0; i < k; i++) { const c = luck(n * 31 + i); if (c < .34) continue; const x = .55 + (i + .2 + c * .3) * (long - 1.1) / k, half = .16 + luck(n * 17 + i) * .14, paint = CLOTH[Math.floor(luck(n * 7 + i * 3) * CLOTH.length)]!, front = .42 + luck(n * 13 + i * 5) * .5, r = .095;
        const rows: V3[] = [[0, UP - front, OUT + r + .05], [0, UP - front * .45, OUT + r + .015], [0, UP, OUT + r], [0, UP + r, OUT], [0, UP, OUT - r], [0, UP - front * .6, OUT - r - .01]];
        for (let j = 0; j + 1 < rows.length; j++) { const p = rows[j]!, q = rows[j + 1]!, at = (v: V3, e: number): V3 => [x + e * half, v[1], v[2]]; s.quad(at(p, -1), at(p, 1), at(q, 1), at(q, -1), paint); s.quad(at(p, 1), at(p, -1), at(q, -1), at(q, 1), paint); } }
      for (const [kind, x] of corners(w)) s.at([x, .02, .32], 0, () => { DRAWN[kind](s, n * 9 + Math.round(x)); if (kind === 'stove' && stoves++ < 4) s.lamp({ at: [0, .5, .55], colour: [1, .36, .1], power: 14, reach: 6, kind: 'lamp' }); });
    });
  }
}
/** what is solid of it: only what stands at the corners */
export const solids = (): Solid[] => WALLS.flatMap((w) => { const [a, z] = w, turn = turnOf(a, z) * Math.PI / 180, c = Math.cos(turn), n = Math.sin(turn); return corners(w).map(([kind, x]): Solid => { const [hx, high, hz] = SIZE[kind]; return { tone: 'wall', x: a[0] + c * x + n * .32, y: Y + high / 2, z: a[1] - n * x + c * .32, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) } }; }); });
