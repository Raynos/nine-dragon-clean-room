// What lies on the road itself: the rails of the goods tram let into the paving, worn lines, drains and covers, water that stands in the low places, and
// what people have put down along the kerb.
import * as THREE from 'three/webgpu';
import { Fn, uniformArray } from 'three/tsl';
import { attribute, cameraPosition, exp, float, max, min, mix, normalize, positionWorld, smoothstep, step, vec3, vec4 } from '../../look/tsl';
import { mx_noise_float } from 'three/tsl';
import type { Block, PartName } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { cooler, lantern, pipes } from '../../look/parts/parts';
import { BLACK, painted, plain, turned } from '../../look/things/make';
import { dice } from '../../look/stand/street';
import { BLADES, NAME, STATION } from './station';
import { BARE, Y } from './plan';
import { INNER_LAMPS, LAMPS, LONG, on } from './things';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const RAIL = plain([.2, .19, .18], { metal: 1, wet: .6, grime: .6 }), GROOVE = plain([.012, .011, .01], { wet: .6 }), SETTS: Paint = { scan: 'paving-blocks', tint: [.62, .6, .58], wet: .9, grime: 1 }, WHITE: Paint = { scan: 'concrete-plain', tint: [1.5, 1.45, 1.3], wet: .7, grime: 1 }, YELLOW: Paint = { scan: 'concrete-plain', tint: [2.1, 1.3, .26], wet: .7, grime: .8 }, COVER: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], wet: .9, grime: .9 };
/** a strip along the road between two distances from its middle, just over the paving */
function strip(s: Shape, from: number, to: number, a: number, b: number, up: number, paint: Paint): void { const n = Math.max(1, Math.ceil((to - from) / 4)); for (let i = 0; i < n; i++) { const p = from + (to - from) * i / n, q = from + (to - from) * (i + 1) / n; s.quad(on(p, a, up).at, on(p, b, up).at, on(q, b, up).at, on(q, a, up).at, paint, { normal: [0, 1, 0], u0: p, v0: a }); } }

/** where the two rails lie, metres from the road's middle */
const TRAM = [-1.35, .1] as const;
export function lines(wet: Shape, s: Shape): void {
  const r = dice(1957);
  // the goods tram: granite setts, two rails with their grooves
  strip(wet, 0, LONG, TRAM[0] - .42, TRAM[1] + .42, .006, SETTS); for (const x of TRAM) { strip(s, 0, LONG, x - .035, x + .035, .014, RAIL); strip(s, 0, LONG, x + .035, x + .075, .009, GROOVE); }
  // a broken line on the lorries' side and one along the kerb, both half gone; and a hatched place to load
  for (let a = 2; a < LONG - 2; a += 5.2) if (r() > .16) strip(s, a, a + 2.1 + r() * .6, 1.72, 1.84, .008, WHITE); for (let a = 0; a < LONG - 3; a += 3.1) if (r() > .3) strip(s, a, a + 1.6 + r() * 1.5, 3.36, 3.46, .008, YELLOW);
  for (const [from, to] of [[4.5, 15.5], [64.5, 73.5]] as const) for (let a = from; a < to; a += 1.35) { const w = .13, p = (x: number, y: number): V3 => on(x, y, .008).at; s.quad(p(a, 2.25), p(a + 1, 3.3), p(a + 1 + w * 1.4, 3.3), p(a + w * 1.4, 2.25), YELLOW, { normal: [0, 1, 0] }); }
  // covers in the paving and gratings at the kerb
  for (const [a, x] of [[12, 1.1], [34, -2.6], [50.5, 2.5], [71, -2.4], [91, 1], [109, -2.7]] as const) { const { at, turn } = on(a, x, .012); s.at(at, turn, () => { const n = 20, q = .36; for (let i = 0; i < n; i++) { const u = i / n * 6.2832, v = (i + 1) / n * 6.2832; s.quad([0, 0, 0], [Math.cos(v) * q, 0, Math.sin(v) * q], [Math.cos(u) * q, 0, Math.sin(u) * q], [0, 0, 0], COVER, { normal: [0, 1, 0] }); } for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (i * i + k * k < 9) s.box([i * .09 - .022, 0, k * .09 - .022], [i * .09 + .022, .008, k * .09 + .022], COVER, { skip: 'y' }); }); }
  for (let a = 7; a < LONG; a += 17.5) { const { at, turn } = on(a, 3.42, .006); s.at(at, turn, () => { s.quad([-.3, 0, .16], [.3, 0, .16], [.3, 0, -.16], [-.3, 0, -.16], GROOVE, { normal: [0, 1, 0] }); for (let i = 0; i < 8; i++) s.box([-.28 + i * .075, 0, -.16], [-.245 + i * .075, .014, .16], COVER, { skip: 'y' }); s.box([-.32, 0, .15], [.32, .016, .19], COVER, { skip: 'y' }); s.box([-.32, 0, -.19], [.32, .016, -.15], COVER, { skip: 'y' }); }); }
}

