// The north of Engine Row, behind the third engine: two wheels that stand for good, the company's meter house and the grease shed, and where the rock ends a hut
// on posts over the gorge. No blade turns there, so no shadow falls and nothing has to be tied: leaves lie where they fell, and somebody practises there.
import type { Block } from '../../look/kit/block';
import { hang } from '../../look/green/washing';
import { dice } from '../../look/stand/street';
import type { Paint, V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { lastStair } from '../last-stair/open';
import { IRON, OCHRE, RED, WOOD, number } from './engine';
import { FIREBRICK, SHEET, STEEL } from './forge';
import { LIP, ROAD, SHEDS, SHELF, STAIR, YARD, type Shed } from './where';

const RAD = Math.PI / 180, PLANK: Paint = { scan: 'wood-planks', tint: [.86, .66, .48], grime: .55, wet: .1 }, STONE: Paint = { scan: 'concrete-stained', tint: [1, .93, .82], wet: .15, grime: .7 }, TIN: Paint = { scan: 'metal-sheet', tint: [.95, .9, .82], grime: .6, wet: .2 }, DARK: Paint = { scan: 'plain', tint: [.012, .011, .01] }, CHALK: Paint = { scan: 'plain', tint: [.52, .5, .44], grime: .5 };
/** the wind reader's hut on the lip: its middle, half its width (north to south) and depth, how high its walls are and its turn in degrees; its door looks at the rock */
export const HUT = { x: -228.6, z: -215.4, half: 1.5, deep: 1.35, high: 2.35, turn: -70 } as const;
/** posts, a rack and a jar round the students' ground */
export const POSTS: readonly (readonly [number, number])[] = [[-240.2, -217.6], [-240.2, -219.6], [-240.2, -221.6]];
export const RACK = { x: -238.2, z: -225.6 } as const, JAR = { x: -239.7, z: -225.5 } as const;

const flat = (s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, by: Paint): void => s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], by);
/** boards along the rail as in the south, and rock behind them; past the last wheel only rock */
export const edgeAt = (z: number): number => { const line = LIP.flat().filter((p) => p[1] <= -164).sort((a, b) => a[1] - b[1]); if (z <= line[0]![1]) return line[0]![0]; for (let i = 1; i < line.length; i++) { const a = line[i - 1]!, b = line[i]!; if (z <= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return line.at(-1)![0]; };
export function pavingNorth(wet: Shape): void {
  const r = dice(78), cell = 2.4, y = ROAD + .012, ROCK: Paint = { scan: 'paving-blocks', tint: [.92, .82, .7], wet: .15, grime: .6 }, BOARDS: Paint = { scan: 'wood-planks', tint: [1.32, 1.12, .9], wet: .28, grime: .3 };
  for (let z = -227; z < -162.9; z += cell) {
    const z1 = Math.min(z + cell, -162.8), e = Math.min(edgeAt(z), edgeAt(z1)) + .55, planks = z > -205, from = planks ? e - 5.4 : e;
    const lay = (a: number, b: number, by: Paint, k: number): void => { if (b - a > .05) wet.quad([a, y, z1], [b, y, z1], [b, y, z], [a, y, z], { ...by, tint: [by.tint![0] * k, by.tint![1] * k, by.tint![2] * k] }, { u0: Math.floor(r() * 5), v0: Math.floor(r() * 5) }); };
    for (let x = -242.4; x < from; x += cell) lay(x, Math.min(x + cell, from), ROCK, (z < -203 ? 1.25 : 1) * (.84 + r() * .3));
    // (fewer feet than in the south: the boards are greyer, and worn only in the middle)
    if (planks) { const k = .86 + r() * .2; for (const [a, b, worn] of [[-5.4, -4.2, 1.2], [-4.2, -3.2, 1.35], [-3.2, -1.9, 1.6], [-1.9, -1, 1.4], [-1, 0, 1.2]] as const) lay(e + a, e + b, BOARDS, worn * k); }
  }
}

/** walls of ribbed sheet on a course of brick, posts of red iron, a low gable roof that looks to the street, and a door on a rail */
function shed(s: Shape, { x0, x1, z0, z1, top }: Shed, door: { at: number; wide: number; open: number }, lights: readonly number[]): void {
  const eaves = top - .75, low = SHELF + .55, mid = (z0 + z1) / 2, r = dice(Math.round(-z0)), wall = (a: V3, b: V3, y0: number, y1: number, by: Paint): void => s.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], by);
  const round = [[[x0, 0, z1], [x1, 0, z1]], [[x1, 0, z1], [x1, 0, z0]], [[x1, 0, z0], [x0, 0, z0]], [[x0, 0, z0], [x0, 0, z1]]] as const;
  for (const [i, [a, b]] of round.entries()) {
    wall(a, b, SHELF, low, FIREBRICK); const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(long / .9), at = (k: number, out = 0): V3 => [a[0] + (b[0] - a[0]) * k + (i === 1 ? out : i === 3 ? -out : 0), 0, a[2] + (b[2] - a[2]) * k + (i === 0 ? out : i === 2 ? -out : 0)];
    for (let k = 0; k < n; k++) { const old = r(), by: Paint = { ...SHEET, tint: old < .2 ? [.62, .4, .28] : [.78 + old * .2, .7 + old * .14, .6 + old * .1], grime: .45 + old * .4 }, p = at(k / n), q = at((k + 1) / n), j = at((k + .5) / n, .045); wall(p, j, low, eaves, by); wall(j, q, low, eaves, by); }
  }
  // the gables, the roof and its ridge
  for (const [x, side] of [[x1, 1], [x0, -1]] as const) { const p: V3[] = [[x, eaves, side > 0 ? z1 : z0], [x, eaves, side > 0 ? z0 : z1], [x, top, mid]]; const at = p.map((q) => s.point(q, [side, 0, 0], q[2], q[1], SHEET)); s.tri(at[0]!, at[1]!, at[2]!); }
  const over = .35; for (const [z, side] of [[z1, 1], [z0, -1]] as const) { const e: V3 = [0, eaves - .1, z + side * over], n = 8; for (let i = 0; i < n; i++) { const a = x0 - over + (x1 - x0 + 2 * over) * i / n, b = a + (x1 - x0 + 2 * over) / n, lift = i % 2 ? .025 : 0, old = r(), by: Paint = { ...TIN, tint: old < .25 ? [.6, .38, .27] : [.9, .84, .76] }, q = [[a, e[1] + lift, e[2]], [b, e[1] + lift, e[2]], [b, top + .06 + lift, mid], [a, top + .06 + lift, mid]] as const; if (side > 0) { s.quad(q[0], q[1], q[2], q[3], by); s.quad(q[3], q[2], q[1], q[0], by); } else { s.quad(q[1], q[0], q[3], q[2], by); s.quad(q[2], q[3], q[0], q[1], by); } } }
  s.tube([[x0 - over, top + .1, mid], [x1 + over, top + .1, mid]], .07, IRON, 6, true);
  for (const x of [x0, x1]) for (const z of [z0, z1]) s.box([x - .08, SHELF, z - .08], [x + .08, eaves, z + .08], RED, { bevel: .015 });
  // the door hangs before the wall on its rail; what it leaves open is dark, with one lamp inside
  const h = 2.35, d0 = door.at - door.wide / 2, d1 = door.at + door.wide / 2, slid = d0 + door.open; s.box([x1 - .02, SHELF + .06, d0], [x1 + .055, SHELF + h, d1], DARK); s.box([x1 + .06, SHELF + .08, slid], [x1 + .14, SHELF + h + .05, slid + door.wide], PLANK); for (const y of [.4, 1.25, 2.1]) s.box([x1 + .14, SHELF + y, slid + .04], [x1 + .17, SHELF + y + .1, slid + door.wide - .04], IRON); s.tube([[x1 + .12, SHELF + h + .14, d0 - .1], [x1 + .12, SHELF + h + .14, slid + door.wide + .1]], .035, IRON, 6, true);
  for (const z of lights) { s.box([x1 + .02, eaves - .72, z - .42], [x1 + .07, eaves - .16, z + .42], { scan: 'plain', tint: [1, .72, .38], glow: .32 }); for (const [a, b] of [[z - .46, z - .4], [z - .03, z + .03], [z + .4, z + .46]] as const) s.box([x1 + .02, eaves - .76, a], [x1 + .1, eaves - .12, b], IRON); s.box([x1 + .02, eaves - .78, z - .48], [x1 + .12, eaves - .71, z + .48], IRON); }
  s.tube([[x1, SHELF + h + .75, door.at], [x1 + .55, SHELF + h + .85, door.at]], .022, IRON, 5); s.tube([[x1 + .55, SHELF + h + .66, door.at], [x1 + .55, SHELF + h + .83, door.at]], .17, RED, 10, true); s.lamp({ at: [x1 + .6, SHELF + h + .5, door.at], colour: [1, .66, .34], power: 20, reach: 7, kind: 'lamp' });
}
/** what each engine makes, on the front of the meter house: a dial for each, its number under it. The two that stand point at nothing */
const DIALS = [['1', 0], ['10', 0], ['3', .66], ['5', .8], ['6', .42]] as const;
function meters(s: Shape, x: number, from: number): void {
  s.box([x + .05, SHELF + 1.02, from - .35], [x + .1, SHELF + 2.28, from + DIALS.length * .62 - .1], { scan: 'metal-green', tint: [.7, .85, .78], grime: .6 }, { bevel: .015 });
  for (const [i, [n, k]] of DIALS.entries()) {
    const z = from + (DIALS.length - 1 - i) * .62, y = SHELF + 1.86; s.tube([[x + .1, y, z], [x + .16, y, z]], .235, IRON, 18, true); s.tube([[x + .16, y, z], [x + .165, y, z]], .2, { scan: 'plain', tint: [.62, .58, .48], grime: .3 }, 18, true);
    for (let t = 0; t <= 6; t++) { const a = (-120 + t * 40) * RAD; s.tube([[x + .17, y + Math.cos(a) * .15, z - Math.sin(a) * .15], [x + .17, y + Math.cos(a) * .185, z - Math.sin(a) * .185]], .007, t > 4 ? { scan: 'plain', tint: [.5, .05, .03] } : DARK, 4); }
    const a = (-120 + k * 240) * RAD; s.tube([[x + .178, y - Math.cos(a) * .03, z + Math.sin(a) * .03], [x + .178, y + Math.cos(a) * .15, z - Math.sin(a) * .15]], .009, { scan: 'plain', tint: [.35, .03, .02] }, 4); s.box([x + .1, SHELF + 1.15, z - .17], [x + .125, SHELF + 1.52, z + .17], OCHRE, { bevel: .008 }); number(s, n, x + .04, z, SHELF + 1.21, n.length > 1 ? .055 : .075);
  }
  // a lamp of their own on an arm, so that one can read them after dark
  { const z = from + 1.15; s.tube([[x, SHELF + 2.72, z], [x + .75, SHELF + 2.86, z]], .022, IRON, 5); s.tube([[x + .75, SHELF + 2.66, z], [x + .75, SHELF + 2.84, z]], .16, RED, 10, true); s.tube([[x + .75, SHELF + 2.62, z], [x + .75, SHELF + 2.67, z]], .05, { scan: 'plain', tint: [1, .7, .36], glow: .6 }, 8, true); s.lamp({ at: [x + .85, SHELF + 2.5, z], colour: [1, .7, .4], power: 13, reach: 4.5, kind: 'lamp' }); }
  // the cable that comes in, and a shelf where the figures are written down
  s.tube([[x + .08, SHELF + 2.28, from + .4], [x + .08, SHELF + 2.9, from + .4]], .04, IRON, 6); s.box([x + .05, SHELF + .8, from + .2], [x + .42, SHELF + .86, from + 1.1], WOOD); s.box([x + .12, SHELF + .86, from + .42], [x + .36, SHELF + .885, from + .82], { scan: 'plain', tint: [.55, .5, .4] });
}
/** On posts over the gorge. In its tin roof is a hole, long and narrow like a slot for a letter, and a plate lies over it */
function hut(s: Shape): void {
  const { half: w, deep: d, high: h } = HUT; s.at([HUT.x, ROAD, HUT.z], HUT.turn, () => {
    // (+z looks at the rock, -z over the gorge)
    s.box([-w - .15, -.16, -d - .55], [w + .15, .02, d + .25], PLANK); for (const x of [-w, w]) { s.tube([[x, -.1, -d - .4], [x * .8, -4.6, .5]], .09, WOOD, 7); s.tube([[x, -.1, d], [x, -1.6, d]], .09, WOOD, 7); } for (const z of [-d - .3, .2]) s.box([-w - .1, -.36, z - .08], [w + .1, -.16, z + .08], WOOD);
    const n = 9; for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = a + 2 * w / n, k = .8 + ((i * 7) % 5) * .09, by: Paint = { ...PLANK, tint: [.82 * k, .6 * k, .44 * k] }; if (a > .1 && b < 1.25) { s.box([a, 2.05, d - .05], [b, h, d], by); } else s.box([a, 0, d - .05], [b, h, d], by); s.box([a, 0, -d], [b, .95, -d + .05], by); s.box([a, 1.75, -d], [b, h, -d + .05], by); }
    for (const x of [-w, w]) for (let i = 0; i < 7; i++) { const a = -d + 2 * d * i / 7, k = .78 + ((i * 5) % 4) * .1; s.box([x - .025, 0, a], [x + .025, h + .1, a + 2 * d / 7], { ...PLANK, tint: [.82 * k, .6 * k, .44 * k] }); }
    // her door, shut, and the long window to the gorge
    s.box([.1, .02, d - .03], [1.24, 2.05, d + .02], { ...PLANK, tint: [.42, .5, .44] }); for (const y of [.35, 1.6]) s.box([.14, y, d + .02], [1.2, y + .1, d + .045], WOOD); s.tube([[.28, 1.05, d + .03], [.28, 1.05, d + .09]], .035, IRON, 7, true); s.box([-w + .1, .95, -d], [w - .1, 1.75, -d + .02], { scan: 'plain', tint: [1, .7, .36], glow: .22 });
    for (const x of [-w, w]) for (const z of [-d, d]) s.box([x - .06, -.1, z - .06], [x + .06, h + .12, z + .06], WOOD);
    // the roof falls to the gorge; the slot, and the plate that lies over it a little crooked with a stone on it
    const roof = (z: number): number => h + .32 + (z + d) * .11, z0 = -d - .4, z1 = d + .45, strip = (x0: number, x1: number, a: number, b: number): void => { s.quad([x0, roof(b), b], [x1, roof(b), b], [x1, roof(a), a], [x0, roof(a), a], TIN); s.quad([x0, roof(a) - .02, a], [x1, roof(a) - .02, a], [x1, roof(b) - .02, b], [x0, roof(b) - .02, b], TIN); };
    strip(-w - .3, -.4, z0, z1); strip(-.4, -.3, z0, -.75); strip(-.4, -.3, .7, z1); strip(-.3, w + .3, z0, z1); for (let x = -w - .3; x < w + .3; x += .3) if (Math.abs(x + .3) > .16) s.tube([[x, roof(z0) + .012, z0], [x, roof(z1) + .012, z1]], .016, TIN, 4);
    s.at([-.33, roof(0) + .05, -.02], 7, () => { s.box([-.2, -.012, -.62], [.2, .012, .7], { scan: 'metal-flaking', tint: [1.5, 1.3, 1.05], grime: .25 }); s.box([-.09, .012, .42], [.1, .13, .62], STONE, { bevel: .03 }); });
    // what reads the wind for her: five strips of cloth on a bent rod, long ones and short ones
    s.tube([[w - .1, h + .3, -d + .1], [w - .05, h + 2, -d], [w + .1, h + 2.5, -d - .25], [w + .1, h + 2.55, -d - .9]], .022, IRON, 6);
    s.tube([[-w + .25, h + .1, d + .3], [-w + .25, 1.86, d + .3]], .008, IRON, 4); s.tube([[-w + .25, 1.6, d + .3], [-w + .25, 1.86, d + .3]], .075, { scan: 'plain', tint: [1, .5, .14], glow: .6 }, 10, true); s.lamp({ at: [-w + .25, 1.7, d + .4], colour: [1, .56, .2], power: 12, reach: 5, kind: 'lamp' });
    // a stool by the door, and a step
    s.box([-1.1, .4, d + .3], [-.72, .45, d + .62], WOOD, { bevel: .01 }); for (const x of [-1.05, -.77]) for (const z of [d + .34, d + .58]) s.box([x - .02, 0, z - .02], [x + .02, .4, z + .02], WOOD); s.box([.2, -.03, d + .25], [1.2, .1, d + .6], STONE, { bevel: .02 });
  });
}
/** the students' ground: two rings and a line of chalk on swept stone, three posts wound with rope, and wooden swords on a rack */
function practice(s: Shape): void {
  const ring = (x: number, z: number, r: number): void => { for (let i = 0; i < 30; i++) { if (i % 11 === 7) continue; const a = i / 30 * 2 * Math.PI, b = (i + .92) / 30 * 2 * Math.PI, p = (q: number, k: number): V3 => [x + Math.cos(q) * k, ROAD + .028, z + Math.sin(q) * k]; s.quad(p(a, r - .035), p(b, r - .035), p(b, r + .03), p(a, r + .03), CHALK, { normal: [0, 1, 0] }); } };
  ring(YARD.x - .5, YARD.z + 2.7, 2); ring(YARD.x - .5, YARD.z + 2.7, 1.84);
  // two mats of straw at its edge
  for (const [x, z, t] of [[YARD.x - 2.6, YARD.z - .5, 12], [YARD.x + 1.9, YARD.z - .3, -20]] as const) s.at([x, ROAD, z], t, () => { for (let i = 0; i < 9; i++) s.box([-.75, .01, -.45 + i * .1], [.75, .04, -.36 + i * .1], { scan: 'wood-planks', tint: [2.5 - (i % 3) * .2, 2 - (i % 3) * .16, 1.15], grime: .15 }); for (const e of [-.6, .6]) s.box([e - .02, .035, -.46], [e + .02, .05, .45], WOOD); });
  for (const [i, [x, z]] of POSTS.entries()) { s.tube([[x, ROAD, z], [x, ROAD + 1.72, z]], .11, WOOD, 9, true); for (let y = .75; y < 1.4; y += .055) s.tube(Array.from({ length: 9 }, (_, k): V3 => [x + Math.cos(k / 8 * 2 * Math.PI) * .125, ROAD + y + Math.sin(k + i) * .006, z + Math.sin(k / 8 * 2 * Math.PI) * .125]), .026, { scan: 'wood-planks', tint: [1.9, 1.4, .82], grime: .3 }, 5); s.box([x - .3, ROAD, z - .3], [x + .3, ROAD + .1, z + .3], STONE, { bevel: .03 }); s.tube([[x, ROAD + 1.52, z], [x + .5, ROAD + 1.5, z + (i - 1) * .12]], .045, WOOD, 7, true); for (const q of [1.42, 1.48, 1.54, 1.6]) s.tube(Array.from({ length: 9 }, (_, k): V3 => [x + Math.cos(k / 8 * 2 * Math.PI) * .14, ROAD + q, z + Math.sin(k / 8 * 2 * Math.PI) * .14]), .032, { scan: 'wood-planks', tint: [1.9, 1.4, .82], grime: .3 }, 5); }
  s.at([RACK.x, ROAD, RACK.z], 0, () => { for (const x of [-.8, .8]) s.box([x - .05, 0, -.2], [x + .05, 1.15, .2], RED, { bevel: .01 }); for (const y of [.45, 1.02]) s.box([-.85, y, -.05], [.85, y + .07, .05], RED); for (let i = 0; i < 6; i++) { const x = -.62 + i * .25; s.tube([[x, .04, .09], [x + (i % 2 ? .03 : -.02), 1.85, .07]], .021, i % 3 ? WOOD : { scan: 'wood-planks', tint: [1.5, 1.05, .6], grime: .4 }, 6, true); } });
  s.at([JAR.x, ROAD, JAR.z], 0, () => { s.tube([[0, 0, 0], [0, .12, 0], [0, .4, 0], [0, .56, 0]], .27, { scan: 'plain', tint: [.16, .07, .035], wet: .7, grime: .3 }, 14, true); s.tube([[0, .56, 0], [0, .6, 0]], .29, WOOD, 14, true); });
}
/** the shut gate at the head of the stair that comes up out of the gorge */
function stairGate(s: Shape): void {
  const { x, north, south, high } = STAIR; for (const z of [north, south]) s.box([x - .09, ROAD, z - .09], [x + .09, ROAD + high + .16, z + .09], RED, { bevel: .015 }); for (const y of [.12, 1.1, high]) s.box([x - .03, ROAD + y - .035, north], [x + .03, ROAD + y + .035, south], IRON); for (let z = north + .16; z < south - .05; z += .16) s.tube([[x, ROAD + .12, z], [x, ROAD + high + .1, z]], .015, IRON, 6); s.box([x - .1, ROAD + .95, (north + south) / 2 - .14], [x + .06, ROAD + 1.25, (north + south) / 2 + .14], OCHRE, { bevel: .015 });
}
export function north(b: Block): void {
  const s = b.walls, [house, grease] = SHEDS as [Shed, Shed];
  shed(s, house, { at: -169.4, wide: 1.5, open: 0 }, []); meters(s, house.x1, -167.6); shed(s, grease, { at: -188.7, wide: 2.6, open: 1.5 }, [-185.4]); hut(s); practice(s); if (!lastStair()) stairGate(s);
  // spare feet of rope and iron by the grease shed's door, a line of rags, and a leaf's shape of rust where a pin was taken out
  for (const [i, [x, z]] of BARRELS_NORTH.entries()) b.at([x, ROAD, z], i * 61, () => { s.tube([[0, 0, 0], [0, .86, 0]], .3, i % 2 ? RED : { scan: 'metal-green', tint: [.8, 1, .9], grime: .7 }, 14, true); for (const h of [.06, .43, .8]) s.tube([[0, h - .02, 0], [0, h + .02, 0]], .32, IRON, 14, true); });
  s.at([-229.9, ROAD, -192.8], 0, () => { s.box([-.9, 0, -.3], [.9, .42, .3], WOOD, { bevel: .015 }); for (const [x, z, t] of [[-.5, 0, 8], [.1, .08, -5], [.55, -.05, 14]] as const) s.at([x, .47, z], t, () => { s.tube([[-.26, 0, 0], [.24, 0, 0]], .045, STEEL, 8, true); s.tube([[-.3, 0, 0], [-.26, 0, 0]], .075, STEEL, 8, true); }); });
  for (let i = 0; i < 4; i++) hang(b.washing, i % 2 ? 'towel' : 'check', [-229.2, ROAD + 2.35, -199.5 + i * .85], { seed: 90 + i, near: b.distant ? 0 : 1, smooth: .2 }); s.tube([[-229.2, ROAD + 2.36, -200], [-229.2, ROAD + 2.36, -196]], .008, IRON, 4); for (const z of [-200, -196]) s.tube([[-229.2, ROAD, z], [-229.2, ROAD + 2.4, z]], .04, WOOD, 6);
  for (const z of [-172.5, -191.5, -209.15]) b.draw('lampPost', [edgeAt(z) - .14, ROAD, z], -90, { seed: Math.round(-z), open: true });
  // leaves from the gardens across the gorge: they lie here, and nowhere else on the row
  const r = dice(33); for (let i = 0; i < 90; i++) { const z = -203 - r() * 22, x = -241 + r() * (edgeAt(z) + 240.6), a = r() * 7, k = .035 + r() * .04, y = ROAD + .034; s.quad([x - Math.cos(a) * k, y, z - Math.sin(a) * k], [x + Math.sin(a) * k * .5, y, z - Math.cos(a) * k * .5], [x + Math.cos(a) * k, y + .012, z + Math.sin(a) * k], [x - Math.sin(a) * k * .5, y, z + Math.cos(a) * k * .5], { scan: 'plain', tint: r() < .5 ? [.42, .2, .04] : [.3, .1, .03] }, { normal: [0, 1, 0] }); }
}
export const BARRELS_NORTH: readonly (readonly [number, number])[] = [[-229.9, -186.4], [-229.8, -185.6], [-230.2, -171.9]];
