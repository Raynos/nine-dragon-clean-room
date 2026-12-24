// What the things on the plain city's roofs (roofs.ts) look like from near by: round barrels with hoops and a ladder, ribbed tin that reaches over its wall, doors on hinges, cloth
// with folds, tiles on a pavilion. In the districts' own scanned surfaces.
//
//   drawn(shape, row)      draws it where it stands, in the city's metres. roof-near.ts asks for it when he comes near
//
// Each is drawn round the thing's plain boxes, a finger's breadth outside of them. So the boxes stay where they are, near and far, what holds him is what he sees, and nothing
// changes places as he comes nearer. Whoever changes a box in roofs.ts changes its shape here.
import * as THREE from 'three/webgpu';
import { whole } from '../../look/far/cells';
import { Green } from '../../look/green/green';
import { line } from '../../look/green/washing';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { SCANS } from '../../look/scans/scans';
import { BRASS, ball, between, bowl, can, dyed, p, plain, turned, wire, type Dice, type RGB } from '../../look/things/make';
import { BARREL, CLOTH, KINDS, LEAF, TILE, TIN, of, type RoofRow } from './roofs';

const dice = (seed: number): Dice => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
/** the colour that the city's own wall gives such a box (pages/city/look.ts, LIFT), as light */
const light = (rgb: number, k = 1): RGB => [16, 8, 0].map((n) => Math.min(.85, (((rgb >> n) & 255) / 255) ** 2 * 1.2) * k) as unknown as RGB;
/** that scan in that colour */
const coat = (scan: string, rgb: number, more: Partial<Paint> = {}, k = 1): Paint => { const { mean, lift = 1 } = SCANS.find((s) => s.id === scan)!, c = light(rgb, k); return p(scan, c.map((v, i) => Math.min(2, v / (mean[i]! * lift))) as unknown as RGB, more); };
const RUST = p('metal-flaking', [1.5, 1.2, 1.1], { grime: .8, wet: .3 }), IRON = p('metal-flaking', [.75, .75, .8], { grime: .7, wet: .35 }), ZINC = p('metal-sheet', [1.05, 1.08, 1.12], { grime: .7, wet: .35 }), CAST = p('concrete-cast', [1.5, 1.6, 2], { grime: .75, wet: .3 }), PLASTER = p('concrete-stained', [1.5, 1.55, 1.7], { grime: .8, wet: .3 });
const BOARD = p('wood-planks', [1.9, 1.7, 1.6], { grime: .6, wet: .15 }), DARK_WOOD = p('wood-dark', [1.6, 1.2, 1], { grime: .6, wet: .2 }), LACQUER = p('wood-dark', [2, .55, .35], { grime: .3, wet: .6 }), CANE = dyed([.26, .19, .1], { grime: .7, wet: .15 }), CABLE = plain([.02, .02, .022], { wet: .4 }), CLAY = dyed([.36, .15, .07], { grime: .6 }), EARTH = dyed([.05, .035, .025]), ROPE = dyed([.4, .32, .2], { grime: .5 });
const leaning = (deg: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), deg * Math.PI / 180);

/** a sheet from a rule, seen from above and, if `under`, from below; its rows follow u */
function sheet(s: Shape, at: (u: number, v: number) => V3, nu: number, nv: number, paint: Paint | ((u: number, v: number) => Paint), metres: readonly [number, number], under = true): void {
  const e = 1e-3, n = (u: number, v: number): V3 => { const a = at(Math.max(0, u - e), v), b = at(Math.min(1, u + e), v), c = at(u, Math.max(0, v - e)), d = at(u, Math.min(1, v + e)), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q: V3 = [x[1]! * y[2]! - x[2]! * y[1]!, x[2]! * y[0]! - x[0]! * y[2]!, x[0]! * y[1]! - x[1]! * y[0]!], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l]; };
  for (const side of under ? [1, -1] : [1]) {
    const ids: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, q = n(u, v); ids.push(s.point(at(u, v), [q[0] * side, q[1] * side, q[2] * side], u * metres[0], v * metres[1], typeof paint === 'function' ? paint(u, v) : paint)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = ids[j * (nu + 1) + i]!, b = a + 1, c = a + nu + 1, d = c + 1; if (side > 0) { s.tri(a, b, d); s.tri(a, d, c); } else { s.tri(a, d, b); s.tri(a, c, d); } }
  }
}
/** a ring that lies flat */
const ring = (s: Shape, at: V3, r: number, thick: number, paint: Paint, n = 14, sides = 4): void => s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = i / n * Math.PI * 2; return [at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r]; }), thick, paint, sides);