/** Where the road has been mended: metres along and across, how long and wide, and with what. Slate slabs that somebody had left over, and bricks laid flat */
const MENDS: readonly (readonly [number, number, number, number, 'slate' | 'brick'])[] = [[10.4, -2.4, 1.9, 1.2, 'slate'], [17.6, .95, 1.3, .8, 'brick'], [25, -.62, 1.7, 1, 'brick'], [30.6, 2.5, 1.9, 1, 'slate'], [37, 2.35, 2.2, 1.3, 'brick'], [44, -2.7, 1.5, .9, 'slate'], [57.4, -.62, 1.2, .8, 'brick'], [62.6, 2.4, 1.8, 1, 'slate'], [69.4, -2.6, 2, 1.1, 'brick'], [82.4, 1, 1.4, .9, 'slate'], [90, 2.5, 2.1, 1.2, 'brick'], [98, -2.5, 1.7, 1, 'slate'], [105.6, -.62, 1.5, .9, 'brick']];
const SLATE = [.42, .54, .76] as const, CLAY = [1.75, .62, .4] as const, BED: Paint = { scan: 'concrete-dark', tint: [.4, .37, .34], wet: .8, grime: 1 };
export function mends(wet: Shape): void {
  const flat = (x0: number, z0: number, x1: number, z1: number, up: number, paint: Paint): void => wet.quad([x0, up, z1], [x1, up, z1], [x1, up, z0], [x0, up, z0], paint, { normal: [0, 1, 0] });
  for (const [k, [a, x, long, wide, kind]] of MENDS.entries()) {
    const r = dice(300 + k), brick = kind === 'brick', [L, H] = brick ? [.24, .115] : [.62, .42], rows = Math.max(2, Math.round(wide / H)), { at, turn } = on(a, x); wet.at(at, turn, () => {
      for (let j = 0; j < rows; j++) {
        const v = (j + .5) / rows * 2 - 1, half = long / 2 * (brick ? Math.sqrt(Math.max(.12, 1 - v * v * .8)) * (.8 + r() * .3) : .75 + r() * .3), z = (j - rows / 2) * H, first = -half + (j % 2) * L / 2, n = Math.max(1, Math.round((half - first) / L)); flat(first - .03, z - .012, first + n * L + .02, z + H, .009, BED);
        for (let i = 0; i < n; i++) { const t = .8 + r() * .4, c = brick ? CLAY : SLATE; flat(first + i * L, z, first + (i + 1) * L - .014, z + H - .014, .0135, { scan: brick ? 'concrete-stained' : 'paving-granite', tint: [c[0] * t, c[1] * t, c[2] * t], wet: brick ? .7 : .95, grime: .8 }); }
      }
    });
  }
}

/** what people have put down along the kerb and by the railing: name, metres along and across, degrees more */
const LEFT: readonly (readonly [PartName, number, number, number, number])[] = [
  ['crates', 5, 4.4, 8, 11], ['cart', 14.6, 4.7, 80, 6], ['carton', 21.7, 4.4, 20, 3], ['basket', 22.4, 4.5, 0, 6], ['crates', 38, 4.3, -8, 4], ['gas', 38.7, 4.25, 0, 2], ['crate', 58.6, 4.3, 14, 5], ['crates', 59.4, 4.4, -5, 12], ['cart', 62, 4.8, 96, 9], ['basket', 63.6, 4.4, 0, 5], ['crates', 76, 4.5, 10, 21], ['carton', 76.9, 4.4, 33, 8], ['cart', 80.5, 4.9, 72, 12], ['crates', 86, 4.4, 3, 7], ['basket', 87, 4.4, 0, 11], ['gas', 91.4, 4.3, 0, 4], ['crates', 104, 4.4, -12, 15], ['cart', 107, 4.8, 100, 3],
  ['pot', 40, -3.4, 0, 5], ['pot', 84, -3.4, 0, 9],
];
export function kerbside(b: Block): void { for (const [name, along, across, more, seed] of LEFT) { const { at, turn } = on(along, across, across > 3.7 ? .1 : 0); b.draw(name, at, turn + more, { seed }); } }

