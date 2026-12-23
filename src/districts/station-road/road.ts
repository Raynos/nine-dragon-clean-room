// What lies on the road itself: the rails of the goods tram let into the paving, worn lines, drains and covers, and
// what people have put down along the kerb.
import * as THREE from 'three/webgpu';
import { attribute, positionWorld, vec3 } from '../../look/tsl';
import { mx_noise_float } from 'three/tsl';
import type { Block, PartName } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { cooler, pipes } from '../../look/parts/parts';
import { BLACK, painted, plain, turned } from '../../look/things/make';
import { dice } from '../../look/stand/street';
import { STATION } from './station';
import { BARE, Y } from './plan';
import { LONG, on } from './things';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const RAIL = plain([.2, .19, .18], { metal: 1, wet: .6, grime: .6 }), GROOVE = plain([.012, .011, .01], { wet: .6 }), SETTS: Paint = { scan: 'paving-blocks', tint: [.74, .77, .87], wet: .45, grime: 1 }, WHITE: Paint = { scan: 'concrete-plain', tint: [1.5, 1.45, 1.3], wet: .7, grime: 1 }, YELLOW: Paint = { scan: 'concrete-plain', tint: [2.5, 1.5, .26], wet: .7, grime: .8 }, COVER: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], wet: .9, grime: .9 };
/** a strip along the road between two distances from its middle, just over the paving */
function strip(s: Shape, from: number, to: number, a: number, b: number, up: number, paint: Paint): void { const n = Math.max(1, Math.ceil((to - from) / 4)); for (let i = 0; i < n; i++) { const p = from + (to - from) * i / n, q = from + (to - from) * (i + 1) / n; s.quad(on(p, a, up).at, on(p, b, up).at, on(q, b, up).at, on(q, a, up).at, paint, { normal: [0, 1, 0], u0: p, v0: a }); } }

/** where the two rails lie, metres from the road's middle */
const TRAM = [-1.35, .1] as const;
export function lines(wet: Shape, s: Shape): void {
  const r = dice(1957);
  // the goods tram: granite setts, two rails with their grooves
  strip(wet, 0, LONG, TRAM[0] - .42, TRAM[1] + .42, .006, SETTS); for (const x of TRAM) { strip(s, 0, LONG, x - .035, x + .035, .014, RAIL); strip(s, 0, LONG, x + .035, x + .075, .009, GROOVE); }
  // a broken line on the lorries' side and one along the kerb, both half gone; and a hatched place to load
  for (let a = 2; a < LONG - 2; a += 5.2) if (r() > .16) strip(s, a, a + 2.1 + r() * .6, 1.72, 1.84, .008, WHITE); for (let a = .3; a < LONG - 1; a += 1.45) if (r() > .13) strip(s, a + r() * .08, a + .5 + r() * .22, 3.33, 3.45, .008, YELLOW);
  for (const [from, to] of [[4.5, 15.5], [64.5, 73.5]] as const) for (let a = from; a < to; a += 1.35) { const w = .13, p = (x: number, y: number): V3 => on(x, y, .008).at; s.quad(p(a, 2.25), p(a + 1, 3.3), p(a + 1 + w * 1.4, 3.3), p(a + w * 1.4, 2.25), YELLOW, { normal: [0, 1, 0] }); }
  // covers in the paving and gratings at the kerb
  for (const [a, x] of [[12, 1.1], [30.7, 1.15], [38.4, -2.5], [45.6, 1.3], [50.5, 2.5], [71, -2.4], [91, 1], [109, -2.7]] as const) { const { at, turn } = on(a, x, .012); s.at(at, turn, () => { const n = 20, q = .36; for (let i = 0; i < n; i++) { const u = i / n * 6.2832, v = (i + 1) / n * 6.2832; s.quad([0, 0, 0], [Math.cos(v) * q, 0, Math.sin(v) * q], [Math.cos(u) * q, 0, Math.sin(u) * q], [0, 0, 0], COVER, { normal: [0, 1, 0] }); } for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (i * i + k * k < 9) s.box([i * .09 - .022, 0, k * .09 - .022], [i * .09 + .022, .008, k * .09 + .022], COVER, { skip: 'y' }); }); }
  for (let a = 7; a < LONG; a += 17.5) { const { at, turn } = on(a, 3.42, .006); s.at(at, turn, () => { s.quad([-.3, 0, .16], [.3, 0, .16], [.3, 0, -.16], [-.3, 0, -.16], GROOVE, { normal: [0, 1, 0] }); for (let i = 0; i < 8; i++) s.box([-.28 + i * .075, 0, -.16], [-.245 + i * .075, .014, .16], COVER, { skip: 'y' }); s.box([-.32, 0, .15], [.32, .016, .19], COVER, { skip: 'y' }); s.box([-.32, 0, -.19], [.32, .016, -.15], COVER, { skip: 'y' }); }); }
}