/** Wavy tin over a flat slab that is hx by hz: two rows of sheets, one over the other, nailed to laths, with a brick or a tyre on it against the wind */
function tin(s: Shape, hx: number, hz: number, top: number, paint: Paint, r: Dice): void {
  const X = hx + .09, Z = hz + .1, waves = Math.round(X * 2 / .17), lap = between(r, -.2, .2);
  for (const [z0, z1, up] of [[-Z, lap + .14, .03], [lap, Z, .012]] as const) sheet(s, (u, v) => { const x = -X + u * 2 * X; return [x, top + .024 + up + Math.cos(u * waves * Math.PI * 2) * .017 + (Math.sin(x * 2.3 + z0) * .006), z1 + (z0 - z1) * v]; }, waves * 4, 1, paint, [X * 2, z1 - z0]);
  for (const z of [-hz * .75, hz * .8]) for (let x = -hx * .85; x < hx; x += .68) s.box([x - .014, top + .05, z - .014], [x + .014, top + .066, z + .014], RUST, { skip: 'y' });
  for (const e of [-1, 1]) s.box([-hx - .05, top - .16, e * hz + (e < 0 ? -.05 : .01)], [hx + .05, top - .005, e * hz + (e < 0 ? -.01 : .05)], DARK_WOOD, { skip: 'Y' });
  const x = between(r, -.6, .6) * hx, z = between(r, -.5, .5) * hz; if (r() < .5) { ring(s, [x, top + .12, z], .23, .075, plain([.03, .03, .032], { wet: .3, grime: .6 }), 12, 6); } else for (let i = 0; i < 3; i++) s.at([x + i * .5, top + .055, z + between(r, -.2, .2)], r() * 70, () => s.box([-.11, 0, -.055], [.11, .065, .055], dyed([.34, .13, .08], { grime: .7 }), { skip: 'y', bevel: .006 }));
}
/** a door in the wall that looks along +z at 0: a frame, a leaf of boards or plate with its hinges, a handle, a step and a lamp */
function door(s: Shape, r: Dice, wide: number, high: number, paint: Paint, out = .02): void {
  const w = wide / 2, F = DARK_WOOD, iron = r() < .5;
  for (const e of [-1, 1]) s.box([e < 0 ? -w - .07 : w, 0, 0], [e < 0 ? -w : w + .07, high + .07, out + .06], F, { skip: 'zy', bevel: .006 }); s.box([-w - .07, high, 0], [w + .07, high + .08, out + .07], F, { skip: 'z', bevel: .006 });
  s.box([-w, .02, 0], [w, high, out + .015], paint, { skip: 'zxXyY' });
  if (iron) { for (const y of [.1, high * .5, high - .12]) s.box([-w + .03, y - .03, out + .01], [w - .03, y + .03, out + .035], paint, { skip: 'z', bevel: .005 }); s.box([-w * .5, high * .68, out + .01], [w * .5, high * .8, out + .03], IRON, { skip: 'z' }); }
  else { const n = 5; for (let i = 0; i < n; i++) { const x = -w + (i + .5) * wide / n; s.box([x - wide / n / 2 + .006, .04, out], [x + wide / n / 2 - .006, high - .02, out + .028], paint, { skip: 'zyY', bevel: .004 }); } for (const y of [.35, high - .35]) s.box([-w + .02, y - .05, out + .02], [w - .02, y + .05, out + .05], paint, { skip: 'z', bevel: .005 }); }
  for (const y of [.3, high - .3]) { s.tube([[-w - .01, y - .06, out + .05], [-w - .01, y + .06, out + .05]], .016, IRON, 5, true); s.box([-w, y - .02, out + .03], [-w + .2, y + .02, out + .056], IRON, { skip: 'z' }); }
  s.tube([[w - .1, high * .46, out + .03], [w - .1, high * .46, out + .085], [w - .1, high * .54, out + .085], [w - .1, high * .54, out + .03]], .011, BRASS, 5); s.box([-w - .1, -.02, out + .02], [w + .1, .1, out + .3], CAST, { skip: 'yz', bevel: .012 });
  s.at([0, high + .28, 0], 0, () => { s.tube([[0, 0, .01], [0, .06, .12], [0, .03, .2]], .012, IRON, 5); turned(s, [0, -.06, .2], [[.11, 0], [.05, .07], [.02, .1]], ZINC, 8); ball(s, [0, -.06, .2], .035, plain([1, .72, .4], { glow: .12 }), 6); });
}
/** a pot with something green in it */
function pot(s: Shape, r: Dice, at: V3, size = 1): void {
  const q = .15 * size; turned(s, at, [[q * .7, 0], [q, q * 1.5], [q * 1.12, q * 1.5], [q * 1.12, q * 1.75], [q * .95, q * 1.75], [0, q * 1.55]], r() < .3 ? dyed([.07, .17, .2], { wet: .6 }) : CLAY, 9, { paints: undefined });
  bush(s, r, [at[0], at[1] + q * 1.5, at[2]], [q * 1.7, .34 * size, q * 1.7], 9, r() < .3 ? [.45, .06, .05] : null);
}
/** leaves in a heap: each two triangles bent along its rib; `bloom`: one in six is a flower of that colour */
function bush(s: Shape, r: Dice, at: V3, [w, h, d]: V3, n: number, bloom: RGB | null = null, green: RGB = [.05, .13, .03]): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), k = Math.sqrt((i + .5) / n), y = h * (1 - k * k * .75) * between(r, .7, 1), x = Math.cos(a) * k * w, z = Math.sin(a) * k * d, flower = bloom && i % 6 === 3, L = flower ? .07 : between(r, .1, .2), W = flower ? .07 : L * .42, m = between(r, .7, 1.5), paint = plain((flower ? bloom : green).map((v) => v * m) as unknown as RGB, { wet: .4 });
    s.at([at[0] + x, at[1] + y, at[2] + z], 90 - a * 180 / Math.PI + between(r, -30, 30), () => { const b = flower ? .02 : between(r, -.06, .05), root: V3 = [0, -.02, -L * .5], tip: V3 = [0, b - L * .25, L], one: V3 = [W, .02, L * .3], two: V3 = [-W, .02, L * .3], up: V3 = [0, 1, .15]; s.quad(root, two, tip, one, paint, { normal: up }); s.quad(root, one, tip, two, paint, { normal: [0, .6, .2] }); });
  }
}
/** a cable from the roof to somewhere on it */
const cable = (s: Shape, a: V3, b: V3, sag = .12): void => wire(s, a, b, sag, .009, CABLE, 6);
/** round posts of bamboo with their knots */
const cane = (s: Shape, a: V3, b: V3, t = .05): void => { s.tube([a, b], t, CANE, 7, true); const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .5)); for (let i = 1; i < n; i++) { const f = i / n, m = (g: number): V3 => [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g]; s.tube([m(f - .008), m(f + .008)], t * 1.17, dyed([.17, .12, .06], { grime: .8 }), 7); } };

function hut(s: Shape, r: Dice, [hx, high, hz]: V3, n: number, roof: number, lean: number, at = 0): void {
  const wood = coat('wood-planks', roof, { grime: .6 }, .8);
  s.box([-hx - .03, 0, -hz - .03], [hx + .03, .2, hz + .03], CAST, { skip: 'yY', bevel: .012 }); for (const x of [-1, 1]) for (const z of [-1, 1]) s.box([x * hx - (x < 0 ? .03 : .06), .2, z * hz - (z < 0 ? .03 : .06)], [x * hx + (x < 0 ? .06 : .03), high - .02, z * hz + (z < 0 ? .06 : .03)], DARK_WOOD, { skip: 'yY' });
  s.at([hx * (n % 2 ? .45 : -.45), at, hz], 0, () => door(s, r, .86, 2, wood));
  s.at([0, high + .22, 0], 0, () => tin(s, hx + .3, hz + .4, .07, coat('metal-sheet', roof, { grime: .7, wet: .35 }), r), leaning(lean));
  // rain water down its corner, a cable, and what one puts beside one's door
  const g = (n % 2 ? -1 : 1) * (hx + .07); s.tube([[g, high - .05, hz + .06], [g, high * .5, hz + .06], [g, .2, hz + .06], [g, .08, hz + .16]], .04, ZINC, 7); for (const y of [.6, high - .4]) s.box([g - .055, y, hz - .01], [g + .055, y + .03, hz + .11], IRON);
  cable(s, [-hx + .1, high + .1, -hz - .05], [-hx + .15, .05, -hz - .3], .02); const away = hx * (n % 2 ? -.5 : .5); pot(s, r, [away, 0, hz + .22], 1.1); pot(s, r, [away + .36, 0, hz + .2], .8); if (n % 3 === 0) { can(s, [away - .42, 0, hz + .2], .13, .46, dyed([.42, .1, .02], { wet: .4, grime: .5 }), 9); can(s, [away - .42, .46, hz + .2], .05, .09, BRASS, 6); }
}
/** tiles over one side of a hipped roof: `from` is the eave's half length and how far it lies out, `to` the same at the top; heights over 0 */
function tiles(s: Shape, [e, out, y0]: V3, [t, back, y1]: V3, paint: Paint, turn: number): void {
  s.at([0, 0, 0], turn, () => {
    const n = Math.max(3, Math.round(e * 2 / .24)), curl = (u: number): number => Math.abs(u * 2 - 1) ** 4 * .16, lie = (u: number, v: number): V3 => { const w = e + (t - e) * v; return [(u - .5) * 2 * w, y0 + (y1 - y0) * v + .035 + curl(u) * (1 - v) ** 2 - Math.sin(v * Math.PI) * .02, out + (back - out) * v]; };
    sheet(s, (u, v) => lie(u, v), n, 3, (u, v) => ({ ...paint, grime: .4 + .3 * v + .1 * Math.sin(u * 40) }), [e * 2, 1.2], false);
    for (let i = 0; i <= n; i++) { const u = i / n, line = [0, .5, 1].map((v): V3 => { const q = lie(u, v); return [q[0], q[1] + .012, q[2] + (v ? 0 : .03)]; }); s.tube(line, .042, paint, 5, true); }
    s.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const q = lie(i / n, 0); return [q[0], q[1] - .05, q[2] + .005]; }), .03, LACQUER, 4);
  });
}
/** a hipped roof over its box: half sizes, how much smaller the top is; its ridges end in a curl */
function hipped(s: Shape, at: V3, [hx, hy, hz]: V3, hip: number, paint: Paint): void {
  const k = 1 - hip; s.at([at[0], at[1], at[2]], 0, () => {
    for (const turn of [0, 180]) tiles(s, [hx + .06, hz + .06, -hy], [hx * k + .02, hz * k + .02, hy], paint, turn); for (const turn of [90, 270]) tiles(s, [hz + .06, hx + .06, -hy], [hz * k + .02, hx * k + .02, hy], paint, turn);
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([[x * (hx * k), hy + .07, z * (hz * k)], [x * (hx + hx * k) / 2, .07, z * (hz + hz * k) / 2], [x * (hx + .05), -hy + .2, z * (hz + .05)], [x * (hx + .22), -hy + .36, z * (hz + .22)]], .065, paint, 6, true);
  });
}

