// What stands about in the sailmakers' yard and isn't out of the kit, drawn and solid out of the same numbers (where.ts): the masts with their sails, the winch, a sail in work, a new mast on trestles,
// the tubs of bark, the rolls of cloth, the fences. For the worker: no pictures, no `document`.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { hash2 } from '../../core/rng';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { knob } from '../carousel-yard/animals';
import { boards } from '../riverside/crossing';
import { FENCES, OWN, ROLLS, SAILS, SECS, SEWN, SPAR, TUBS, WINCH, Y, type Sail } from './where';

type RGB = readonly [number, number, number];
const DYES: Record<Sail['dye'], RGB> = { bark: [.36, .065, .028], ochre: [.5, .24, .06], rust: [.44, .125, .03], raw: [.4, .3, .165] };
const POLE: Paint = { scan: 'wood-dark', tint: [1.15, .82, .52], grime: .4, wet: .2 }, PINE: Paint = { scan: 'wood-planks', tint: [1, .72, .44], grime: .2, wet: .1 }, OLD: Paint = { scan: 'wood-planks', tint: [.62, .44, .3], grime: .6, wet: .2 }, CANE: Paint = { scan: 'plain', tint: [.4, .25, .1], grime: .4, wet: .1 };
const ROPE: Paint = { scan: 'plain', tint: [.5, .38, .2] }, IRON: Paint = { scan: 'plain', tint: [.05, .05, .055], metal: .7, wet: .5 }, INK: Paint = { scan: 'plain', tint: [.03, .025, .02] }, BARK: Paint = { scan: 'plain', tint: [.2, .035, .012], wet: 1 };
const WARM = [1, .62, .28] as const;