/** Where the road has been mended: metres along and across, how long and wide, and with what. Slate slabs that somebody had left over, and bricks laid flat */
const MENDS: readonly (readonly [number, number, number, number, 'slate' | 'brick'])[] = [[28.4, -2.7, 1.8, 1.2, 'slate'], [33.4, 1.45, 1.9, 1.3, 'brick'], [34.2, -.62, 1.6, 1.1, 'brick'], [40.8, 1.5, 1.8, 1, 'slate'], [41.2, -2.6, 1.5, 1, 'brick'], [47.6, -.62, 1.7, 1.1, 'brick'], [52.6, 1.4, 1.9, 1, 'slate'], [66, 1.4, 1.7, 1.1, 'brick'], [77.5, -.62, 1.6, 1, 'brick'], [10.4, -2.4, 1.9, 1.2, 'slate'], [17.6, .95, 1.3, .8, 'brick'], [25, -.62, 1.7, 1, 'brick'], [30.6, 2.5, 1.9, 1, 'slate'], [37, 2.35, 2.2, 1.3, 'brick'], [44, -2.7, 1.5, .9, 'slate'], [57.4, -.62, 1.2, .8, 'brick'], [62.6, 2.4, 1.8, 1, 'slate'], [69.4, -2.6, 2, 1.1, 'brick'], [82.4, 1, 1.4, .9, 'slate'], [90, 2.5, 2.1, 1.2, 'brick'], [98, -2.5, 1.7, 1, 'slate'], [105.6, -.62, 1.5, .9, 'brick']];
const SLATE = [.72, .95, 1.4] as const, CLAY = [3.4, 1.15, .75] as const, BED: Paint = { scan: 'concrete-dark', tint: [.4, .37, .34], wet: .4, grime: 1 };
export function mends(wet: Shape): void {
  const flat = (x0: number, z0: number, x1: number, z1: number, up: number, paint: Paint): void => wet.quad([x0, up, z1], [x1, up, z1], [x1, up, z0], [x0, up, z0], paint, { normal: [0, 1, 0] });
  for (const [k, [a, x, long, wide, kind]] of MENDS.entries()) {
    const r = dice(300 + k), brick = kind === 'brick', [L, H] = brick ? [.24, .115] : [.62, .42], rows = Math.max(2, Math.round(wide / H)), { at, turn } = on(a, x); wet.at(at, turn, () => {
      for (let j = 0; j < rows; j++) {
        const v = (j + .5) / rows * 2 - 1, half = long / 2 * (brick ? Math.sqrt(Math.max(.12, 1 - v * v * .8)) * (.8 + r() * .3) : .75 + r() * .3), z = (j - rows / 2) * H, first = -half + (j % 2) * L / 2, n = Math.max(1, Math.round((half - first) / L)); flat(first - .03, z - .012, first + n * L + .02, z + H, .009, BED);
        for (let i = 0; i < n; i++) { const t = .8 + r() * .4, c = brick ? CLAY : SLATE; flat(first + i * L, z, first + (i + 1) * L - .014, z + H - .014, .0135, { scan: brick ? 'concrete-stained' : 'paving-granite', tint: [c[0] * t, c[1] * t, c[2] * t], wet: brick ? .3 : .5, grime: .8 }); }
      }
    });
  }
}

/** what people have put down along the kerb and by the railing: name, metres along and across, degrees more */
const LEFT: readonly (readonly [PartName, number, number, number, number])[] = [
  ['crates', 5, 4.4, 8, 11], ['cart', 14.6, 4.7, 80, 6], ['carton', 21.7, 4.4, 20, 3], ['basket', 22.4, 4.5, 0, 6], ['cart', 64.6, 4.8, 96, 9], ['basket', 65.7, 4.4, 0, 5], ['crates', 76, 4.5, 10, 21], ['carton', 76.9, 4.4, 33, 8], ['cart', 80.5, 4.9, 72, 12], ['crates', 86, 4.4, 3, 7], ['basket', 87, 4.4, 0, 11], ['gas', 91.4, 4.3, 0, 4], ['crates', 104, 4.4, -12, 15], ['cart', 107, 4.8, 100, 3],
  ['pot', 40, -3.4, 0, 5], ['pot', 84, -3.4, 0, 9],
];
export function kerbside(b: Block): void { for (const [name, along, across, more, seed] of LEFT) { const { at, turn } = on(along, across, across > 3.7 ? .1 : 0); b.draw(name, at, turn + more, { seed }); } }

