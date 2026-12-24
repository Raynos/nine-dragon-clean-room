// What stands about in the noodle makers' yard and isn't out of the kit, drawn and solid out of the same numbers (where.ts): the frames with the noodles, the tables, the pots on their fires, the lamps
// behind the curtains, the fences. For the worker: no pictures, no `document`.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { knob } from '../carousel-yard/animals';
import { boards } from '../riverside/crossing';
import { side } from '../lantern-yard/where';
import { FENCES, FRAMES, GLOWS, HOUSES, POTS, PULL, RACK, TABLES, Y, type Frame } from './where';

const NOODLE: Paint = { scan: 'plain', tint: [.86, .76, .52], wet: .1, glow: .07 }, SHADE: Paint = { scan: 'plain', tint: [.66, .55, .34], wet: .1, glow: .05 }, CANE: Paint = { scan: 'plain', tint: [.46, .3, .12], grime: .4, wet: .1 }, POLE: Paint = { scan: 'wood-dark', tint: [1.1, .78, .5], grime: .4, wet: .2 }, OLD: Paint = { scan: 'wood-planks', tint: [.62, .44, .3], grime: .6, wet: .2 };
const BRICK: Paint = { scan: 'tile-worn', tint: [.7, .36, .24], grime: .8, wet: .2 }, IRON: Paint = { scan: 'plain', tint: [.05, .05, .055], metal: .7, wet: .5 }, KERBS: Paint = { scan: 'concrete-stained', tint: [.8, .74, .64], grime: .7, wet: .3 }, FLOUR: Paint = { scan: 'plain', tint: [.82, .78, .68], wet: 0 }, INK: Paint = { scan: 'plain', tint: [.03, .025, .02], wet: .2 }, EMBER: Paint = { scan: 'plain', tint: [1, .28, .05], glow: 2.2 };
const WARM = [1, .62, .28] as const;