/** how far a sail reaches at that height (0 its boom, 1 its top), and how far it stands out before its mast */
const reach = (s: Sail, k: number): number => s.wide * (1 - .52 * k ** 2.6), luff = (s: Sail, k: number): number => -s.wide * (.2 - .08 * k), BATTENS = 8;
/** the two lamps behind each sail, from its mast: how far out and how high over the paving */ const BEHIND = [[1.6, 2.7], [2.6, 5.6]] as const;
/** A junk's sail with its boom at the zero: lengths of cloth sewn side by side, each another shade, blown out a hand's breadth between the battens. Where a lamp hangs behind it the light comes through */
export function cloth(s: Sail, seed: number): Shape {
  const m = new Shape(), lengths = 7, each = 2, n = lengths * each, rows = BATTENS * 3, c = DYES[s.dye];
  const at = (i: number, j: number): V3 => { const k = j / rows, u = i / n, a = luff(s, k), w = reach(s, k), f = (k * BATTENS) % 1; return [a + (w - a) * u, k * s.high + u * .7 * k, .2 * Math.sin(f * Math.PI) * Math.sin(Math.min(1, u * 1.15) * Math.PI) + .22 * Math.sin(u * Math.PI)]; };
  const paint = (i: number, j: number, length: number): Paint => {
    const [x, y] = at(i, j), panel = Math.min(BATTENS - 1, Math.floor(j / 3)), patch = hash2(seed + length * 7, panel + 50) < .08 ? 1.5 : 1, h = (.72 + .45 * hash2(seed + length, 1)) * (.9 + .2 * hash2(seed + i, j + 3)) * (1 - .25 * j / rows) * patch;
    const lit = BEHIND.reduce((sum, [lx, ly]) => sum + Math.exp(-((x - lx) ** 2 + (y + s.boom - ly) ** 2) / 2.6), 0); return { scan: 'plain', tint: [c[0] * h, c[1] * h, c[2] * h], glow: Math.min(.9, .03 + .62 * lit), wet: .1, grime: .5 };
  };
  for (let l = 0; l < lengths; l++) for (const [side, z] of [[1, 0], [-1, -.012]] as const) {
    const p = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: each + 1 }, (_, q) => { const i = l * each + q, v = at(i, j); return m.point([v[0], v[1], v[2] + z], [0, 0, side], 0, 0, paint(i, j, l)); }));
    for (let j = 0; j < rows; j++) for (let q = 0; q < each; q++) { const [a, b, d, e] = [p[j]![q]!, p[j]![q + 1]!, p[j + 1]![q + 1]!, p[j + 1]![q]!]; if (side > 0) { m.tri(a, b, d); m.tri(a, d, e); } else { m.tri(b, a, e); m.tri(b, e, d); } }
  }
  for (let l = 1; l < lengths; l++) m.tube(Array.from({ length: rows / 2 + 1 }, (_, j) => at(l * each, j * 2)), .011, { scan: 'plain', tint: [c[0] * .4, c[1] * .4, c[2] * .4] }, 4);
  for (let b = 0; b <= BATTENS; b++) for (const z of [-.03, .05]) { const k = b / BATTENS, line = Array.from({ length: 7 }, (_, i): V3 => { const u = i / 6, a = luff(s, k) - .12, w = reach(s, k) + .12; return [a + (w - a) * u, k * s.high + u * .7 * k, .22 * Math.sin(u * Math.PI) + z]; }); m.tube(line, b === 0 || b === BATTENS ? .055 : .03, b === 0 || b === BATTENS ? POLE : CANE, 6); }
  return m;
}
/** the sails sway on their masts by a degree or two; his own one stands as high as `up` says (0 folded, 1 hoisted) */
export function sails(up: () => number): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] {
  const turn = new THREE.Matrix4(), size = new THREE.Matrix4(); return [...SAILS, OWN].map((s, k) => ({ shape: cloth(s, k * 31 + 5), at: (secs: number, m: THREE.Matrix4) => {
    const own = s === OWN ? .07 + .93 * up() : 1; m.makeTranslation(s.x, Y + s.boom, s.z).multiply(turn.makeRotationY(s.turn * Math.PI / 180 + .035 * Math.sin(secs * .7 + k * 1.9) * own)).multiply(size.makeScale(1, own, 1));
  } }));
}
/** The winch's way: he turns it, and the sail goes up in seven seconds, hand over hand; it comes down in three */
export class Hoist { up = 0; to = 0; tick(dt: number): boolean { const was = this.up; this.up = this.to > this.up ? Math.min(1, this.up + dt / SECS) : Math.max(0, this.up - dt / 3); return was !== this.up; } get seen(): number { const pulls = this.up * 9, k = Math.floor(pulls), f = pulls - k; return (k + f * f * (3 - 2 * f)) / 9; } }