type Draw = (s: Shape, r: Dice, n: number, long: number) => void;
const LOOK: Record<string, Draw> = {
  hut: (s, r, n) => {
    hut(s, r, [2, 2.5, 1.5], n, of(TIN, n / 7), 4); s.box([-1.57, 2.78, .08], [-.83, 3.26, .72], ZINC, { skip: 'y', bevel: .015 }); s.tube([[-1.2, 3.2, .4], [-1.2, 3.5, .4]], .09, RUST, 8); turned(s, [-1.2, 3.52, .4], [[.18, 0], [.02, .1]], RUST, 8);
    // the cloth over its front, on two irons
    const c = coat('concrete-plain', of(CLOTH, n / 3), { grime: .5 }); for (const side of [1]) sheet(s, (u, v) => [-1.56 + u * 3.12, 2.1 + v * .07 - Math.sin(u * Math.PI * 3) ** 2 * .012, 1.52 + (1 - v) * .8 * side], 18, 2, c, [3.1, .8]); sheet(s, (u, v) => [-1.56 + u * 3.12, 2.1 - (1 - v) * (.17 + .05 * Math.cos(u * Math.PI * 24)), 2.325 + Math.sin(u * 60) * .008], 48, 1, c, [3.1, .2]); sheet(s, (u, v) => [-1.56 + u * 3.12, 2.01, 1.5 + v * .82], 4, 1, c, [3.1, .8]);
    for (const x of [-1.4, 1.4]) s.tube([[x, 1.55, 1.52], [x, 1.99, 2.28]], .014, IRON, 5);
  },
  'two huts': (s, r, n) => {
    s.at([-.5, 0, 0], 0, () => hut(s, r, [2.4, 2.6, 2], n, of(TIN, n / 9), 0)); s.at([-1, 2.75, -.3], 0, () => hut(s, r, [1.6, 2.4, 1.4], n + 1, of(TIN, n / 7), -5));
    s.box([1.78, 0, -.42], [3.02, 2.04, 1.62], coat('metal-sheet', of(TIN, n / 11), { grime: .7 }), { skip: 'y', bevel: .012 }); for (let z = -.3; z < 1.6; z += .3) s.box([3.01, 0, z - .02], [3.045, 2.03, z + .02], coat('metal-sheet', of(TIN, n / 11), { grime: .9 }, .8), { skip: 'xy' });
    s.at([1.4, 2.76, 1.2], 8, () => crate(s, .54, .62, .44)); for (const z of [1.55, 1.95]) s.tube([[1.95, 0, z + .3], [1.95, 3.4, z + .15]], .025, CANE, 6); for (let y = .3; y < 3.2; y += .32) s.tube([[1.95, y, 1.83 - y * .044], [1.95, y, 2.27 - y * .044]], .018, CANE, 5);
  },
  tank: (s, r, n) => {
    const c = coat('metal-sheet', of(BARREL, n), { grime: .75, wet: .4 }), R = 1.115;
    s.box([-.37, 0, -.37], [.37, .2, .37], CAST, { skip: 'y', bevel: .015 }); s.box([-.36, .2, -.36], [.36, .9, .36], PLASTER, { skip: 'yY' });
    for (const x of [-.82, .82]) for (const z of [-.82, .82]) { s.box([x - .035, 0, z - .035], [x + .035, .88, z + .035], RUST, { skip: 'yY' }); s.box([x - .1, 0, z - .1], [x + .1, .03, z + .1], IRON, { skip: 'y' }); }
    for (const e of [-.82, .82]) { s.tube([[-.82, .1, e], [.82, .82, e]], .014, RUST, 4); s.tube([[.82, .1, e], [-.82, .82, e]], .014, RUST, 4); s.tube([[e, .1, -.82], [e, .82, .82]], .014, RUST, 4); }
    for (let i = 0; i < 8; i++) { const x = -1.04 + i * .26; s.box([x + .006, .88, -1.05], [x + .254, 1.025, 1.05], BOARD, { bevel: .006 }); }
    turned(s, [0, 1.025, 0], [[R, 0], [R, 1.765], [R + .03, 1.765], [R + .03, 1.8], [.45, 1.94], [0, 1.96]], c, 22); for (const y of [1.2, 1.62, 2.05, 2.5]) ring(s, [0, y, 0], R + .008, .018, RUST, 22, 4);
    can(s, [.35, 2.9, .2], .27, .07, IRON, 10); s.tube([[.3, 2.98, .2], [.4, 2.98, .2]], .014, IRON, 4); s.box([-.47, 2.76, -.47], [.47, 2.925, .47], ZINC, { skip: 'y', bevel: .02 });
    // its ladder, the pipe down and the stop-cock, a wet foot
    for (const x of [-.18, .18]) s.tube([[x, .04, R + .28], [x, 2.95, R + .1], [x, 3.05, R - .1]], .019, RUST, 5); for (let y = .3; y < 2.9; y += .3) s.tube([[-.18, y, R + .28 - y * .062], [.18, y, R + .28 - y * .062]], .013, RUST, 4);
    s.tube([[R - .05, 1.15, 0], [R + .14, 1.15, 0], [R + .14, .12, 0], [R + .7, .12, .1]], .032, ZINC, 7); s.at([R + .14, .7, 0], 90, () => { ring(s, [0, .06, 0], .075, .012, dyed([.5, .04, .03], { wet: .4 }), 9); s.box([-.03, -.06, -.05], [.03, .05, .05], BRASS); }); void r;
  },
  tanks: (s, r, n) => {
    s.box([-2.13, 0, -1], [2.13, .43, 1], CAST, { skip: 'y', bevel: .02 }); for (const [x, k] of [[-1.05, n], [1.05, n / 4]] as const) { const c = coat('concrete-plain', of(BARREL, k), { grime: .5, wet: .55 }, 1.05), R = 1; turned(s, [x, .43, 0], [[R, 0], [R, .22], [R + .025, .26], [R, .3], [R, .62], [R + .025, .66], [R, .7], [R, 1.02], [R + .025, 1.06], [R, 1.1], [R, 1.48], [R * .8, 1.55], [.3, 1.58]], c, 20); can(s, [x, 1.97, 0], .31, .1, c, 12); s.tube([[x, .62, R - .02], [x, .62, R + .1], [x, .47, R + .1]], .025, ZINC, 6); }
    s.tube([[-1.95, 1.98, 0], [1.95, 1.98, 0]], .118, ZINC, 8, true); s.tube([[-1.9, .5, 1.0], [1.9, .5, 1.0]], .025, ZINC, 6, true); s.tube([[1.9, .5, 1], [2.05, .45, 1], [2.05, .04, 1.05]], .025, ZINC, 6); cable(s, [-2, 1.95, 0], [-2.12, .1, .5]); void r;
  },
  'stair head': (s, r, n) => {
    const paint = coat('metal-sheet', of(TIN, n / 3), { grime: .8 }); s.box([-1.28, 0, -1.53], [1.28, .22, 1.53], CAST, { skip: 'yY', bevel: .012 }); s.at([0, 0, 1.5], 0, () => door(s, r, 1, 2.05, paint, .08));
    s.at([0, 2.5, .1], 0, () => { s.box([-1.5, -.12, -1.8], [1.5, .13, 1.8], PLASTER, { bevel: .02 }); s.box([-1.46, .125, -1.76], [1.46, .15, 1.76], p('concrete-dark', [1.4, 1.5, 1.8], { grime: .5 }), { skip: 'y' }); }, leaning(5));
    s.tube([[-1.32, .1, 1.2], [-1.32, 2.3, 1.2]], .035, ZINC, 7); for (const y of [.5, 1.4, 2.1]) s.box([-1.37, y, 1.14], [-1.24, y + .03, 1.26], IRON); s.box([1.24, 1.2, .5], [1.42, 1.75, .95], ZINC, { skip: 'x', bevel: .012 }); cable(s, [1.34, 1.2, .7], [1.34, .02, 1], .02); cable(s, [1.34, 1.75, .7], [1.3, 2.42, .4], .02); pot(s, r, [.95, 0, 1.8], .9);
  },
  awning: (s, r, n) => {
    const two = of(CLOTH, n), pale = n % 3 ? 0xe4ddca : two;
    for (const x of [-1.8, 1.8]) for (const z of [-1.3, 1.3]) { cane(s, [x, 0, z], [x, 2.32, z], .082); s.box([x - .16, 0, z - .16], [x + .16, .12, z + .16], CAST, { skip: 'y', bevel: .015 }); for (let i = 0; i < 3; i++) ring(s, [x, 2.2 + i * .022, z], .084, .009, ROPE, 8, 3); }
    for (const z of [-1.3, 1.3]) cane(s, [-1.98, 2.32, z], [1.98, 2.32, z], .035); for (const x of [-1.8, -.6, .6, 1.8]) cane(s, [x, 2.335, -1.62], [x, 2.335, 1.62], .024);
    // the cloth lies over the canes and sags between them; its edge hangs down in scallops
    const sag = (x: number, z: number): number => .012 + .035 * Math.abs(Math.cos(x * 2.618)) ** 3 + .006 * Math.sin(z * 7 + x * 5);
    for (let i = 0; i < 4; i++) { const c = coat('concrete-plain', i % 2 && n % 3 ? pale : two, { grime: .55, wet: .1 }), x0 = -1.84 + i * .92; sheet(s, (u, v) => { const x = x0 + u * .92, z = 1.66 - v * 3.32; return [x, 2.395 + sag(x, z), z]; }, 5, 8, c, [.92, 3.3], false); sheet(s, (u, v) => { const x = x0 + (1 - u) * .92, z = 1.66 - v * 3.32; return [x, 2.362 - .05 * Math.abs(Math.sin(x * 2.618)) ** 2 * Math.sin(v * Math.PI), z]; }, 5, 6, { ...c, tint: c.tint!.map((v) => v * .75) as unknown as RGB }, [.92, 3.3], false);
      for (const e of [1, -1]) sheet(s, (u, v) => { const x = x0 + u * .92, low = 1 - v; return [x, 2.405 + sag(x, e * 1.66) * v - low * (.2 + .045 * Math.cos(x * 13.66)), e * (1.665 + low * (.012 + .012 * Math.sin(x * 15)))]; }, 12, 1, c, [.92, .22]); }
    for (const e of [1, -1]) { const c = coat('concrete-plain', e < 0 ? two : n % 3 ? pale : two, { grime: .55 }); sheet(s, (u, v) => [e * (1.845 + (1 - v) * .015), 2.405 - (1 - v) * (.19 + .045 * Math.cos(u * 45)), 1.66 - u * 3.32], 30, 1, c, [3.3, .22]); }
    // what stands in its shade: a chest with tea things, a drum to sit on
    s.at([-.6, 0, 0], 0, () => crate(s, .73, .79, .48)); s.at([-.6, .8, 0], 0, () => { bowl(s, [.2, 0, .1], .06, .05, dyed([.5, .52, .5], { wet: .7 }), undefined, 8); bowl(s, [.38, 0, -.05], .06, .05, dyed([.5, .52, .5], { wet: .7 }), undefined, 8); turned(s, [-.15, 0, 0], [[.08, 0], [.12, .07], [.09, .14], [.03, .16], [0, .19]], dyed([.3, .12, .06], { wet: .7 }), 10); s.tube([[-.04, .06, 0], [.04, .1, 0], [.07, .14, 0]], .014, dyed([.3, .12, .06], { wet: .7 }), 5); });
    can(s, [1, 0, .3], .24, .5, dyed([.45, .06, .04], { wet: .4, grime: .5 }), 12); for (const y of [.02, .25, .47]) ring(s, [1, y, .3], .242, .012, dyed([.35, .05, .03], { wet: .4 }), 12); void r;
  },
  garden: (s, r, n) => {
    [-1.05, 0, 1.05].forEach((z, i) => {
      for (const e of [-1, 1]) for (const y of [0, .21]) s.box([-1.85, y + .005, z + (e < 0 ? -.4 : .37)], [1.85, y + .2, z + (e < 0 ? -.37 : .4)], BOARD, { skip: '', bevel: .007 }); for (const e of [-1, 1]) s.box([e < 0 ? -1.86 : 1.82, .005, z - .38], [e < 0 ? -1.82 : 1.86, .41, z + .38], BOARD, { bevel: .007 }); for (const x of [-1.86, -.02, 1.8]) for (const e of [-1, 1]) s.box([x, 0, z + (e < 0 ? -.44 : .4)], [x + .06, .46, z + (e < 0 ? -.4 : .44)], DARK_WOOD, { skip: 'y' });
      s.box([-1.82, .38, z - .37], [1.82, .425, z + .37], EARTH, { skip: 'yxXzZ' }); const what = (n >> i) % 3, g = light(of(LEAF, n + i), .5);
      if (what === 0) { for (let x = -1.55; x < 1.7; x += .52) s.at([x, .42, z], r() * 90, () => { bush(s, r, [0, 0, 0], [.2, .2, .2], 14, null, [.1, .22, .05]); ball(s, [0, .1, 0], .09, plain([.2, .32, .1], { wet: .3 }), 7); }); } // cabbages
      else if (what === 1) { for (let x = -1.6; x < 1.7; x += .4) { s.tube([[x, .4, z], [x + .02, 1.05, z]], .012, CANE, 5); bush(s, r, [x, .45, z], [.2, .5, .22], 13, null, g); for (let k = 0; k < 2; k++) ball(s, [x + between(r, -.12, .12), between(r, .55, .85), z + (k ? .13 : -.13)], .035, plain([.5, .06, .03], { wet: .6 }), 6); } } // tomatoes on canes
      else for (let x = -1.5; x < 1.7; x += .45) bush(s, r, [x, .42, z], [.27, .32, .3], 20, i % 2 ? [.55, .3, .05] : [.5, .1, .25], g);
    });
    turned(s, [2.02, 0, .55], [[.1, 0], [.12, .24], [.11, .25]], ZINC, 10); s.tube([[2.02, .12, .67], [2.02, .28, .86]], .016, ZINC, 5);
  },
  arbour: (s, r, n) => {
    for (const x of [-1.6, 1.6]) for (const z of [-1.3, 1.3]) cane(s, [x, 0, z], [x, 2.24, z], .097); for (const z of [-1.3, 0, 1.3]) cane(s, [-1.9, 2.2, z], [1.9, 2.2, z], .03); for (const x of [-1.4, -.5, .5, 1.4]) cane(s, [x, 2.24, -1.6], [x, 2.24, 1.6], .024);
    const g = light(of(LEAF, n), .5); bush(s, r, [0, 2.24, 0], [1.98, .5, 1.72], 190, null, g); bush(s, r, [-.5, 2.4, .2], [1.1, .4, 1.1], 60, [.5, .2, .32], g); bush(s, r, [1.5, .5, 1.25], [.42, 1.85, .42], 60, null, g);
    for (let i = 0; i < 5; i++) { const x = between(r, -1.4, 1.2), z = between(r, -1.1, 1.1); s.tube([[x, 2.2, z], [x, 2.02, z]], .006, CANE, 4); turned(s, [x, 1.72, z], [[.02, 0], [.075, .08], [.05, .17], [.045, .22], [.012, .3]], plain([.2, .28, .08], { wet: .4 }), 8); }
    s.box([-.63, 0, -.63], [.63, .68, .63], PLASTER, { skip: 'yY', bevel: .02 }); s.box([-.76, .68, -.76], [.76, .825, .76], CAST, { bevel: .025 }); for (const x of [-1.15, 1.15]) turned(s, [x, 0, .1], [[.17, 0], [.22, .22], [.17, .43], [0, .44]], dyed([.09, .2, .2], { wet: .7 }), 12); for (const [x, z] of [[-.2, .1], [.25, -.2]] as const) bowl(s, [x, .825, z], .055, .05, dyed([.5, .52, .5], { wet: .7 }), undefined, 8);
  },
  pavilion: (s, r, n) => {
    const c = coat('roof-tiles', of(TILE, n), { grime: .4, wet: .5 }, 1.1); s.box([-2.54, 0, -2.54], [2.54, .33, 2.54], CAST, { skip: 'y', bevel: .03 }); s.box([-.8, 0, 2.54], [.8, .17, 2.86], CAST, { skip: 'yz', bevel: .02 }); sheet(s, (u, v) => [-2.4 + u * 4.8, .334, 2.4 - v * 4.8], 1, 1, p('paving-slabs', [1.2, 1.2, 1.3], { grime: .5 }), [4.8, 4.8], false);
    for (const x of [-1.7, 1.7]) for (const z of [-1.7, 1.7]) { turned(s, [x, .33, z], [[.24, 0], [.24, .1], [.18, .16], [.155, .2], [.155, 2.5], [.2, 2.56]], LACQUER, 12, { paints: [CAST, CAST, CAST, LACQUER, LACQUER] }); for (const [dx, dz] of [[x > 0 ? -1 : 1, 0], [0, z > 0 ? -1 : 1]] as const) for (const [k, y] of [[.5, 2.68], [.3, 2.52]] as const) s.box([Math.min(x, x + dx * k) - .05, y, Math.min(z, z + dz * k) - .05], [Math.max(x, x + dx * k) + .05, y + .14, Math.max(z, z + dz * k) + .05], coat('wood-dark', 0x2f8a6d), { bevel: .015 }); }
    s.box([-1.98, 2.81, -1.98], [1.98, 3.02, 1.98], LACQUER, { bevel: .015 }); for (const e of [-1, 1]) for (let x = -1.6; x < 1.7; x += .4) { s.box([x - .1, 2.85, e * 1.98 + (e < 0 ? -.02 : 0)], [x + .1, 2.98, e * 1.98 + (e < 0 ? 0 : .02)], BRASS); s.box([e * 1.98 + (e < 0 ? -.02 : 0), 2.85, x - .1], [e * 1.98 + (e < 0 ? 0 : .02), 2.98, x + .1], BRASS); }
    // railings between the columns, but for the way in, with a bench along them
    for (const [x0, z0, x1, z1] of [[-1.7, -1.7, 1.7, -1.7], [-1.7, -1.7, -1.7, 1.7], [1.7, -1.7, 1.7, 1.7]] as const) { for (const y of [.55, 1.05]) s.tube([[x0, y, z0], [x1, y, z1]], .032, LACQUER, 6); for (let k = 1; k < 9; k++) { const x = x0 + (x1 - x0) * k / 9, z = z0 + (z1 - z0) * k / 9; s.tube([[x, .34, z], [x, 1.05, z]], .018, LACQUER, 5); } }
    hipped(s, [0, 3.3, 0], [2.6, .28, 2.6], .35, c); hipped(s, [0, 4.05, 0], [1.7, .5, 1.7], .85, c); turned(s, [0, 4.5, 0], [[.24, 0], [.21, .08], [.23, .2], [.215, .34], [.09, .44], [.12, .55], [.02, .72]], plain([.62, .42, .12], { metal: .8, wet: .6 }), 12);
    s.tube([[0, 2.82, 0], [0, 2.7, 0]], .01, CABLE, 4); turned(s, [0, 2.1, 0], [[.12, 0], [.12, .04], [.27, .14], [.3, .3], [.27, .46], [.12, .56], [.12, .6]], plain([1, .32, .1], { glow: .1 }), 12); for (const y of [2.11, 2.68]) can(s, [0, y - .02, 0], .13, .05, BRASS, 10); s.tube([[0, 2.1, 0], [0, 1.85, 0]], .025, dyed([.5, .05, .03]), 5); void r;
  },
  shrine: (s, r) => {
    const c = coat('roof-tiles', 0x3f8a6a, { grime: .4, wet: .5 }, 1.1); s.box([-.73, 0, -.58], [.73, .61, .58], CAST, { skip: 'y', bevel: .03 }); for (const e of [-1, 1]) { s.box([e * .5 - .09, .61, .38], [e * .5 + .09, 1.5, .47], LACQUER, { bevel: .01 }); s.box([e < 0 ? -.58 : .55, .61, -.45], [e < 0 ? -.55 : .58, 1.5, .4], LACQUER, {}); } s.box([-.6, 1.34, .4], [.6, 1.5, .48], LACQUER, { bevel: .01 }); s.box([-.25, 1.37, .48], [.25, 1.47, .495], BRASS);
    hipped(s, [0, 1.68, 0], [.85, .18, .7], .5, c); s.tube([[-.45, 1.92, 0], [.45, 1.92, 0]], .06, c, 6, true);
    bowl(s, [0, .61, .5], .09, .09, BRASS, EARTH, 10); for (let i = 0; i < 5; i++) { const x = -.04 + i * .02; s.tube([[x, .68, .5], [x + between(r, -.02, .02), .92, .5]], .004, dyed([.4, .1, .05]), 3); s.box([x - .004, .92, .496], [x + .004, .932, .504], plain([1, .3, .08], { glow: .3 })); } for (const x of [-.28, .28]) { can(s, [x, .61, .5], .028, .13, dyed([.5, .04, .03], { wet: .4 }), 7); ball(s, [x, .765, .5], .014, plain([1, .6, .2], { glow: .4 }), 5, 1.8); } for (const [x, z, y] of [[.13, .52, 0], [.19, .5, 0], [.16, .51, .06]] as const) ball(s, [x, .64 + y, z], .036, dyed([.55, .22, .02], { wet: .4 }), 7);
  },
  loft: (s, r, n) => {
    const c = coat('wood-planks', of(TIN, n), { grime: .6 }); for (const x of [-1, 1]) for (const z of [-.66, .66]) s.box([x - .05, 0, z - .05], [x + .05, .6, z + .05], DARK_WOOD, { skip: 'yY' }); s.box([-1.07, .02, -.72], [1.07, .6, .72], BOARD, { skip: 'yY' });
    for (const [x0, x1, z, e] of [[-1.17, 1.17, .82, 1], [-1.17, 1.17, -.82, -1]] as const) for (let y = .6; y < 1.95; y += .2) s.box([x0, y, e > 0 ? z - .01 : z - .02], [x1, y + .192, e > 0 ? z + .02 : z + .01], c, { bevel: .005 }); for (const x of [-1.17, 1.17]) for (let y = .6; y < 1.95; y += .2) s.box([x - .015, y, -.82], [x + .015, y + .192, .82], c);
    s.box([-.95, 1.2, .84], [.1, 1.8, .85], plain([.012, .012, .012]), { skip: 'z' }); for (let x = -.95; x <= .11; x += .07) s.tube([[x, 1.2, .86], [x, 1.8, .86]], .005, IRON, 3); for (const y of [1.2, 1.5, 1.8]) s.tube([[-.97, y, .86], [.12, y, .86]], .009, IRON, 4); s.box([.25, 1.1, .84], [.95, 1.16, 1.22], BOARD, { bevel: .008 }); for (const x of [.4, .75]) s.box([x - .08, 1.18, .83], [x + .08, 1.42, .85], plain([.012, .012, .012]), { skip: 'z' });
    s.at([0, 2.1, 0], 0, () => tin(s, 1.3, 1, .06, coat('metal-sheet', of(TIN, n / 3), { grime: .7 }), r), leaning(7)); for (let i = 0; i < 3; i++) pigeon(s, r, [between(r, -.9, .9), 2.23 - .12 * (i - 1) * .9, (i - 1) * .55]); pigeon(s, r, [.6, 1.16, 1.05]);
  },
  coolers: (s, r, n) => {
    for (const z of [-.42, .42]) s.box([-1.93, .07, z - .05], [1.93, .255, z + .05], IRON, { bevel: .008 }); s.box([-1.92, .06, -.47], [1.92, .25, .47], IRON, { skip: 'yzZ' }); for (const x of [-1.8, 0, 1.8]) for (const z of [-.42, .42]) s.box([x - .07, 0, z - .07], [x + .07, .08, z + .07], plain([.03, .03, .03]));
    for (let i = 0; i < 2 + n % 2; i++) { const x = -1.25 + i * 1.25, c = p('metal-sheet', [2, 2, 2], { grime: between(r, .6, 1), wet: .3 }); s.at([x, .68, 0], 0, () => {
      s.box([-.52, -.455, -.375], [.52, .46, .375], c, { bevel: .022 }); s.box([-.54, .46, -.4], [.54, .482, .4], c, { bevel: .006 }); can(s, [0, 0, 0], .001, .001, c, 3);
      // the fan behind its grille, looking forwards; louvres at its side
      s.at([-.13, .02, .377], 0, () => { const q = (a: number, d: number, z: number): V3 => [Math.cos(a) * d, Math.sin(a) * d, z], disc = (d: number, z: number, by: Paint): void => { for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832, b = (k + 1) / 14 * 6.2832; s.quad([0, 0, z], q(a, d, z), q(b, d, z), [0, 0, z], by); } }; disc(.33, .003, plain([.02, .02, .022])); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832 + n; s.quad(q(a, .05, .008), q(a + .15, .3, .008), q(a + .75, .27, .012), q(a + .7, .05, .008), plain([.09, .09, .1], { wet: .3 })); } for (const d of [.1, .18, .26, .34]) s.tube(Array.from({ length: 17 }, (_, k) => q(k / 16 * 6.2832, d, .025)), d > .3 ? .014 : .005, IRON, 4); for (let k = 0; k < 6; k++) s.tube([q(k / 6 * 6.2832, .04, .026), q(k / 6 * 6.2832, .34, .026)], .005, IRON, 3); });
      for (let y = -.32; y < .36; y += .075) s.quad([.27, y, .38], [.47, y, .38], [.47, y + .05, .392], [.27, y + .05, .392], IRON); s.tube([[.52, -.2, -.1], [.62, -.2, -.1], [.62, -.4, -.1], [.62, -.42, -.55]], .025, dyed([.5, .5, .47], { grime: .8 }), 6); s.tube([[.52, -.28, -.1], [.585, -.28, -.1], [.585, -.42, -.12], [.585, -.42, -.55]], .013, BRASS, 5);
    }); }
    s.tube([[-1.9, .3, -.56], [1.9, .3, -.56]], .035, dyed([.5, .5, .47], { grime: .8 }), 6, true);
  },
  'roof light': (s) => {
    s.box([-1.33, 0, -1.03], [1.33, .4, 1.03], CAST, { skip: 'yY', bevel: .02 }); const lo = (x: number, z: number): V3 => [x * 1.22, .365, z * .92], hi = (x: number, z: number): V3 => [x * .38, .875, z * .29];
    s.box([-1.33, .36, .9], [1.33, .4, 1.03], CAST, { skip: 'yz' }); s.box([-1.33, .36, -1.03], [1.33, .4, -.9], CAST, { skip: 'yZ' }); for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([lo(x, z), hi(x, z)], .032, IRON, 5); for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]] as const) { s.tube([lo(a[0], a[1]), lo(b[0], b[1])], .032, IRON, 5); s.tube([hi(a[0], a[1]), hi(b[0], b[1])], .034, IRON, 5); for (const f of [.2, .4, .6, .8]) { const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; s.tube([lo(x, z), hi(x, z)], .016, IRON, 4); } }
  },
  washing: (s, r, n) => {
    for (const x of [-2, 2]) { cane(s, [x, 0, 0], [x, 2.16, 0], .075); s.tube([[x, 2.05, -.32], [x, 2.05, .32]], .022, CANE, 6, true); s.box([x - .2, 0, -.2], [x + .2, .11, .2], CAST, { skip: 'y', bevel: .015 }); } for (const z of [-.28, .28]) wire(s, [-2, 2.07, z], [2, 2.07, z], .05, .006, ROPE, 8); s.tube([[-2.13, 2.05, 0], [2.13, 2.05, 0]], .05, CANE, 7, true);
    bowl(s, [between(r, -.8, .8), 0, .4], .24, .15, dyed(of([[.5, .05, .04], [.03, .16, .4], [.05, .3, .2]] as RGB[], n), { wet: .5 }), undefined, 12);
  },
  aerial: (s, r, n) => {
    s.box([-.37, 0, -.37], [.37, .215, .37], CAST, { skip: 'y', bevel: .025 }); s.tube([[0, .2, 0], [0, 4.24, 0]], .05, ZINC, 7, true); s.at([0, 0, 0], n % 180, () => { s.tube([[0, 3.32, -.06], [0, 4.16, -.06]], .012, ZINC, 4); [3.4, 3.75, 4.1].forEach((y, i) => { const w = .7 - i * .14; s.tube([[-w, y, 0], [w, y, 0]], .037, ZINC, 5, true); for (let k = -2; k <= 2; k++) s.tube([[k * w * .45, y, -.2], [k * w * .45, y, .2]], .009, ZINC, 4, true); }); });
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + n; s.tube([[0, 2.9, 0], [Math.cos(a) * .44, .2, Math.sin(a) * .44]], .005, IRON, 3); } cable(s, [.05, 3.3, 0], [.4, .03, .3], .03); if (n % 3 === 0) s.at([0, 1.7, .06], n % 90 - 45, () => { sheet(s, (u, v) => { const a = u * 6.2832, d = v * .36; return [Math.cos(a) * d, Math.sin(a) * d + .02, .1 + d * d * .9]; }, 14, 3, p('metal-sheet', [1.8, 1.8, 1.8], { grime: .7 }), [1, .4]); s.tube([[0, .02, .1], [0, .02, .42]], .01, IRON, 4); }); void r;
  },
  pipes: (s, r, n, long) => {
    const L = long / 2, c = coat('metal-sheet', of(TIN, n), { grime: .7, wet: .35 }); for (const [z, q, by] of [[-.14, .105, c], [.18, .135, RUST]] as const) { s.tube([[-L - .02, .42, z], [L + .02, .42, z]], q, by, 12, true); for (let x = -L + .1; x <= L - .05; x += Math.max(1, (long - .2) / Math.max(1, Math.round(long / 1.7)))) s.tube([[x - .03, .42, z], [x + .03, .42, z]], q * 1.35, IRON, 10, true); }
    for (const e of [-1, 1]) { const x = e * (L - .4); s.box([x - .15, 0, -.43], [x + .15, .315, .43], CAST, { skip: 'y', bevel: .02 }); for (const [z, q] of [[-.14, .11], [.18, .14]] as const) s.tube(Array.from({ length: 8 }, (_, i): V3 => { const a = i / 7 * Math.PI; return [x, .42 + Math.sin(a) * q, z + Math.cos(a) * q]; }), .012, IRON, 4); }
    const x = between(r, -.3, .3) * long; s.tube([[x, .52, .18], [x, .74, .18]], .022, IRON, 6); ring(s, [x, .74, .18], .11, .014, dyed([.5, .04, .03], { wet: .4, grime: .5 }), 12, 5); for (let k = 0; k < 2; k++) s.tube([[x - Math.cos(k * 1.57) * .11, .74, .18 - Math.sin(k * 1.57) * .11], [x + Math.cos(k * 1.57) * .11, .74, .18 + Math.sin(k * 1.57) * .11]], .009, IRON, 4);
    s.tube([[L + .02, .42, -.14], [L + .14, .42, -.14], [L + .18, .36, -.14], [L + .18, 0, -.14]], .105, c, 10); s.tube([[-L - .02, .42, .18], [-L - .12, .42, .18], [-L - .18, .34, .18], [-L - .18, 0, .18]], .135, RUST, 10);
  },
  sign: (s, r, n) => {
    for (const x of [-1.7, 1.7]) { s.box([x - .1, 0, -.38], [x + .1, .05, .0], IRON, { skip: 'y' }); for (const [px, pz] of [[-.085, -.365], [.085, -.365], [-.085, -.035], [.085, -.035]] as const) s.box([x + px - .02, 0, pz - .02], [x + px + .02, 4.4, pz + .02], RUST, { skip: 'yY' }); for (let y = .1; y < 4.2; y += .5) { s.tube([[x - .1, y, -.37], [x - .1, y + .5, -.03]], .01, RUST, 3); s.tube([[x + .1, y + .5, -.37], [x + .1, y, -.03]], .01, RUST, 3); } s.tube([[x, 3.2, -.38], [x, .03, -1.15]], .025, RUST, 5); s.box([x - .09, 0, -1.25], [x + .09, .1, -1.05], CAST, { skip: 'y' }); }
    // the board keeps the city's own letters: here is only its frame, with lamps over it, and what holds it from behind
    const F = coat('metal-sheet', of(CLOTH, n), { grime: .7 }, .55); for (const [x0, y0, x1, y1] of [[-2.46, 4.33, 2.46, 4.42], [-2.46, 2.3, 2.46, 2.47], [-2.46, 2.3, -2.37, 4.42], [2.37, 2.3, 2.46, 4.42]] as const) s.box([x0, y0, -.12], [x1, y1, .235], F, { bevel: .01 }); for (const y of [2.8, 3.4, 4]) s.tube([[-2.4, y, -.1], [2.4, y, -.1]], .025, RUST, 5);
    for (const x of [-1.8, -.6, .6, 1.8]) { s.tube([[x, 4.42, .05], [x, 4.6, .2], [x, 4.6, .55]], .012, IRON, 5); turned(s, [x, 4.5, .55], [[.12, 0], [.05, .08], [.015, .1]], IRON, 8); ball(s, [x, 4.5, .55], .04, plain([1, .74, .42], { glow: .14 }), 6); } cable(s, [-2.4, 2.35, -.1], [-1.9, .05, -.5], .1); void r;
  },
  parapet: (s, r, n, long) => {
    const L = long / 2, brick = n % 3 === 0, body = brick ? dyed([.32, .14, .09], { grime: .8 }) : coat('concrete-stained', of([0xb4b0a6, 0xb4b0a6, 0xc9a57a, 0x9db3a2, 0xb5705f], n), { grime: .8, wet: .3 });
    if (brick) for (let y = 0, row = 0; y < .7; y += .0887, row++) for (let x = -L - (row % 2) * .12; x < L; x += .25) { const a = Math.max(-L, x + .005), b = Math.min(L, x + .243); if (b - a > .03) s.box([a, y + .005, -.137], [b, y + .083, .137], { ...body, tint: body.tint!.map((v) => v * between(r, .75, 1.2)) as unknown as RGB }, { skip: 'yY' + (a > -L ? 'x' : '') + (b < L ? 'X' : '') }); }
    s.box([-L - .003, 0, brick ? -.128 : -.137], [L + .003, .722, brick ? .128 : .137], brick ? dyed([.2, .18, .16], { grime: .9 }) : body, { skip: 'yY' });
    const many = Math.max(1, Math.round(long / .62)), w = (long + .03) / many; for (let i = 0; i < many; i++) { const x = -L - .015 + i * w, off = between(r, -.012, .012); s.box([x + .005, .715 + off * .3, -.185 + off], [x + w - .005, .79 + off * .5, .185 + off], CAST, { bevel: .014 }); } if (long > 2) s.tube([[between(r, -.3, .3) * long, .08, .1], [between(r, -.3, .3) * long, .05, .27]], .035, ZINC, 6);
  },
};
/** a chest of boards round a box that is a little smaller */
function crate(s: Shape, hx: number, high: number, hz: number): void { for (const e of [-1, 1]) { const n = Math.max(2, Math.round(high / .15)); for (let i = 0; i < n; i++) { const y = i * high / n; s.box([-hx, y + .004, e < 0 ? -hz : hz - .03], [hx, y + high / n - .004, e < 0 ? -hz + .03 : hz], BOARD, { bevel: .005 }); s.box([e < 0 ? -hx : hx - .03, y + .004, -hz + .03], [e < 0 ? -hx + .03 : hx, y + high / n - .004, hz - .03], BOARD); } for (const z of [-1, 1]) s.box([e * hx - .045, 0, z * hz - .045], [e * hx + .045, high, z * hz + .045], DARK_WOOD, { skip: 'y' }); } s.box([-hx, high - .02, -hz], [hx, high + .01, hz], BOARD, { bevel: .008 }); }
/** a pigeon that sits: body, head, tail, feet */
export function pigeon(s: Shape, r: Dice, at: V3): void {
  const k = between(r, .7, 1.3), c = plain((r() < .25 ? [.5, .48, .44] as RGB : [.16, .17, .2] as RGB).map((v) => v * k) as unknown as RGB, { wet: .2 }); s.at(at, r() * 360, () => { turned(s, [0, .03, 0], [[.02, 0], [.065, .05], [.06, .1], [.035, .15], [.03, .19]], c, 7); ball(s, [0, .235, .012], .032, plain([.06, .1, .09], { wet: .4 }), 6); s.box([-.006, .225, .035], [.006, .237, .06], plain([.3, .25, .2])); s.quad([-.03, .08, -.04], [.03, .08, -.04], [.035, .035, -.16], [-.035, .035, -.16], c, { normal: [0, 1, -.3] }); s.quad([.03, .08, -.04], [-.03, .08, -.04], [-.035, .035, -.16], [.035, .035, -.16], c); });
}