const ENAMEL = painted([.05, .16, .13], { wet: .6, grime: .7 }), BULB = plain([1, .76, .44], { glow: .8 });
/** an enamel shade with its bulb, the rim at `at` */
export function shade(s: Shape, at: V3, power: number, reach: number): void { turned(s, at, [[.3, 0], [.31, .012], [.23, .1], [.08, .2], [.05, .3], [0, .31]], ENAMEL, 14); turned(s, [at[0], at[1] - .03, at[2]], [[0, 0], [.05, .015], [.06, .08], [.03, .15]], BULB, 8); s.lamp({ at: [at[0], at[1] - .16, at[2]], colour: [1, .74, .43], power, reach, kind: 'lamp' }); }
/** what is left of the evening over the drop: cool and faint, from high up, without a bulb. (A district can't change the sky's own light) */
export function evening(s: Shape): void { for (const a of [14, 28, 42, 56, 70, 86, 102]) s.lamp({ at: on(a, -1.5, 8.5).at, colour: EVENING, power: 46, reach: 15, kind: 'lamp' }); }
const EVENING = [.62, .7, 1] as const;
/** The stair up the cliff behind the station: a lamp on a long flex over its foot and over each landing, so that one sees from the road that it goes up. Middles of the landings, and the underside each lamp hangs from (the city's group 3406) */
const LANDINGS: readonly (readonly [number, number, number, number])[] = [[188.5, 250, -16.92, 252.88], [189.92, 253.33, -17.28, 259.54], [190.52, 260, -17.44, 266.21], [190.77, 266.66, -17.5, 272.88], [191.28, 273.33, -17.64, 279.54], [191.41, 280, -17.67, 286.21], [191.65, 286.66, -17.73, 292.88]];
/** a lamp on a flex over a landing, from the underside above it (`top`) */
export function lampOver(s: Shape, [x, y, z]: V3, top: number): void { const up = Math.min(y + 2.75, top - .35); s.tube([[x, top, z], [x, up + .3, z]], .012, BLACK, 4); shade(s, [x, up, z], 52, 9); }
export function landings(s: Shape): void { for (const [x, y, z, top] of LANDINGS) lampOver(s, [x, y, z], top); }

/** the bare end of the house beside the station: Tsang's posters under a lamp, coolers and pipes over them */
export function bareWall(s: Shape): void {
  s.at([BARE.x, Y, BARE.z], BARE.turn, () => {
    s.at([1.5, 0, .02], 0, () => pipes(s, { from: .1, to: 9, count: 3, radius: .05 })); for (const [x, y] of [[-1.1, 4.3], [.6, 4.8], [-.5, 7.2]] as const) s.at([x, y, .02], 0, () => cooler(s));
    s.tube([[0, 3.2, 0], [0, 3.5, .3], [0, 3.48, .62], [0, 3.24, .7]], .02, BLACK, 6, true); shade(s, [0, 2.95, .7], 34, 6);
  });
}