function mast(s: Shape, q: Sail): void {
  s.at([q.x, Y, q.z], q.turn, () => {
    const top = q.boom + q.high + 1.1; s.tube([[0, 0, -.12], [0, top * .5, -.12], [0, top, -.12]], .13, POLE, 10); s.box([-.42, 0, -.54], [.42, .3, .3], OLD, { bevel: .03 }); s.box([-.3, .3, -.42], [.3, .52, .18], OLD, { bevel: .03 }); knob(s, [0, top + .06, -.12], .11, .7);
    // the halyard, and two stays into the paving
    s.tube([[.1, .5, -.02], [.1, top - .1, -.05]], .012, ROPE, 4); for (const [x, z] of [[-2.2, -1.7], [1.5, -2.6]] as const) { s.tube([[0, top - .5, -.12], [x, .05, z]], .012, ROPE, 4); s.tube([[x, 0, z], [x, .16, z]], .05, IRON, 6, true); }
    // two lamps behind it, so that the light comes through
    for (const [x, y] of BEHIND) { s.tube([[0, y + .5, -.12], [x, y + .5, -1.1]], .018, POLE, 5); s.tube([[x, y + .5, -1.1], [x, y + .2, -1.1]], .008, INK, 4); knob(s, [x, y + .12, -1.1], .09, 1); s.lamp({ at: [x, y, -1.1], colour: WARM, power: 46, reach: 10, kind: 'lamp' }); }
  });
}
function winch(s: Shape): void {
  s.at([WINCH.x, Y, WINCH.z], WINCH.turn, () => {
    for (const x of [-.55, .55]) { s.box([x - .06, 0, -.4], [x + .06, .16, .4], OLD); s.tube([[x, .1, -.3], [x, .95, 0]], .05, POLE, 6); s.tube([[x, .1, .3], [x, .95, 0]], .05, POLE, 6); } s.tube([[-.75, .82, 0], [.75, .82, 0]], .14, PINE, 12, true); for (let i = 0; i < 9; i++) s.tube(Array.from({ length: 9 }, (_, j): V3 => [-.3 + i * .07, .82 + Math.cos(j / 4 * Math.PI) * .155, Math.sin(j / 4 * Math.PI) * .155]), .018, ROPE, 4);
    for (const x of [-.75, .75]) for (const a of [.4, 1.97]) s.tube([[x, .82 - Math.sin(a) * .5, -Math.cos(a) * .5], [x, .82 + Math.sin(a) * .5, Math.cos(a) * .5]], .025, POLE, 5, true);
  });
}
function sewn(s: Shape): void {
  s.at([SEWN.x, Y, SEWN.z], SEWN.turn, () => {
    const c = DYES.raw, n = 14, m = 5; for (const x of [-2.2, 0, 2.2]) { s.box([x - .05, SEWN.up - .24, -1], [x + .05, SEWN.up - .16, 1], OLD); for (const z of [-1, 1]) for (const k of [-1, 1]) s.tube([[x + k * .2, 0, z], [x, SEWN.up - .2, z]], .03, POLE, 5); }
    const at = (i: number, j: number): V3 => { const u = i / n * 2 - 1, v = j / m * 2 - 1, over = Math.max(0, Math.abs(v) - .82) * 2.6; return [u * SEWN.hx, SEWN.up - over * .9 - .05 * Math.cos(u * 7.4) ** 2, v * SEWN.hz]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const h = .9 + .2 * hash2(i, 3), p: Paint = { scan: 'plain', tint: [c[0] * h, c[1] * h, c[2] * h], wet: 0 }; s.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), p); }
    for (const [x, z] of [[-1.7, .3], [.4, -.5], [1.9, .4]] as const) s.tube([[x, SEWN.up, z], [x, SEWN.up + .09, z]], .06, ROPE, 8, true);
  });
  s.at([SEWN.x, Y, SEWN.z], SEWN.turn, () => { for (const x of [-3.15, 3.15]) { s.tube([[x, 0, 0], [x, 2.5, 0]], .035, POLE, 6); s.tube([[x, 2.45, 0], [x * .8, 2.45, 0]], .016, POLE, 5); knob(s, [x * .8, 2.28, 0], .08, 1); s.lamp({ at: [x * .8, 2.1, 0], colour: WARM, power: 26, reach: 7, kind: 'lamp' }); } });
}
export function spar(s: Shape): void {
  const { a: [ax, az], b: [bx, bz], up, r } = SPAR, long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI;
  s.at([ax, Y, az], turn, () => {
    s.tube([[0, up, 0], [long * .5, up, 0]], r, PINE, 12, true);
    s.tube([[long * .5, up, 0], [long, up, 0]], r * .84, PINE, 12, true);
    const frames = [1, long / 2, long - 1];
    for (const x of frames) {
      s.box([x - .06, up - r - .14, -.5], [x + .06, up - r, .5], OLD);
      for (const z of [-.4, .4]) for (const k of [-1, 1])
        s.tube([[x + k * .24, 0, z], [x, up - r - .08, z]], .035, POLE, 5);
    }
    // The mast and the trestles are one continuous obstacle. Fit the
    // shavings tray down inside that footprint, leaving daylight between
    // the toe rails and the edge boards so the legs still read.
    s.box([.03, .093, -.437], [long - .03, .131, .437], OLD);
    for (const e of [-1, 1]) {
      const z = e * .454;
      for (const y of [.065, .396])
        s.box([0, y, z - .034], [long, y + .133, z + .034], y < .3 ? OLD : PINE);
      const stop = e < 0 ? -.014 : long + .014;
      s.box([stop - .028, .064, -.485], [stop + .028, .539, .485], OLD);
      s.box([stop - .028, .54, -.49], [stop + .028, .591, .49], PINE);
      for (const x of [.085, ...frames, long - .085]) {
        s.box([x - .036, 0, z - .042], [x + .036, .537, z + .042], POLE);
        s.box([x - .049, .441, z - .045], [x + .049, .482, z + .045], IRON);
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = hash2(i, 1) * long, z = (hash2(i, 2) - .5) * 1.5;
      const y = z > -.437 && z < .407 && x > .03 && x < long - .15 ? .132 : 0;
      s.box([x, y, z], [x + .12, y + .015, z + .03], PINE);
    }
  });
}
function tubs(s: Shape): void {
  for (const [x, z, r] of TUBS) s.at([x, Y, z], 0, () => { const n = 16; s.tube([[0, 0, 0], [0, .4, 0], [0, .8, 0]], r, OLD, n); for (const y of [.18, .62]) s.tube(Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos(i / n * 6.2832) * (r + .012), y, Math.sin(i / n * 6.2832) * (r + .012)]), .02, IRON, 5); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; s.quad([Math.cos(b) * r, .7, Math.sin(b) * r], [Math.cos(a) * r, .7, Math.sin(a) * r], [0, .7, 0], [0, .7, 0], BARK, { normal: [0, 1, 0] }); } s.tube([[r * .3, .5, 0], [r * 1.1, 1.5, .2]], .03, POLE, 6, true); });
}
function rolls(s: Shape): void {
  const c = [DYES.raw, DYES.bark, DYES.ochre, DYES.rust]; for (const [k, [x, z, turn, n]] of ROLLS.entries()) s.at([x, Y, z], turn, () => { for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) { const u = (i - (n - row - 1) / 2) * .36, d = c[(i + row * 2 + k) % 4]!; s.tube([[-.95 + .06 * hash2(i, row), .18 + row * .31, u], [.95, .18 + row * .31, u]], .175, { scan: 'plain', tint: d, wet: .05 }, 10, true); } });
}
export function drawn(b: Block): void { const s = b.walls; for (const q of [...SAILS, OWN]) mast(s, q); winch(s); sewn(s); spar(s); tubs(s); rolls(s); const r = dice(83); for (const f of FENCES) boards(s, f, r); }

