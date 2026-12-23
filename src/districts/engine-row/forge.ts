// The forge in the yard, where the pins and rivets for the wheels are made. Engine five works for it: a shaft over the yard turns a wheel on the wall, and that
// lifts the hammer once for every blade. With the brake on the hammer lies still. It is drawn from the wall of the third house: +x east, +z into the yard.
import type { Lamp, Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { IRON, OCHRE, RED, WOOD } from './engine';
import { FIVE, ROAD } from './where';

export const FORGE = { x: -236.6, z: -121.24 } as const;
export const inForge = (x: number, y: number, z: number): V3 => [FORGE.x + x, ROAD + y, FORGE.z + z];
/** half its width, height and depth, about its middle, in the forge's own metres: hearth, counter, the hammer's block, the shelf with what is done, the tub */
export const HARD: readonly { x: number; z: number; hx: number; high: number; hz: number }[] = [
  { x: .35, z: .5, hx: .5, high: .95, hz: .5 }, { x: -1.2, z: 1.66, hx: .95, high: .98, hz: .27 }, { x: 1.25, z: .85, hx: .3, high: 1.1, hz: .62 }, { x: 2.1, z: 1.75, hx: .32, high: .8, hz: .24 }, { x: .3, z: 1.55, hx: .26, high: .56, hz: .26 },
];
/** where he stands before the counter, the smith behind it, and where the finished pin is taken */
export const BUYS = inForge(-1.25, .03, 2.85), SMITH = inForge(-1.25, .03, .72), PIN = inForge(2.15, .03, 2.75);
/** the hammer's beam turns about this point, its head is so far to the front; the wheel on the wall */
const BEAM = { x: 1.25, y: 1.42, z: .28, long: .98 } as const, PULLEY = { x: 1.25, y: 2.42, z: .3, r: .42 } as const;

export const FIREBRICK: Paint = { scan: 'paving-blocks', tint: [.82, .44, .32], grime: .85 }, SHEET: Paint = { scan: 'metal-sheet', tint: [.82, .66, .52], grime: .75, wet: .15 }, STEEL: Paint = { scan: 'metal-flaking', tint: [1.1, 1.08, 1.04], grime: .3, wet: .3 }, /** the fire's own colours, from the rim to the heart. Any brighter, and the picture burns them white */
  EMBER: Paint = { scan: 'plain', tint: [1, .17, .015], glow: .42 }, DULL: Paint = { scan: 'plain', tint: [.5, .045, .006], glow: .2 }, CORE: Paint = { scan: 'plain', tint: [1, .5, .16], glow: .85 };
export function forge(s: Shape): void {
  s.at([FORGE.x, ROAD, FORGE.z], 0, () => {
    s.at([1.9, 0, 0], 0, () => {
    // the hearth, its embers, and the hood that takes the smoke up along the wall
    s.box([-2.05, 0, 0], [-1.05, .82, 1], FIREBRICK); s.box([-2.1, .82, -.0], [-1.0, .9, 1.05], IRON, { bevel: .015 }); s.box([-1.9, .9, .2], [-1.2, .93, .85], { scan: 'plain', tint: [.02, .016, .014] }); const r = dice(5);
    // a heap of coals: black at the rim, dull red, orange, and a small white heart where the iron lies in it
    for (let i = 0; i < 64; i++) { const a = r() * 7, d = Math.sqrt(r()), x = -1.55 + Math.cos(a) * d * .31, z = .52 + Math.sin(a) * d * .29, k = .022 + r() * .024, y = .93 + (1 - d) * .09, by: Paint = d > .82 ? { scan: 'plain', tint: [.03, .022, .02] } : d > .6 ? DULL : d > .24 || i % 3 ? EMBER : CORE; s.at([x, y, z], r() * 180, () => s.box([-k, -k, -k], [k, k * .8, k * .8], by)); }
    s.at([-1.5, 1.035, .56], 38, () => { s.tube([[-.05, 0, 0], [.12, 0, 0]], .02, CORE, 6, true); s.tube([[.12, 0, 0], [.24, .01, 0]], .02, EMBER, 6, true); s.tube([[.24, .01, 0], [.36, .015, 0]], .02, DULL, 6, true); s.tube([[.36, .015, 0], [.72, .03, 0]], .02, IRON, 6, true); });
    const hood = (y: number, k: number): V3[] => [[-1.55 - .56 * k, y, 0], [-1.55 + .56 * k, y, 0], [-1.55 + .56 * k, y, 1.05 * k], [-1.55 - .56 * k, y, 1.05 * k]], a = hood(1.72, 1), b = hood(2.5, .32);
    for (const [i, j] of [[1, 2], [2, 3], [3, 0]] as const) { s.quad(a[j]!, a[i]!, b[i]!, b[j]!, SHEET); s.quad(a[i]!, a[j]!, b[j]!, b[i]!, SHEET); }
    s.tube([[-1.55, 2.45, .17], [-1.55, 6.9, .17]], .15, SHEET, 10); s.tube([[-1.55, 6.95, .17], [-1.55, 7.05, .17]], .26, IRON, 10, true); for (const y of [3.4, 5.2]) s.tube([[-1.55, y, .17], [-1.55, y + .06, .17]], .17, IRON, 10, true);
    s.lamp({ at: [-1.5, 1.2, .75], colour: [1, .36, .09], power: 13, reach: 4.6, kind: 'lamp', inside: true });
    });
    s.at([-.95, 0, 0], 0, () => {
    // the counter, two boxes of rivets and two pins on it
    s.box([-1.2, 0, 1.42], [.7, .9, 1.9], WOOD, { bevel: .01 }); s.box([-1.26, .9, 1.36], [.76, .97, 1.96], IRON, { bevel: .012 });
    for (const [x, n] of [[-1, 9], [-.62, 7]] as const) { s.box([x - .15, .97, 1.48], [x + .15, 1.05, 1.76], WOOD, { bevel: .008 }); for (let i = 0; i < n; i++) s.tube([[x - .1 + (i % 4) * .066, 1.05, 1.54 + Math.floor(i / 4) * .075], [x - .1 + (i % 4) * .066, 1.075, 1.54 + Math.floor(i / 4) * .075]], .024, STEEL, 6, true); }
    pin(s, [.2, 1.0, 1.6], 12); pin(s, [.3, 1.0, 1.77], -6);
    });
    // the hammer: a stump bound with iron, the anvil, and two cheeks that hold the beam
    s.tube([[1.25, 0, 1.16], [1.25, .62, 1.16]], .27, WOOD, 12, true); for (const y of [.1, .5]) s.tube([[1.25, y, 1.16], [1.25, y + .05, 1.16]], .285, IRON, 12, true); s.box([1.08, .62, .98], [1.42, .82, 1.36], IRON, { bevel: .03 }); s.box([1.12, .82, 1.12], [1.24, .85, 1.18], DULL); s.box([1.24, .82, 1.115], [1.4, .853, 1.185], EMBER); s.box([1.27, .853, 1.13], [1.36, .856, 1.17], CORE);
    for (const e of [-.17, .17]) s.box([1.25 + e - .045, 0, .16], [1.25 + e + .045, 1.62, .4], RED, { bevel: .015 }); s.tube([[1, BEAM.y, BEAM.z], [1.5, BEAM.y, BEAM.z]], .035, STEEL, 8, true);
    // what turns it: two bearings on the wall, and over the yard the shaft from the engine's foot
    for (const x of [.98, 1.6]) s.box([x - .05, PULLEY.y - .1, 0], [x + .05, PULLEY.y + .1, PULLEY.z + .08], IRON, { bevel: .01 }); s.tube([[.9, PULLEY.y, PULLEY.z], [2.7, PULLEY.y, PULLEY.z]], .035, STEEL, 8, true); s.box([2.6, PULLEY.y - .16, .12], [2.9, PULLEY.y + .16, .48], OCHRE, { bevel: .03 });
    // the shelf with what is done: pins, and the one that waits for him
    s.box([1.78, 0, 1.51], [2.42, .74, 1.99], WOOD, { bevel: .01 }); s.box([1.74, .74, 1.47], [2.46, .8, 2.03], OCHRE, { bevel: .01 }); pin(s, [2.08, .83, 1.66], 3); pin(s, [2.1, .83, 1.84], -3);
    s.at([1.9, 0, .1], 0, () => {
    // the tub where the iron cools, and the smith's tongs and hammers on the wall
    s.tube([[-1.6, 0, 1.45], [-1.6, .54, 1.45]], .27, WOOD, 14, true); s.tube([[-1.6, .4, 1.45], [-1.6, .45, 1.45]], .285, IRON, 14, true); s.tube([[-1.6, .541, 1.45], [-1.6, .545, 1.45]], .235, { scan: 'plain', tint: [.02, .028, .03], wet: 1 }, 14, true);
    });
    s.at([-1.2, 0, 0], 0, () => {
    s.box([-.85, 1.78, 0], [.75, 1.86, .05], WOOD); for (const [i, x] of [-.7, -.5, -.3, -.05, .2, .45, .65].entries()) { const long = .42 + (i % 3) * .12; s.tube([[x, 1.8, .07], [x + .015, 1.8 - long, .07]], .014, i % 2 ? WOOD : IRON, 5); if (i % 2) s.box([x - .08, 1.8 - long - .05, .03], [x + .1, 1.8 - long + .05, .11], IRON, { bevel: .01 }); else s.tube([[x + .015, 1.8 - long, .07], [x + .05, 1.8 - long - .12, .07]], .014, IRON, 5); }
    });
    // a roof of sheet iron on two posts
    const roof = (z: number): number => 3.02 - z * .22; for (let i = 0; i < 12; i++) { const x = -2.25 + i * .4, up = i % 2 ? .03 : 0; s.quad([x, roof(2.3) + up, 2.3], [x + .4, roof(2.3) + up, 2.3], [x + .4, roof(0) + up, 0], [x, roof(0) + up, 0], SHEET); s.quad([x, roof(0) + up - .02, 0], [x + .4, roof(0) + up - .02, 0], [x + .4, roof(2.3) + up - .02, 2.3], [x, roof(2.3) + up - .02, 2.3], SHEET); }
    for (const x of [-2.15, 2.45]) s.tube([[x, 0, 2.2], [x, roof(2.2) - .03, 2.2]], .045, RED, 8); s.box([-2.25, roof(2.2) - .12, 2.15], [2.55, roof(2.2) - .03, 2.25], IRON);
    s.tube([[.9, roof(1.7) - .05, 1.7], [.9, 2.32, 1.7]], .01, IRON, 4); s.tube([[.9, 2.2, 1.7], [.9, 2.32, 1.7]], .1, IRON, 10, true); s.tube([[.9, 2.13, 1.7], [.9, 2.2, 1.7]], .055, { scan: 'plain', tint: [1, .66, .3], glow: .8 }, 10, true); s.lamp({ at: [.9, 2.05, 1.7], colour: [1, .62, .28], power: 15, reach: 5.5, kind: 'lamp' });
  });
  // the shaft itself, from the box on the wall to the one at the engine's foot, in three hangers' height over everybody
  const a = inForge(2.75, PULLEY.y, .4), b: V3 = [FIVE.x - .5, ROAD + 1.35, FIVE.z - .4]; s.tube([a, [a[0] + .15, ROAD + 3.6, a[2] + .15], [b[0], ROAD + 3.6, b[2] - .3], b], .04, STEEL, 7);
}
/** a steel pin as long as an arm, with a head and a hole for its key */
function pin(s: Shape, [x, y, z]: V3, turn: number): void { s.at([x, y, z], turn, () => { s.tube([[-.24, 0, 0], [.22, 0, 0]], .028, STEEL, 8, true); s.tube([[-.27, 0, 0], [-.24, 0, 0]], .048, STEEL, 8, true); }); }

/** the beam with its head, about the point it turns on; +z to the front */
export function beam(): Shape {
  const s = new Shape(); s.box([-.055, -.06, -.32], [.055, .06, BEAM.long], WOOD, { bevel: .012 }); s.box([-.1, -.24, BEAM.long - .2], [.1, .13, BEAM.long + .02], IRON, { bevel: .02 }); for (const z of [-.22, .3, .62]) s.box([-.065, -.07, z], [.065, .07, z + .05], IRON); return s;
}
/** the wheel on the wall, about its shaft, which runs along x */
export function pulley(): Shape {
  const s = new Shape(), r = PULLEY.r, ring = Array.from({ length: 21 }, (_, i): V3 => [0, Math.cos(i / 20 * 2 * Math.PI) * r, Math.sin(i / 20 * 2 * Math.PI) * r]); s.tube(ring, .045, RED, 6);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI; s.tube([[0, 0, 0], [0, Math.cos(a) * r, Math.sin(a) * r]], .024, RED, 5); } s.tube([[-.1, 0, 0], [.1, 0, 0]], .08, IRON, 8, true); s.tube([[-.07, r * .78, 0], [.07, r * .78, 0]], .05, OCHRE, 8, true); return s;
}
export const BEAM_AT = inForge(BEAM.x, BEAM.y, BEAM.z), PULLEY_AT = inForge(PULLEY.x, PULLEY.y, PULLEY.z);
/** where in a blade's beat the hammer falls: in the still moment between the shadow and the gust */
export const FALLS = .46;
/** how far the beam is up at that point of the beat (rad): slowly up, and down at once */
export const lifted = (beat: number, pace: number): number => { const k = (beat - FALLS + 1) % 1; return Math.min(1, pace * 3) * .42 * (k > .93 ? (1 - k) / .07 : Math.min(1, k / .75) ** 1.4); };
export type { Lamp };
