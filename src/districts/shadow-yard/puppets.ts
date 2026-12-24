// The puppets of the shadow play: flat, cut out of leather and stained, with light in their cuts. They are moved a finger's breadth before the glowing sheet, so that one sees them black, with colour
// where the leather is thin. A play has no words and lasts as long as SECS: a boat goes out under the moon, a dragon hunts the pearl, two with swords meet, and it begins again.
import * as THREE from 'three/webgpu';
import { Shape, type Paint } from '../../look/parts/shape';
import { PLAY, SELF, STAGE, Y } from './where';

export const SECS = 54; /** s without a blow until they go on */ const QUIET = 3;
const INK: Paint = { scan: 'plain', tint: [.018, .01, .006], grime: 0 }, ROSE: Paint = { scan: 'plain', tint: [.9, .1, .05], glow: .16 }, JADE: Paint = { scan: 'plain', tint: [.08, .62, .32], glow: .14 }, GOLD: Paint = { scan: 'plain', tint: [1, .62, .16], glow: .3 };
type P2 = readonly [x: number, y: number];
/** 1, or -1 while a piece is cut the other way round: a mirrored one would show its back, which nobody draws */ let way = 1;
/** a flat piece, seen from the front (+z), `at` so far before the others */
export function cut(s: Shape, line: readonly P2[], paint: Paint, holes: readonly (readonly P2[])[] = [], at = 0): void {
  const v = (l: readonly P2[]): THREE.Vector2[] => l.map(([x, y]) => new THREE.Vector2(x * way, y)), out = v(line), ins = holes.map(v); if (THREE.ShapeUtils.isClockWise(out)) out.reverse(); for (const h of ins) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...out, ...ins.flat()], first = all.map((p) => s.point([p.x, p.y, at], [0, 0, 1], p.x, p.y, paint)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(out, ins) as [number, number, number][]) s.tri(first[a]!, first[b]!, first[c]!);
}
export const round = (x: number, y: number, r: number, n = 14, squash = 1): P2[] => Array.from({ length: n }, (_, i): P2 => { const a = i / n * 6.2832; return [x + Math.cos(a) * r, y + Math.sin(a) * r * squash]; });
const shape = (draw: (s: Shape) => void, flip = false): Shape => { const s = new Shape(); way = flip ? -1 : 1; try { draw(s); } finally { way = 1; } return s; };

