// What people hang out over the square: washing before the upper floors, and green over the edges of roofs and balconies. All of it hangs higher
// than anybody reaches, so it is drawn as for afar; and the lights at the temple's front.
import { climber } from '../../look/green/plants';
import { poles, type Piece } from '../../look/green/washing';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { turned } from '../../look/things/make';
import { FLOOR, HOUSES, TEMPLE } from './plan';
import { TREE } from './props';
import { STAND } from './work';

const y = FLOOR, GOLD: Paint = { scan: 'plain', tint: [.95, .6, .18], metal: .7, glow: .06, wet: .6, grime: .2 };
type Side = 'e' | 'w' | 'n';
/** `along` metres from the house's north or west corner, `up` over the ground, on its side that looks east, west or north */
function on(id: string, side: Side, along: number, up: number, out = .04): { at: V3; turn: number } {
  const [x0, x1, z0] = HOUSES[id]!; return side === 'e' ? { at: [x1 + out, y + up, z0 + along], turn: 90 } : side === 'w' ? { at: [x0 - out, y + up, z0 + along], turn: 270 } : { at: [x0 + along, y + up, z0 - out], turn: 180 };
}
/** house, side, metres along it, metres up, how wide */
const WASHING = [['tea', 'n', 4.9, 6.6, 3], ['tea', 'e', 4.3, 7.9, 2.4], ['w2', 'e', 5.2, 9.4, 3], ['w3', 'e', 2.2, 5.6, 2.8], ['w3', 'e', 5.6, 8.2, 3.4], ['w4', 'e', 3, 6.9, 3.2], ['w5', 'e', 5.4, 10.4, 3.4], ['e3', 'w', 4.2, 7.6, 3.2]] as const;
/** the same, and how far it hangs down */
const GREEN = [['tea', 'e', 1.1, 9.7, 1.7, 1.9], ['tea', 'n', 1.2, 9.7, 2.2, 1.6], ['tea', 'n', 6.4, 9.7, 1.6, 2.4], ['w2', 'e', 7.8, 12.7, 2, 2.6], ['w3', 'e', 1.4, 11.6, 1.8, 2.2], ['w3', 'e', 7.8, 7.4, 1.6, 1.7], ['w4', 'e', 6.8, 12, 2.2, 2.4], ['w5', 'e', 1.6, 8.2, 1.7, 2], ['w5', 'e', 7.6, 14, 2, 2.6], ['e2', 'w', 2.6, 6.7, 2.2, 1.5], ['e3', 'w', 7.6, 11, 1.8, 2.3]] as const;

/** light things of a person's size, or one sees nothing up there in the evening. (No sheets: two of them hid a whole balcony) */
const WORN: readonly Piece[] = ['shirt', 'vest', 'shorts', 'blouse', 'towel', 'shirt', 'trousers'];
export function lives(b: Block): void {
  b.distant = true;
  WASHING.forEach(([id, side, along, up, wide], i) => { const q = on(id, side, along, up); b.at(q.at, q.turn, () => poles(b.washing, b.walls, { seed: 90 + i * 3, near: 0, wide, out: .9, rows: 1, only: WORN })); });
  GREEN.forEach(([id, side, along, up, wide, high], i) => { const q = on(id, side, along, up); b.at(q.at, q.turn, () => climber(b.leaves, { seed: 61 + i * 5, wide, drop: high, near: 0, coarse: 2.2 })); });
  b.distant = false;
}

/** what lights the temple's front: over the painted dragon (props.ts), and two crimson lanterns; and small lamps where the square has something to read or to look up at */
export function frontLights(b: Block): void {
  const s = b.walls, { x, z, high, upper } = TEMPLE, dark = z - upper[1] - .75;
  for (const e of [-1, 1]) s.tube([[x + e * 1.1, high - .52, dark], [x + e * 1.1, high + .2, dark]], .012, GOLD, 3);
  s.lamp({ at: [x, high - 2.1, dark - 1.5], colour: [1, .66, .32], power: 30, reach: 6, kind: 'sign' });
  // the tree's own lanterns: two of the five are real, or its crown is black by evening
  for (const [i, j] of [[1.25, .75], [-1.35, -.75]] as const) s.lamp({ at: [TREE.x + i, FLOOR + 3.3, TREE.z + j], colour: [1, .56, .24], power: 34, reach: 5.5, kind: 'lamp' });
  // before the playbills, where the first work hangs, and before the map
  for (const { at, turn } of [{ at: STAND, turn: STAND.turn }, { at: { x: 4.6, z: 93.5 }, turn: 236 }]) { const a = turn * Math.PI / 180; s.lamp({ at: [at.x + Math.sin(a) * .9, FLOOR + 2.5, at.z + Math.cos(a) * .9], colour: [1, .72, .42], power: 14, reach: 3.6, kind: 'lamp' }); }
  // two crimson lanterns, .7 m across, on both sides of it; their light is what gilds the eaves from below
  for (const e of [-1, 1]) {
    const at: V3 = [x + e * 4.6, high - .5, z - 4.6]; s.tube([[at[0], high + .1, at[2]], [at[0], at[1], at[2]]], .012, GOLD, 4); turned(s, [at[0], at[1] - .72, at[2]], Array.from({ length: 13 }, (_, j) => [.12 + .24 * Math.sin(j / 12 * Math.PI) ** .7 + (j % 2 ? .008 : 0), j / 12 * .7] as const), { scan: 'plain', tint: [.74, .045, .02], glow: .7 }, 18);
    for (const h of [at[1], at[1] - .74]) s.tube([[at[0], h - .03, at[2]], [at[0], h + .03, at[2]]], .13, GOLD, 12, true); s.tube([[at[0], at[1] - .76, at[2]], [at[0], at[1] - 1.15, at[2]]], .03, { scan: 'plain', tint: [.74, .06, .03], glow: .3 }, 5);
    s.lamp({ at: [at[0], at[1] - .95, at[2] - .25], colour: [1, .5, .2], power: 34, reach: 6, kind: 'lamp' });
  }
}
