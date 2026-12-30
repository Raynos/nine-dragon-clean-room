// Washing before the upper floors, green over the edges of roofs and
// balconies, and the lights at the temple's front.
import { climber } from '../../look/green/plants';
import { poles } from '../../look/green/washing';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { FLOOR, HOUSES, TEMPLE } from './plan';
import { TREE } from './props';

const y = FLOOR, GOLD: Paint = { scan: 'plain', tint: [.95, .6, .18], metal: .7, glow: .06, wet: .6, grime: .2 };
type Side = 'e' | 'w' | 'n';
/** `along` metres from the house's north or west corner, `up` over the ground, on its side that looks east, west or north */
function on(id: string, side: Side, along: number, up: number, out = .04): { at: V3; turn: number } {
  const [x0, x1, z0] = HOUSES[id]!; return side === 'e' ? { at: [x1 + out, y + up, z0 + along], turn: 90 } : side === 'w' ? { at: [x0 - out, y + up, z0 + along], turn: 270 } : { at: [x0 + along, y + up, z0 - out], turn: 180 };
}
/** house, side, metres along it, metres up, how wide. All but the last where one looks from the travel stop */
const WASHING = [['tea', 'e', 4, 5.9, 3.5], ['w3', 'e', 4.4, 10, 3.4], ['w3', 'e', 4.6, 6.25, 3.3], ['w4', 'e', 3.7, 10.8, 4], ['w5', 'e', 1.7, 8.5, 2.9], ['w1', 'e', 5.9, 5.9, 2.8], ['e3', 'w', 4.2, 7.6, 3.2]] as const;
/** the same for what grows in boxes on the wall, and how far it hangs down */
const GREEN = [['tea', 'e', 6.1, 7.2, 1.5, 1.6], ['tea', 'e', 2.9, 4.2, 1.6, 1.2], ['tea', 'e', .8, 7.6, 1.6, 1.6], ['tea', 'e', .5, 4.5, 1.3, 1.2], ['tea', 'n', 1.4, 7.2, 1.6, 1.6], ['tea', 'n', .9, 4.3, 1.3, 1.1],
  ['w3', 'e', 8.2, 11.9, 1.7, 1.7], ['w3', 'e', 4.4, 13, 1.6, 1.6], ['w3', 'e', 4.8, 7.3, 1.6, 1.4], ['w3', 'e', 1.9, 6.35, 1.5, 1.2], ['w4', 'e', 7.2, 9.6, 1.6, 1.6], ['e2', 'w', 2.6, 6.7, 2.2, 1.5], ['e3', 'w', 7.6, 11, 1.8, 2.3]] as const;
/** and for windows with a curtain drawn and a lamp behind it: which cloth */
const CURTAINS = [['tea', 'e', 1.75, 4.9, [.95, .1, .24]], ['w3', 'e', 7.4, 8.2, [.8, .05, .035]], ['w4', 'e', 5.8, 7.7, [.95, .13, .2]]] as const;
/** bulbs on the house fronts, over the washing, so that cloth and leaves are seen by evening: house, side, along, up, how strong */
const BULBS = [['tea', 'e', 4.2, 6.7, 9], ['tea', 'e', .9, 5.9, 5], ['tea', 'n', 1.6, 5.9, 5], ['w3', 'e', 5.4, 11, 34], ['w3', 'e', 4, 6.8, 26], ['w4', 'e', 4.6, 11.8, 34], ['w5', 'e', 1.7, 9.5, 30], ['w1', 'e', 5.9, 6.4, 17]] as const;