const boat = (): Shape => shape((s) => {
  cut(s, [[-1.2, .12], [-.95, -.05], [-.7, -.2], [.62, -.2], [.98, -.02], [1.3, .34], [1.05, .22], [.6, .1], [-.8, .08]], INK, [[[-.6, -.02], [-.6, -.1], [.5, -.1], [.62, -.02]]]); cut(s, [[-.6, -.1], [.5, -.1], [.62, -.02], [-.6, -.02]], ROSE, [], -.004);
  // the hooped roof, with its mat's cuts
  cut(s, [[-.62, .08], [-.58, .5], [-.4, .68], [-.02, .72], [.24, .6], [.3, .08]], INK, [[[-.46, .16], [-.44, .46], [-.3, .56], [-.2, .57], [-.2, .16]], [[-.1, .16], [-.1, .58], [.08, .54], [.15, .46], [.17, .16]]]); cut(s, [[-.46, .16], [-.44, .46], [-.3, .56], [-.2, .57], [-.2, .16]], GOLD, [], -.004); cut(s, [[-.1, .16], [-.1, .58], [.08, .54], [.15, .46], [.17, .16]], GOLD, [], -.004);
  // the boatman with his hat and the long oar, and a lantern at the bow
  cut(s, [[.52, .1], [.56, .56], [.5, .8], [.62, .98], [.78, .92], [.8, .6], [.84, .12], [.72, .12], [.68, .5], [.64, .12]], INK); cut(s, [[.36, 1.02], [.68, 1.24], [.98, 1], [.68, 1.05]], INK); cut(s, round(.68, .99, .085), INK); cut(s, [[.74, .84], [1.02, .66], [1, .6], [.72, .74]], INK); cut(s, [[.88, 1.12], [1.62, -.42], [1.7, -.38], [.94, 1.15]], INK);
  cut(s, [[1.2, .3], [1.26, .82], [1.42, .84], [1.42, .8], [1.3, .78], [1.24, .28]], INK); cut(s, round(1.42, .66, .115), GOLD); cut(s, [[1.36, .77], [1.48, .77], [1.48, .8], [1.36, .8]], INK, [], .002);
});
const waves = (k: number): Shape => shape((s) => { const n = 60, w = STAGE.half + .9, top = (x: number): number => .16 + .1 * Math.abs(Math.sin(x * 2.1 + k)) ** .7 + .03 * Math.sin(x * 7 + k); cut(s, [...Array.from({ length: n + 1 }, (_, i): P2 => { const x = -w + 2 * w * i / n; return [x, top(x)]; }), [w, -.5], [-w, -.5]], k ? { scan: 'plain', tint: [.05, .035, .03] } : INK); });
/** it looks to -x */
const head = (flip: boolean): Shape => shape((s) => {
  cut(s, [[-.98, -.06], [-.94, .1], [-.7, .16], [-.56, .3], [-.5, .56], [-.4, .36], [-.2, .72], [-.16, .4], [.14, .66], [.1, .36], [.42, .4], [.26, .14], [.46, 0], [.24, -.12], [.34, -.38], [.02, -.28], [-.18, -.42], [-.3, -.26], [-.72, -.38], [-.88, -.32], [-.6, -.2], [-.42, -.06], [-.7, -.04], [-.84, -.12]], INK, [round(-.36, .14, .075), [[-.06, .2], [.12, .24], [.08, .08], [-.08, .04]], [[-.1, -.06], [.12, -.02], [.1, -.16], [-.06, -.18]]]);
  cut(s, round(-.36, .14, .075), GOLD, [], -.004); cut(s, [[-.06, .2], [.12, .24], [.08, .08], [-.08, .04]], ROSE, [], -.004); cut(s, [[-.1, -.06], [.12, -.02], [.1, -.16], [-.06, -.18]], JADE, [], -.004); cut(s, [[-.9, .06], [-1.3, .3], [-1.5, .22], [-1.28, .22], [-.92, 0]], INK); cut(s, [[-.8, -.32], [-1.1, -.62], [-1.36, -.6], [-1.12, -.54], [-.86, -.28]], INK);
}, flip);
const ring = (i: number, r: number): Shape => shape((s) => { const c = i % 2 ? JADE : ROSE; cut(s, [...round(0, 0, r, 18)], INK, [round(0, -.02, r * .62, 12)]); cut(s, round(0, -.02, r * .62, 12), c, [], -.004); cut(s, round(0, -.02, r * .22, 8), INK, [], .002); for (const a of [.9, 1.57, 2.24]) cut(s, [[Math.cos(a - .24) * r * .95, Math.sin(a - .24) * r * .95], [Math.cos(a + .1) * r * 1.42, Math.sin(a + .1) * r * 1.42], [Math.cos(a + .24) * r * .95, Math.sin(a + .24) * r * .95]], INK); if (i % 4 === 1) cut(s, [[-.1, -r * .8], [-.24, -r * 1.5], [-.38, -r * 1.55], [-.2, -r * 1.75], [.02, -r * 1.5], [.1, -r * .8]], INK); });
const pearl = (): Shape => shape((s) => { cut(s, round(0, 0, .17, 16), GOLD); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832; cut(s, [[Math.cos(a) * .2, Math.sin(a) * .2], [Math.cos(a + .5) * .42, Math.sin(a + .5) * .42], [Math.cos(a + .42) * .2, Math.sin(a + .42) * .2]], ROSE); } });
/** one with a sword, looking to -x: the body in its long coat, the foot at the origin */
const fighter = (hat: boolean, flip: boolean): Shape => shape((s) => {
  cut(s, [[-.16, 1.02], [-.24, 1.36], [-.13, 1.62], [.12, 1.64], [.25, 1.4], [.22, 1.04], [.46, .42], [.62, .1], [.28, .2], [.24, 0], [.04, 0], [.06, .34], [-.16, .7], [-.4, .36], [-.5, 0], [-.74, 0], [-.7, .06], [-.6, .08], [-.5, .46]], INK, [[[-.08, 1.12], [-.12, 1.36], [-.05, 1.5], [.08, 1.5], [.13, 1.36], [.1, 1.12]], [[.16, .8], [.26, .5], [.36, .3], [.22, .4], [.12, .62]]]);
  cut(s, [[-.08, 1.12], [-.12, 1.36], [-.05, 1.5], [.08, 1.5], [.13, 1.36], [.1, 1.12]], hat ? ROSE : JADE, [], -.004); cut(s, [[.16, .8], [.26, .5], [.36, .3], [.22, .4], [.12, .62]], GOLD, [], -.004); cut(s, round(-.03, 1.77, .13), INK);
  if (hat) { cut(s, [[-.42, 1.8], [-.02, 2.06], [.36, 1.78], [-.02, 1.88]], INK); cut(s, [[.06, 1.62], [.3, 1.66], [.66, 1.5], [.92, 1.58], [.68, 1.4], [.34, 1.52], [.1, 1.5]], ROSE); } else { cut(s, [[-.06, 1.88], [-.02, 2.04], [.08, 2.06], [.1, 1.9]], INK); cut(s, [[.06, 1.84], [.34, 1.7], [.42, 1.42], [.26, 1.62], [.08, 1.72]], INK); }
}, flip);
/** the arm with the sword, about the shoulder, stretched to -x */
const arm = (flip: boolean): Shape => shape((s) => { cut(s, [[.05, .08], [-.4, .07], [-.56, .05], [-.56, -.04], [-.3, -.18], [.04, -.1]], INK); cut(s, [[-.52, .11], [-.58, .11], [-.6, -.1], [-.54, -.1]], INK); cut(s, [[-.58, .035], [-1.52, .02], [-1.62, 0], [-1.5, -.025], [-.58, -.015]], INK); }, flip);