const LOOSE: Paint = { scan: 'plain', tint: [.4, .19, .125], wet: .25, grime: .9 }, MORTAR: Paint = { scan: 'concrete-stained', tint: [.78, .72, .64], wet: .5, grime: 1 }, COAT: Paint = { scan: 'concrete-plain', tint: [1.7, 1.5, 1.25], wet: .3, grime: .3 };
/** Where the plaster has come off a wall: rows of bricks with a ragged edge, `wide` and `tall` m round the origin, the wall behind them (z = 0) */
export function bricks(s: Shape, wide: number, tall: number, seed: number): void {
  const r = dice(seed), H = .085, L = .24, rows = Math.max(3, Math.round(tall / H));
  // the undercoat round them, where only the paint and the top coat have come off: its edge is broken, no two pieces alike
  const N = 34, rim = Array.from({ length: N }, (_, i): V3 => { const a = i / N * Math.PI * 2, far = 1.02 + r() * r() * .75 + .12 * Math.sin(i * 1.1 + seed); return [Math.cos(a) * (wide / 2 + .05) * far, Math.sin(a) * (tall / 2 + .05) * far, .004]; }); for (let i = 0; i < N; i += 2) s.quad([0, 0, .004], rim[i]!, rim[i + 1]!, rim[(i + 2) % N]!, COAT, { normal: [0, 0, 1] });
  for (let j = 0; j < rows; j++) {
    const v = (j + .5) / rows * 2 - 1, half = wide / 2 * Math.sqrt(Math.max(.05, 1 - v * v)) * (.72 + r() * .4), y = (j - rows / 2) * H, first = -half + (j % 2) * L / 2, n = Math.max(1, Math.round((half - first) / L)); s.box([first - .05, y - .012, 0], [first + n * L + .04, y + H - .004, .008], MORTAR, { skip: 'z' });
    for (let i = 0; i < n; i++) { const t = .75 + r() * .5, out = .014 + r() * .014; s.box([first + i * L, y, 0], [first + (i + 1) * L - .014, y + H - .014, out], { ...LOOSE, tint: [.4 * t, .19 * t, .125 * t] }, { skip: 'z' }); }
  }
}
/** The station's south wall, which one sees from the whole road: the plaster is off in four places, and rust has run down below the painting's lower corners */
export const PAINTING = { at: [STATION.x0 + 2.36, STATION.y + 3.98, STATION.z1 + .045] as V3, turn: 0 } as const;
export function oldWall(s: Shape): void {
  const z = STATION.z1 + .022; for (const [x, y, wide, tall, seed] of [[.75, 7.95, .85, .55, 5], [5.45, 1.9, .8, .5, 8], [3.9, 9.1, .6, .4, 13], [.55, 1.7, .5, .4, 21]] as const) s.at([STATION.x0 + x, STATION.y + y, z], 0, () => bricks(s, wide, tall, seed));
  // (a lamp on an arm over the painting, or nobody sees it after sunset)
  const [px, py, pz] = PAINTING.at; s.tube([[px, py + 3.1, pz], [px, py + 3.5, pz + .5], [px, py + 3.5, pz + 1.1], [px, py + 3.3, pz + 1.3]], .022, BLACK, 6, true); shade(s, [px, py + 3, pz + 1.3], 30, 8);
}
/** Where rain has run down that wall for years, one draw: metres from the station's corner, the upper end's height, how wide and long, how dark. Below the painting, the window's sill and the bare bricks */
export function streaks(): THREE.Mesh {
  const r = dice(1931), p: number[] = [], dark: number[] = [], index: number[] = [], z = STATION.z1 + .036, run = (x: number, y: number, wide: number, long: number, a: number): void => {
    const first = p.length / 3, N = 5, lean = (r() - .5) * .05; for (let i = 0; i <= N; i++) { const t = i / N, w = wide * (1 - t * .55), m = x + lean * t; for (const [e, k] of [[-1, 0], [0, 1], [1, 0]] as const) { p.push(STATION.x0 + m + e * w, STATION.y + y - long * t, z); dark.push(k * a * (1 - t) ** .8); } }
    for (let i = 0; i < N; i++) for (const k of [0, 1]) { const q = first + i * 3 + k; index.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); }
  };
  for (let x = .35; x < 4.4; x += .1 + r() * .2) run(x, 4.02, .03 + r() * .07, .5 + r() * r() * 2.2, .35 + r() * .4); for (const x of [.4, 4.3]) run(x, 4.05, .13, 2.6, .7);
  for (let x = 4.75; x < 6; x += .12 + r() * .2) run(x, 3.2, .03 + r() * .05, .4 + r() * 1.2, .3 + r() * .35); for (let x = .2; x < 6.2; x += .5 + r() * .7) run(x, 9.6, .06 + r() * .12, 1 + r() * 1.6, .25 + r() * .25);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('dark', new THREE.Float32BufferAttribute(dark, 1)); g.setIndex(index); g.computeBoundingSphere();
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P: N = positionWorld; m.colorNode = vec3(.018, .013, .01); m.opacityNode = (attribute('dark', 'float') as N).mul((mx_noise_float(vec3(P.x.mul(9), P.y.mul(1.6), 3)) as N).mul(.45).add(.8)).clamp(0, .8);
  const mesh = new THREE.Mesh(g, m); mesh.name = 'rain streaks on the station wall'; mesh.renderOrder = 1; return mesh;
}