const ENAMEL = painted([.05, .16, .13], { wet: .6, grime: .7 }), BULB = plain([1, .76, .44], { glow: .8 });
/** an enamel shade with its bulb, the rim at `at` */
function shade(s: Shape, at: V3, power: number, reach: number): void { turned(s, at, [[.3, 0], [.31, .012], [.23, .1], [.08, .2], [.05, .3], [0, .31]], ENAMEL, 14); turned(s, [at[0], at[1] - .03, at[2]], [[0, 0], [.05, .015], [.06, .08], [.03, .15]], BULB, 8); s.lamp({ at: [at[0], at[1] - .16, at[2]], colour: [1, .74, .43], power, reach, kind: 'lamp' }); }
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

const LOOSE: Paint = { scan: 'plain', tint: [.3, .13, .085], wet: .25, grime: .9 }, MORTAR: Paint = { scan: 'concrete-stained', tint: [.42, .38, .33], wet: .5, grime: 1 }, COAT: Paint = { scan: 'plaster-mossy', tint: [1.05, .96, .82], wet: .3, grime: .8 };
/** Where the plaster has come off a wall: rows of bricks with a ragged edge, `wide` and `tall` m round the origin, the wall behind them (z = 0) */
export function bricks(s: Shape, wide: number, tall: number, seed: number): void {
  const r = dice(seed), H = .085, L = .24, rows = Math.max(3, Math.round(tall / H));
  // the undercoat round them, where only the paint and the top coat have come off: its edge is broken, no two pieces alike
  const N = 22, rim = Array.from({ length: N }, (_, i): V3 => { const a = i / N * Math.PI * 2, far = .98 + r() * .5; return [Math.cos(a) * (wide / 2 + .05) * far, Math.sin(a) * (tall / 2 + .05) * far, .004]; }); for (let i = 0; i < N; i += 2) s.quad([0, 0, .004], rim[i]!, rim[i + 1]!, rim[(i + 2) % N]!, COAT, { normal: [0, 0, 1] });
  for (let j = 0; j < rows; j++) {
    const v = (j + .5) / rows * 2 - 1, half = wide / 2 * Math.sqrt(Math.max(.05, 1 - v * v)) * (.72 + r() * .4), y = (j - rows / 2) * H, first = -half + (j % 2) * L / 2, n = Math.max(1, Math.round((half - first) / L)); s.box([first - .05, y - .012, 0], [first + n * L + .04, y + H - .004, .008], MORTAR, { skip: 'z' });
    for (let i = 0; i < n; i++) { const t = .75 + r() * .5, out = .014 + r() * .014; s.box([first + i * L, y, 0], [first + (i + 1) * L - .014, y + H - .014, out], { ...LOOSE, tint: [.3 * t, .13 * t, .085 * t] }, { skip: 'z' }); }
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
const RED: Paint = { scan: 'plain', tint: [.387, .056, .036], wet: .4, grime: .7 }, CREAM: Paint = { scan: 'plain', tint: [.8, .59, .29], wet: .4, grime: .7 };
/** a straight awning in stripes, its front edge in scallops: from the wall (z = 0) `out` m to the front and `down` m lower there */
function striped(s: Shape, wide: number, out: number, down: number): void {
  const n = Math.round(wide / .21), w = wide / n, top = (x0: number, x1: number, up: number, paint: Paint): void => { s.quad([x0, up - down, out], [x1, up - down, out], [x1, up, 0], [x0, up, 0], paint); s.quad([x1, up - down - .02, out], [x0, up - down - .02, out], [x0, up - .02, 0], [x1, up - .02, 0], { ...paint, wet: 0 }); };
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + w * i, paint = i % 2 ? CREAM : RED; top(x, x + w, 0, paint);
    // (a scallop: half a round, as five points under its stripe, seen from both sides)
    const y = -down, dip = (k: number): V3 => { const a = Math.PI * k / 6; return [x + w / 2 - Math.cos(a) * w / 2, y - .09 - Math.sin(a) * .1, out + .006]; }; s.quad([x, y - .09, out + .006], [x + w, y - .09, out + .006], [x + w, y, out + .006], [x, y, out + .006], paint); s.quad([x + w, y - .09, out], [x, y - .09, out], [x, y, out], [x + w, y, out], paint);
    for (const [a, b, c, d] of [[0, 1, 5, 6], [1, 2, 4, 5], [2, 3, 3, 4]] as const) { const [e, f, g, h] = [dip(a), dip(b), dip(c), dip(d)]; s.quad(e, f, g, h, paint); s.quad(h, g, f, e, paint); }
  }
  for (const e of [-1, 1]) { const x = e * (wide / 2 - .03); s.tube([[x, -.03, 0], [x, -down - .03, out]], .016, BLACK, 5); s.tube([[x, -down - .6, 0], [x, -down * .75 - .03, out * .75]], .013, BLACK, 5); } s.tube([[-wide / 2, -down - .03, out], [wide / 2, -down - .03, out]], .016, BLACK, 5);
}
/** The news stand under an awning of its own, with three paper lanterns at its edge and a lamp on what lies there */
export function kiosk(b: Block): void {
  const { at: [x, y, z], turn } = on(39.3, 5, .1), way = turn - 10; b.at([x, y, z], way, () => {
    b.walls.at([0, 2.78, -.35], 0, () => striped(b.walls, 2.52, 1.45, .46)); for (const e of [-.8, 0, .8]) b.walls.at([e, 1.98, 1.02], 0, () => lantern(b.walls, { size: .17, colour: [1, .5, .16] })); shade(b.walls, [0, 2.2, .45], 26, 5);
  });
}

/** where water stands: metres along and across, and how long and wide */
const POOLS: readonly (readonly [number, number, number, number])[] = [[8, -1.9, 3.4, 1.1], [15, 2.4, 2.6, .9], [20.5, -.4, 4.2, 1.5], [28, 1.5, 3.2, 1.2], [33, -2.3, 3.6, 1], [40.5, .9, 4.6, 1.6], [46, 5.6, 3.8, 1.4], [47, -1.4, 3.6, 1.3], [52.5, 2.3, 3.4, 1.3], [54, 6.3, 2.6, 1], [60.5, -1.9, 4, 1.2], [66, 1.2, 3.6, 1.2], [73.5, -.6, 4.4, 1.5], [79, 2.6, 2.6, 1], [87, -1.8, 3.8, 1.2], [94, 1.3, 4, 1.4], [101, -1.1, 3.4, 1.2], [110, 1.6, 3.6, 1.2]];
/** The pools, one draw. Each dot sends the look on from the water and asks what it meets: the lamps at the drop, the bulbs under the canopy, the station's
 *  lit boards, and else the evening sky on the drop's side and dark houses on the cliff's */
export function pools(): THREE.Mesh {
  const p: number[] = [], t: number[] = [], index: number[] = [], r = dice(77);
  for (const [a, x, long, wide] of POOLS) { const n = 22, first = p.length / 3, up = x > 3.7 ? .112 : .018, m = on(a, x, up).at, f = r() * 6; p.push(...m); t.push(1); for (const [q, e] of [[.72, 1], [1, 0]] as const) for (let i = 0; i < n; i++) { const u = i / n * 6.2832, k = q * (.82 + .16 * Math.sin(u * 3 + f) + .1 * Math.sin(u * 5 + f * 2)); p.push(...on(a + Math.cos(u) * k * long / 2, x + Math.sin(u) * k * wide / 2, up).at); t.push(e); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(first, first + 1 + j, first + 1 + i, first + 1 + i, first + 1 + j, first + 1 + n + i, first + 1 + j, first + 1 + n + j, first + 1 + n + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(index); g.computeBoundingSphere();
  // (the lamp's head hangs 1.5 m out over the road, 4.2 m up)
  const spots = [...LAMPS.map((a) => { const { at } = on(a, -2.12, 4.2); return new THREE.Vector4(...at, 1); }), ...INNER_LAMPS.map((a) => new THREE.Vector4(...on(a, 2.9, 4.3).at, 1)), ...[-5, 0, 5].map((z) => new THREE.Vector4(187.25, 258.4, NAME.at[2] + z, .8))], list = uniformArray(spots);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const seen: N = (Fn as N)(() => {
    const P: N = positionWorld, V: N = normalize(P.sub(cameraPosition)), ripple: N = vec3((mx_noise_float(P.mul(2.3)) as N).mul(.022), 0, (mx_noise_float(P.mul(2.3).add(17)) as N).mul(.022)), R: N = normalize(vec3(V.x, V.y.negate().max(.02), V.z).add(ripple));
    const out: N = mix(vec3(.035, .035, .05), mix(vec3(.2, .115, .13), vec3(.05, .05, .065), smoothstep(.02, .5, R.y)), smoothstep(.25, -.15, R.x)).toVar(), glow: N = vec3(0, 0, 0).toVar();
    // lamps: a small bright core and a faint tail drawn out upright, as on real water, and broken by the ripples
    for (let i = 0; i < spots.length; i++) { const L: N = (list as N).element(i), to: N = L.xyz.sub(P), far: N = to.length(), d: N = to.div(far), side: N = d.x.mul(R.z).sub(d.z.mul(R.x)), up: N = d.y.sub(R.y); glow.addAssign(vec3(1, .56, .22).mul(L.w).mul(exp(side.mul(side).mul(-5200).sub(up.mul(up).mul(300))).mul(.8).add(exp(side.mul(side).mul(-1700).sub(up.mul(up).mul(26))).mul(.15)).add(exp(to.x.mul(to.x).add(to.z.mul(to.z)).mul(-.35)).mul(.12)))); }
    // (a lamp also lies in the water below it wherever one stands, softly: the water is never quite still)
    // boards: the place where the look goes through each one's plane
    const board = (x: N, u: N, hu: number, v: N, hv: number, soft: number): N => step(0, x).mul(smoothstep(hu + soft, hu - soft, u.abs())).mul(smoothstep(hv + soft * 2, hv - soft * 2, v.abs()));
    const k: N = float(NAME.at[0]).sub(P.x).div(R.x.abs().lessThan(.001).select(.001, R.x)), q: N = P.add(R.mul(k)); out.addAssign(vec3(.34, .15, .065).mul(board(k, q.z.sub(NAME.at[2]), NAME.wide / 2, q.y.sub(NAME.at[1]), NAME.tall / 2, .25)));
    for (const z of BLADES.z) { const kz: N = float(z).sub(P.z).div(R.z.abs().lessThan(.001).select(.001, R.z)), w: N = P.add(R.mul(kz)); out.addAssign(vec3(.34, .15, .065).mul(board(kz, w.x.sub(BLADES.x), BLADES.wide / 2, w.y.sub(BLADES.y + BLADES.tall / 2), BLADES.tall / 2, .16))); }
    const bright: N = float(.1).add(float(.9).mul(max(float(1).sub(R.y), 0).pow(3))), edge: N = smoothstep(.08, .85, (attribute('deep', 'float') as N).add((mx_noise_float(P.mul(1.7)) as N).mul(.35)));
    // (seen flat, all of it together would be one pale sheet on the road)
    const shine: N = glow.mul(smoothstep(-.35, .3, (mx_noise_float(vec3(P.x.mul(9), P.z.mul(15), 9)) as N)).mul(.75).add(.25)); return vec4(min(out, vec3(.3, .2, .14)).mul(bright).add(min(shine, vec3(.8, .46, .2))), edge.mul(bright.mul(.55).add(.2).add(shine.x.mul(.8)).min(.92)));
  })();
  m.colorNode = seen.rgb; m.opacityNode = seen.a; const mesh = new THREE.Mesh(g, m); mesh.name = 'water that stands on the road'; mesh.renderOrder = 2; return mesh;
}