export interface Mover { shape: Shape; at(seconds: number, to: THREE.Matrix4): void }
const EDGE = STAGE.wings - .85, MID = (STAGE.low + STAGE.high) / 2, ease = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const turn = new THREE.Matrix4(), lean = new THREE.Matrix4();
/** on the sheet: `x` to the right of whoever watches, `y` over the paving, `near` how far before it, leaning by `a` */
function place(m: THREE.Matrix4, x: number, y: number, near: number, a = 0, size = 1): THREE.Matrix4 {
  m.makeTranslation(STAGE.x - x, Y + y, PLAY - .03 - near).multiply(turn.makeRotationY(Math.PI)); if (a) m.multiply(lean.makeRotationZ(a)); return m.multiply(lean.makeScale(size, size, size));
}
/** whatever comes out of the wing comes from afar: so near the edge it is no larger than the curtain is wide. `reach`: how far it goes from its own middle at size 1 */
const fits = (x: number, reach: number, size: number): number => Math.min(size, Math.max(.3, (STAGE.wings - .02 - Math.abs(x)) / reach));
/** how far into the scene it is, or null: from, to (s of the play) */
const scene = (seconds: number, from: number, to: number): number | null => { const t = seconds % SECS; return t >= from && t < to ? t - from : null; };
const SEA = [0, 19] as const, HUNT = [19, 37] as const, DUEL = [37, SECS] as const, SEGMENTS = 11;
/** (whoever is not in the play waits behind the left wing) */ const waits = (m: THREE.Matrix4, near = 0): THREE.Matrix4 => place(m, -EDGE, MID, near, 0, .5);
/** where the dragon's head is after `t` seconds, and with it each part of him a little later */
const hunts = (t: number): readonly [number, number] => { const k = t * .62; return [EDGE - 1.2 * t + 2.3 * Math.sin(k * 1.3) * ease(t / 3), MID + 1.25 * Math.sin(k * 2.1 + .6) - .1]; };
const inside = (x: number): number => Math.min(EDGE, Math.max(-EDGE, x));
/** The clock of the play. Whoever moves the puppets sees him over the sheet: when he strikes in the yard, they stop where they are, and go on once it has been quiet for a while */
export class Clock {
  /** s of the play */ now = 0; private pace = 1; private quiet: number = QUIET;
  tick(dt: number, blow: boolean): void { this.quiet = blow ? 0 : this.quiet + dt; const to = this.quiet < QUIET ? 0 : 1; this.pace += Math.max(-dt * 6, Math.min(dt * 1.2, to - this.pace)); this.now += dt * this.pace; }
}
export function puppets(clock?: Clock): Mover[] {
  const all = made(); return clock ? all.map(({ shape: of, at }) => ({ shape: of, at: (_, m) => at(clock.now, m) })) : all;
}
function made(): Mover[] {
  const near = (i: number): number => .012 * i;
  return [
    ...[0, 1].map((k): Mover => ({ shape: waves(k), at: (s, m) => { const t = scene(s, ...SEA), up = t === null ? 0 : ease(t / 2) * ease((SEA[1] - t) / 2); place(m, .5 * Math.sin(s * .5 + k * 2), STAGE.low - .32 + up * (.42 + k * .16), k ? 0 : .06); } })),
    { shape: boat(), at: (s, m) => { const t = scene(s, ...SEA); if (t === null) return void waits(m, .03); const x = inside(-EDGE + (t - 1) * .56); place(m, x, STAGE.low + .72 + .09 * Math.sin(t * 1.7), .03, .05 * Math.sin(t * 1.7 + 1), fits(x, 1.78, 1.15)); } },
    ...Array.from({ length: SEGMENTS }, (_, j): Mover => { const i = SEGMENTS - 1 - j, r = .34 - i * .02; return { shape: ring(i, r), at: (s, m) => { const t = scene(s, ...HUNT); if (t === null) return void waits(m, .02); const u = Math.max(0, t - .34 - i * .24), [x, y] = hunts(u); place(m, inside(x), y, .02 + near(SEGMENTS - i) * .3); } }; }),
    // (two heads, one for each way he looks: the other waits)
    ...[false, true].map((right): Mover => ({ shape: head(right), at: (s, m) => { const t = scene(s, ...HUNT); if (t === null) return void waits(m, .07); const [x, y] = hunts(t), [bx, by] = hunts(t + .1); if (bx > x !== right) return void waits(m, .07); place(m, inside(x), y, .07, (right ? 1 : -1) * Math.max(-.6, Math.min(.6, (by - y) * 1.6)), fits(inside(x), 1.62, 1)); } })),
    { shape: pearl(), at: (s, m) => { const t = scene(s, ...HUNT); if (t === null) return void waits(m, .08); const [x, y] = hunts(t + 1.25); place(m, inside(x), y + .1 * Math.sin(t * 3), .08, t * 2); } },
    ...[-1, 1].flatMap((side): Mover[] => { // they come from both sides, cross blades four times, and one goes down on his knee
      const stand = (t: number): { x: number; y: number; a: number } => { const goes = ease(t / 3.2), beat = Math.max(0, t - 3.6), swing = beat && t < 12.4 ? Math.sin(beat * 2.8) : 0, falls = side > 0 ? ease((t - 12.6) / .8) : 0, away = side < 0 ? ease((t - 14.4) / 2.4) : ease((t - 15) / 1.8); return { x: side * (EDGE - (EDGE - 1.02) * goes + (EDGE - 1.02) * away) + swing * .22, y: STAGE.low + .2 - falls * .42 + Math.abs(Math.sin(t * 4)) * .05 * (goes < 1 || away > 0 ? 1 : 0), a: side * (.06 * swing - falls * .5 * (1 - away)) }; };
      const raise = (t: number): number => { const beat = t - 3.6; return beat > 0 && t < 12.4 ? .35 + .95 * Math.sin(beat * 2.8 * 1.5 + (side > 0 ? 1.2 : 0)) : side > 0 && t > 12.4 ? -1.1 : t > 12.4 ? .9 : .15; };
      return [
        { shape: fighter(side < 0, side < 0), at: (s, m) => { const t = scene(s, ...DUEL); if (t === null) return void waits(m, .03); const { x, y, a } = stand(t); place(m, inside(x), y, .04 + side * .01, a, fits(inside(x), 1.3, 1.35)); } },
        { shape: arm(side < 0), at: (s, m) => { const t = scene(s, ...DUEL); if (t === null) return void waits(m, .03); const { x, y, a } = stand(t), size = fits(inside(x), 1.3, 1.35), h = 1.46 * size; place(m, inside(x) - Math.sin(a) * h, y + Math.cos(a) * h, .055 + side * .01, side > 0 ? -raise(t) : raise(t), size); } },
      ];
    }),
  ];
}
/** a bird that a child makes with two hands before the other lamp: its two wings, on the sheet in the south */
export function bird(): Mover[] {
  const wing = (flip: boolean): Shape => shape((s) => cut(s, [[-.06, .08], [.4, .3], [.95, .36], [1.3, .18], [1, .14], [1.12, -.02], [.8, .02], [.88, -.14], [.58, -.06], [.32, -.14], [-.06, -.1]], { scan: 'plain', tint: [.018, .006, .003] }), flip);
  return [false, true].map((left): Mover => ({ shape: wing(left), at: (s, m) => { const up = .55 * Math.sin(s * 5.2) * (.6 + .4 * Math.sin(s * .7)) + .12; m.makeTranslation(SELF.x + SELF.half - 1.7 + .35 * Math.sin(s * .43), Y + SELF.high - 1.3 + .22 * Math.sin(s * .61) + up * .1, SELF.z + .03).multiply(lean.makeRotationZ(left ? -up : up)); } }));
}