/** draws that thing where it stands. False: this kind has no look of its own for near by */
export function drawn(s: Shape, [kind, x, y, z, deg, no, long = 0]: RoofRow): boolean {
  const look = LOOK[KINDS[kind]!.name]; if (!look) return false; s.at([x, y, z], deg, () => look(s, dice(no * 7 + 13), no, long)); return true;
}
/** all of these in one piece */
export function things(rows: readonly RoofRow[]): THREE.BufferGeometry { const s = new Shape(); for (const r of rows) drawn(s, r); return whole(s.build()); }
/** what hangs on their lines: real shirts, trousers and sheets that move in the wind (washing.ts) */
export function clothes(rows: readonly RoofRow[]): THREE.BufferGeometry {
  const c = new Green(); for (const [kind, x, y, z, deg, no] of rows) { if (KINDS[kind]!.name !== 'washing') continue; const a = deg * Math.PI / 180, at = (l: number): V3 => [x + l * Math.cos(a), y + 2.035, z - l * Math.sin(a)]; line(c, null, at(-2.3), at(2.3), { seed: no * 7 + 3, near: 0, sag: 0 }); } return whole(c.build());
}
export const SHAPED = Object.keys(LOOK);
/** The plain boxes that such a thing is drawn round, for whoever sets one up where the plain city has none (src/districts/mill-roofs): walls, posts and what is inside */
export function bodies(s: Shape, [kind, x, y, z, deg, no, long = 0]: RoofRow): void {
  const SCAN: Record<number, string> = { 0: 'concrete-stained', 1: 'concrete-stained', 3: 'metal-sheet', 5: 'concrete-cast', 11: 'wood-planks', 22: 'metal-flaking' };
  s.at([x, y, z], deg, () => { for (const { at, half: [hx, hy, hz], as, tint, turn = 0, lean = 0, hip } of KINDS[kind]!.parts(no, long)) if (hip === undefined) s.at(at, turn, () => s.box([-hx, -hy, -hz], [hx, hy, hz], as === 9 || as === 13 ? plain(light(tint), as === 13 ? { glow: .3 } : { wet: .8 }) : coat(SCAN[as] ?? 'concrete-plain', tint, { grime: .6, wet: .2 })), lean ? leaning(lean) : undefined); });
}