/** its leaves are dark green, or a bulb a metre off turns them to lime */ const LEAF: V3 = [.4, .5, .36];
const CLAY_BOX: Paint = { scan: 'plain', tint: [.42, .17, .1], wet: .3, grime: .5 }, FRAME: Paint = { scan: 'wood-dark', tint: [1.1, .7, .5], wet: .4, grime: .4 }, BULB: Paint = { scan: 'plain', tint: [1, .74, .42], glow: 1 };
export function lives(b: Block): void {
  const s = b.walls; b.distant = true;
  WASHING.forEach(([id, side, along, up, wide], i) => {
    // On the fruit awning the line is just above his hat. Use life-size
    // garments and pegs here so the trousers clear the run.
    const q = on(id, side, along, up), close = id === 'w3' && up < 7;
    b.at(q.at, q.turn, () => poles(b.washing, s, {
      seed: 90 + i * 3, near: close ? 1 : 0, wide, out: .9, rows: 1, only: 'faded',
      size: close ? 1 : 1.75, pegs: close ? 1 : 2,
    }));
  });
  GREEN.forEach(([id, side, along, up, wide, high], i) => { const q = on(id, side, along, up); b.at(q.at, q.turn, () => { s.box([-wide * .42, -.2, 0], [wide * .42, .04, .34], CLAY_BOX, { skip: 'z' }); b.leaves.at([0, 0, .1], 0, () => climber(b.leaves, { seed: 61 + i * 5, wide, drop: high, near: 0, coarse: 1.7, out: .5, own: LEAF })); }); });
  for (const [id, side, along, up, cloth] of CURTAINS) { const q = on(id, side, along, up, .02); b.at(q.at, q.turn, () => curtain(s, cloth)); }
  for (const [id, side, along, up, power] of BULBS) { const q = on(id, side, along, up); b.at(q.at, q.turn, () => { s.tube([[0, .1, 0], [0, .16, .7], [0, .02, .95]], .014, FRAME, 4); s.tube([[0, .02, .95], [0, -.12, .95]], .055, BULB, 7, true); s.lamp({ at: [0, -.1, 1.25], colour: [1, .7, .42], power, reach: 7, kind: 'lamp' }); }); }
  b.distant = false;
}
/** a window 1.3 m wide and 1.5 high, its curtain drawn but for a hand's breadth; the origin is the middle of its sill */
function curtain(s: Block['walls'], cloth: V3): void {
  s.quad([-.62, .04, .02], [.62, .04, .02], [.62, 1.48, .02], [-.62, 1.48, .02], { scan: 'plain', tint: [1, .62, .32], glow: .6 });
  for (let i = 0; i < 12; i++) { const x = -.62 + i * .1 + (i > 5 ? .06 : 0), k = i % 2 ? .62 : 1; s.box([x, .06, .03], [x + .1, 1.46, .05 + (i % 2) * .025], { scan: 'plain', tint: [cloth[0] * k, cloth[1] * k, cloth[2] * k], glow: .34 }, { skip: 'z' }); }
  for (const [lo, hi] of [[[-.7, 0, 0], [-.6, 1.55, .12]], [[.6, 0, 0], [.7, 1.55, .12]], [[-.7, 1.46, 0], [.7, 1.56, .14]], [[-.78, -.08, 0], [.78, .04, .2]], [[-.025, .04, .07], [.025, 1.46, .11]], [[-.6, .98, .07], [.6, 1.02, .11]]] as const) s.box(lo, hi, FRAME, { skip: 'z' });
}

/** what lights the temple's front: over the painted dragon (props.ts), and two crimson lanterns; and the tree's own */
export function frontLights(b: Block): void {
  const s = b.walls, { x, z, high, upper } = TEMPLE, dark = z - upper[1] - .75;
  for (const e of [-1, 1]) s.tube([[x + e * 1.1, high - .52, dark], [x + e * 1.1, high + .2, dark]], .012, GOLD, 3);
  s.lamp({ at: [x, high - 2.1, dark - 1.5], colour: [1, .66, .32], power: 30, reach: 6, kind: 'sign' });
  // the tree's own lanterns: two of the five are real, or its crown is black by evening
  for (const [i, j] of [[1.25, .75], [-1.35, -.75]] as const) s.lamp({ at: [TREE.x + i, FLOOR + 3.3, TREE.z + j], colour: [1, .56, .24], power: 34, reach: 5.5, kind: 'lamp' });
  // two crimson lanterns, .7 m across, on both sides of it; their light is what gilds the eaves from below
  for (const e of [-1, 1]) {
    const at: V3 = [x + e * 4.6, high - .5, z - 4.6]; s.tube([[at[0], high + .1, at[2]], [at[0], at[1], at[2]]], .012, GOLD, 4); turned(s, [at[0], at[1] - .72, at[2]], Array.from({ length: 13 }, (_, j) => [.12 + .24 * Math.sin(j / 12 * Math.PI) ** .7 + (j % 2 ? .008 : 0), j / 12 * .7] as const), { scan: 'plain', tint: [.74, .045, .02], glow: .7 }, 18);
    for (const h of [at[1], at[1] - .74]) s.tube([[at[0], h - .03, at[2]], [at[0], h + .03, at[2]]], .13, GOLD, 12, true); s.tube([[at[0], at[1] - .76, at[2]], [at[0], at[1] - 1.15, at[2]]], .03, { scan: 'plain', tint: [.74, .06, .03], glow: .3 }, 5);
    s.lamp({ at: [at[0], at[1] - .95, at[2] - .25], colour: [1, .5, .2], power: 34, reach: 6, kind: 'lamp' });
  }
}