const turned = (x: number, z: number, turn: number, hx: number, hz: number, high: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x, y: Y + high / 2, z, hx, hy: high / 2, hz, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
const along = (ax: number, az: number, bx: number, bz: number, half: number, high: number): Solid => turned((ax + bx) / 2, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax) * 180 / Math.PI, Math.hypot(bx - ax, bz - az) / 2 + .05, half, high);
export const also = (): Solid[] => [
  ...[...SAILS, OWN].flatMap((q) => [turned(q.x, q.z, q.turn, .42, .42, .52), turned(q.x, q.z, q.turn, .16, .16, q.boom + q.high)]), turned(WINCH.x, WINCH.z, WINCH.turn, .8, .42, 1.1), turned(SEWN.x, SEWN.z, SEWN.turn, SEWN.hx, SEWN.hz, SEWN.up),
  along(...SPAR.a, ...SPAR.b, .5, SPAR.up + SPAR.r), ...TUBS.map(([x, z, r]) => turned(x, z, 0, r * .9, r * .9, .8)), ...ROLLS.map(([x, z, t, n]) => turned(x, z, t, .98, n * .18, n * .31 + .05)), ...FENCES.map(([[ax, az], [bx, bz]]) => along(ax, az, bx, bz, .06, 2.7)),
];