/** the noodles between their two sticks, with the upper one at the zero: threads side by side, some a little thicker, here and there a gap; before and behind */
function threads(s: Shape, seed: number): void {
  const W = RACK.wide / 2, n = 44;
  for (const [layer, z] of [[0, .035], [1, -.035]] as const) for (let i = 0; i < n; i++) {
    const r = hash2(seed + layer * 57, i), x = -W + (i + .5) * RACK.wide / n + (r - .5) * .014, w = .009 + .007 * hash2(seed, i + 90), l = RACK.long + .02 * r; if (hash2(seed + 7, i + layer * 100) < .04) continue; const p = r < .3 ? SHADE : NOODLE;
    if (layer) s.quad([x + w, -l, z], [x - w, -l, z], [x - w, 0, z], [x + w, 0, z], p); else s.quad([x - w, -l, z], [x + w, -l, z], [x + w, 0, z], [x - w, 0, z], p);
  }
  for (const y of [0, -RACK.long]) s.tube([[-W - .06, y, 0], [W + .06, y, 0]], .022, CANE, 6);
}
/** what holds them: two pairs of poles, tied where they cross, and the beam in the crossing */
function stand(s: Shape): void {
  const W = RACK.wide / 2 + .1, H = RACK.up; for (const x of [-W, W]) { for (const k of [-1, 1]) s.tube([[x, 0, k * RACK.deep], [x, H + .16, -k * .05]], .026, POLE, 6); s.tube([[x - .035, H - .02, 0], [x + .035, H - .02, 0]], .05, CANE, 7, true); s.tube([[x, .34, -RACK.deep * .82], [x, .34, RACK.deep * .82]], .018, POLE, 5); }
  s.tube([[-W - .1, H + .03, 0], [W + .1, H + .03, 0]], .028, POLE, 6);
}
const FAR = FRAMES.filter((f) => !f.sways), NEAR = FRAMES.filter((f) => f.sways);
/** those in the yard's middle, in the wind that comes through the passage: they hang from their beam and swing a hand's breadth, one after the other */
export function curtains(): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] {
  const lean = new THREE.Matrix4(), turn = new THREE.Matrix4(); return NEAR.map((f, k) => {
    const shape = new Shape(); threads(shape, k + 40); const t = f.turn * Math.PI / 180;
    return { shape, at: (secs: number, m: THREE.Matrix4) => { m.makeTranslation(f.x, Y + RACK.up, f.z).multiply(turn.makeRotationY(t)).multiply(lean.makeRotationX(.035 * Math.sin(secs * 1.1 - f.x * .7 + f.z * .3) + .02 * Math.sin(secs * 2.3 + k))); } };
  });
}
/** the rope of dough between the two men: it swings, and at every turn it is folded and pulled again */
export function rope(): { shape: Shape; at(s: number, m: THREE.Matrix4): void } {
  const { a: [ax, az], b: [bx, bz], up } = PULL, long = Math.hypot(bx! - ax!, bz! - az!) - .7, s = new Shape(), turn = new THREE.Matrix4(), swing = new THREE.Matrix4(), t = Math.atan2(-(bz! - az!), bx! - ax!);
  for (let i = 0; i < 12; i++) { const off = (i - 5.5) * .017, deep = .3 + .06 * hash2(i, 3); s.tube(Array.from({ length: 11 }, (_, k): V3 => { const u = k / 10; return [(u - .5) * long, -Math.sin(u * Math.PI) * deep, off * (1 + 1.6 * Math.sin(u * Math.PI))]; }), .009, i % 3 ? NOODLE : SHADE, 4); }
  return { shape: s, at: (secs: number, m: THREE.Matrix4) => { m.makeTranslation((ax! + bx!) / 2, Y + up, (az! + bz!) / 2).multiply(turn.makeRotationY(t)).multiply(swing.makeRotationX(.75 * Math.sin(secs * 2.6))); } };
}
function tables(s: Shape): void {
  for (const [k, [x, z, turn, has]] of TABLES.entries()) s.at([x, Y, z], turn, () => {
    s.box([-1, .78, -.42], [1, .85, .42], OLD, { bevel: .015 }); for (const u of [-.88, .88]) for (const v of [-.32, .32]) s.box([u - .04, 0, v - .04], [u + .04, .78, v + .04], POLE); s.box([-.86, .2, -.03], [.86, .27, .03], POLE);
    s.quad([-.9, .853, .38], [.3 + .1 * k, .853, .38], [.3, .853, -.36], [-.9, .853, -.36], FLOUR, { normal: [0, 1, 0] });
    if (has === 'dough') for (const [u, v, r] of [[-.6, .05, .17], [-.15, -.12, .15], [.25, .1, .16], [.68, -.05, .14]] as const) s.tube([[u, .85, v], [u, .87, v], [u, .85 + r * .7, v], [u, .85 + r, v], [u, .85 + r * 1.1, v]].map((p) => p as unknown as V3), r, FLOUR, 11, true);
    if (has === 'coils') for (let i = 0; i < 8; i++) { const u = -.8 + (i % 4) * .5, v = i < 4 ? -.18 : .2; for (const [r, y] of [[.15, .87], [.1, .9], [.13, .925]] as const) s.tube(Array.from({ length: 11 }, (_, j): V3 => [u + Math.cos(j / 5 * Math.PI) * r, y + .006 * Math.sin(j * 2 + i), v + Math.sin(j / 5 * Math.PI) * r]), .022, i % 3 ? NOODLE : SHADE, 5); }
    if (has === 'flour') { s.tube([[-.5, .85, 0], [-.5, .9, 0], [-.5, 1.03, 0]], .22, CANE, 12, true); s.tube([[-.5, 1, 0], [-.5, 1.05, 0], [-.5, 1.12, 0], [-.5, 1.15, 0]], .17, FLOUR, 10, true); s.tube([[.1, .9, -.1], [.75, .9, .12]], .035, POLE, 8, true); }
  });
}
function pots(s: Shape): void {
  for (const [x, z, r] of POTS) s.at([x, Y, z], 0, () => {
    const w = r + .16; s.box([-w, 0, -w], [w, .62, w], BRICK, { bevel: .03 }); s.box([-.17, .1, w - .01], [.17, .36, w + .012], INK); for (let i = 0; i < 5; i++) s.tube([[-.13 + i * .065, .13, w + .02], [-.12 + i * .06, .2 + .06 * hash2(i, 9), w + .02]], .025, EMBER, 5, true);
    s.tube([[0, .6, 0], [0, .64, 0], [0, .86, 0]], r, IRON, 18); s.tube(Array.from({ length: 19 }, (_, i): V3 => [Math.cos(i / 9 * Math.PI) * r, .86, Math.sin(i / 9 * Math.PI) * r]), .025, IRON, 6); const m = 14; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2, b = (i + 1) / m * Math.PI * 2; s.quad([Math.cos(b) * r, .8, Math.sin(b) * r], [Math.cos(a) * r, .8, Math.sin(a) * r], [0, .8, 0], [0, .8, 0], { scan: 'plain', tint: [.4, .33, .2], wet: 1 }, { normal: [0, 1, 0] }); }
    s.lamp({ at: [0, .5, w + .5], colour: [1, .32, .08], power: 20, reach: 6, kind: 'lamp' });
  });
}
function glows(s: Shape): void {
  for (const [x, up, z] of GLOWS) s.at([x, Y, z], 0, () => { s.tube([[0, 0, 0], [0, up + .2, 0]], .03, POLE, 6); s.tube([[0, up + .16, 0], [.24, up + .16, 0]], .014, POLE, 5); s.tube([[.22, up + .16, 0], [.22, up + .06, 0]], .008, INK, 4); knob(s, [.22, up, 0], .07, 1); s.lamp({ at: [.22, up - .25, 0], colour: WARM, power: 38, reach: 9, kind: 'lamp' }); });
}
/** the two pump houses, of the city's bare concrete: tiles to his chest, windows of wired glass with the light of the pumps behind them, a pipe along the top and a lamp over each */
function pumphouses(s: Shape): void {
  const TILE: Paint = { scan: 'tile-worn', tint: [.5, .82, .66], wet: .5, grime: .7 }, RED: Paint = { scan: 'plain', tint: [.5, .06, .03], grime: .4, wet: .4 }, PIPE: Paint = { scan: 'metal-green', tint: [.5, .62, .5], grime: .6, wet: .6 };
  for (const [h, faces] of [[HOUSES.gauge, ['w', 's', 'n', 'e']], [HOUSES.pumps, ['s', 'e']]] as const) for (const f of faces) {
    const { left: [ax, az], right: [bx, bz] } = side(h, f), wide = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round((wide - 1.4) / 1.9));
    s.at([ax, Y, az], Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, () => {
      s.box([-.03, -.1, -.1], [wide + .03, 1.12, .03], TILE, { skip: 'y' }); s.box([-.05, 1.12, -.1], [wide + .05, 1.2, .07], RED, { bevel: .015 });
      for (let i = 0; i < n; i++) { const x = wide / 2 + (i - (n - 1) / 2) * 1.9; s.box([x - .58, 1.42, -.08], [x + .58, 2.12, .02], { scan: 'plain', tint: i % 2 ? [.98, .56, .2] : [.9, .66, .34], glow: .62 }); s.box([x - .66, 1.36, -.08], [x + .66, 1.42, .1], KERBS); s.box([x - .64, 2.12, -.08], [x + .64, 2.18, .07], INK); for (let k = -3; k <= 3; k++) s.tube([[x + k * .17, 1.42, .05], [x + k * .17, 2.12, .05]], .012, INK, 4); s.tube([[x - .58, 1.77, .05], [x + .58, 1.77, .05]], .012, INK, 4); }
      s.tube([[-.05, 2.55, .14], [wide + .05, 2.55, .14]], .075, PIPE, 8); for (const x of [.3, wide - .3]) s.box([x - .05, 2.42, -.05], [x + .05, 2.68, .24], IRON);
      s.tube([[wide / 2, 2.8, 0], [wide / 2, 2.84, .5]], .018, INK, 5); knob(s, [wide / 2, 2.74, .5], .08, 1); s.lamp({ at: [wide / 2, 2.55, .62], colour: WARM, power: 26, reach: 8, kind: 'lamp' });
    });
  }
}
export function drawn(b: Block): void {
  const s = b.walls; for (const f of FRAMES) s.at([f.x, Y, f.z], f.turn, () => { stand(s); }); for (const [k, f] of FAR.entries()) s.at([f.x, Y + RACK.up, f.z], f.turn, () => { threads(s, k); });
  tables(s); pots(s); glows(s); pumphouses(s); const r = dice(61); for (const f of FENCES) boards(s, f, r);
}

const turned = (x: number, z: number, turn: number, hx: number, hz: number, high: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
const along = (ax: number, az: number, bx: number, bz: number): Solid => turned((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, Math.hypot(bx - ax, bz - az) / 2 + .05, .06, 2.7);
const solid = ({ x, z, turn }: Frame): Solid => turned(x, z, turn, RACK.wide / 2 + .1, .12, RACK.up);
export const also = (): Solid[] => [...FRAMES.map(solid), ...TABLES.map(([x, z, t]) => turned(x, z, t, 1, .42, .85)), ...POTS.map(([x, z, r]) => turned(x, z, 0, r + .16, r + .16, .9)), ...GLOWS.map(([x, , z]) => turned(x, z, 0, .05, .05, 2.6)), ...FENCES.map(([[ax, az], [bx, bz]]) => along(ax, az, bx, bz))];
