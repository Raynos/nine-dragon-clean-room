// A deep street for judging depth, haze and light, framed like the approved picture 02b: shops near, then a dozen layers of
// walls, windows and bridges, each farther back and higher. A test ground: not the city, and not a plan of it.
import { ROOMS } from '../parts/panes';
import { GOLD, GREEN, PINK, RED, TEAL, VIOLET, WARM, arch, awning, balcony, coveredBridge, hangSign, lantern, neonSign, rail, shop, stool } from '../parts/parts';
import { aerial, airBox, cage, creeper, greens, homeBalcony, leanTo, line, tank, washing } from '../doors/hanging';
import type { Paint, Shape, V3 } from '../parts/shape';
import type { Steam } from '../parts/steam';
import { farCity, type Far } from './canyon';
import { BAY, dice, house, type Kind, type RGB, type Spot } from './street';

export type Box = readonly [low: V3, high: V3];
/** half the street, how far the shops go, and how high they stand */
export const HALF = 5.2;
const SHOPS = 5, FLOORS = 2, TALL = 3.7 + FLOORS * 2.95, NEAR = 6, LAYERS = 11, STEP = 15;
const BACK = NEAR - SHOPS * BAY;

/** as low as somebody who sits on a stool: 02b looks up from there, so that people stand tall before the light */
export const GORGE_SPOT: Spot = { eye: [.4, .6, 4], yaw: 4, pitch: 19, fov: 58 };

interface Block { side: 1 | -1; x: number; z0: number; z1: number; high: number; seed: number }
/** The far walls step in and out by turns, so that every second front shows its windows, and rise as they go back. */
const BLOCKS: Block[] = (() => {
  const r = dice(77), out: Block[] = [];
  for (let i = 0; i < LAYERS; i++) for (const side of [-1, 1] as const) out.push({ side, x: 7 + ((i + (side > 0 ? 1 : 0)) % 2) * 3.8 + i * .35 + r() * 1.4, z0: BACK - i * STEP, z1: BACK - (i + 1) * STEP, high: 40 + i * 5 + r() * 24, seed: i * 2 + (side > 0 ? 1 : 0) });
  return out;
})();
/** The gorge bends: what closes the view is more city, tower behind tower, each higher and paler than the one before. Between
 *  the last two is a slit, and only there the day comes down. A list of this test ground, not of any real place. */
const ENDS: readonly Far[] = [
  { x: -10, z: BACK - 5 * STEP, wide: 11, high: 88, seed: 1 }, { x: 10, z: BACK - 6 * STEP, wide: 11, high: 108, seed: 2 }, { x: -6.5, z: BACK - 7.5 * STEP, wide: 11, high: 128, seed: 3 }, { x: 8.5, z: BACK - 9 * STEP, wide: 11, high: 150, seed: 4 },
  { x: -31, z: BACK - LAYERS * STEP, wide: 56, high: 185, seed: 5 }, { x: 33, z: BACK - (LAYERS + 1) * STEP, wide: 56, high: 205, seed: 6 }, { x: 0, z: BACK - (LAYERS + 3) * STEP, wide: 40, high: 105, seed: 7 },
];
interface Way { z: number; y: number; kind: 'arch' | 'covered' }
const WAYS: Way[] = (() => {
  const r = dice(5), out: Way[] = [{ z: -24, y: 13, kind: 'arch' }];
  for (let i = 0; i < LAYERS; i++) for (let k = 0; k < 1 + (i & 1); k++) out.push({ z: BACK - i * STEP - 2 - r() * 11, y: 16 + k * 21 + r() * 12 + i * 2.2, kind: r() < .24 && i > 4 ? 'covered' : 'arch' });
  return out;
})();

export type Skin = [scan: string, tint: RGB];
const SKINS: Skin[] = [['concrete-stained', [.62, .66, .7]], ['concrete-cast', [.6, .64, .7]], ['plaster-mossy', [.56, .6, .6]], ['concrete-boards', [.62, .65, .7]]];

const frames: RGB[] = [[1.6, 1.9, 1.7], [2, 1.5, 1.3], [1, 1.5, 1.3]];
const LIT: RGB[] = [[1.5, .92, .46], [1.5, 1, .55], [1.45, 1.08, .7], [1.5, .8, .36], [.8, 1.15, 1.4]];
interface Stack { x0: number; x1: number; high: number; floor: number; from: number; steps: { y0: number; y1: number; out: number }[]; paint: Paint }
/** A wall is a row of narrow houses that lean on each other. Each has its own width, height, floors and colour, and steps in
 *  and out as it climbs, because everybody built on top of somebody else. */
function stacks(wide: number, high: number, r: () => number, foot = 3.2, skins = SKINS, /** how much the roofs differ, as a part of the height */ ragged = .3, /** metres that upper floors may stand out over the street */ most = 2.7): Stack[] {
  const out: Stack[] = [], h = wide / 2;
  for (let x = -h; x < h - .1;) {
    let w = 2 + r() * 1.7; if (h - x - w < 1.7) w = h - x;
    const skin = skins[Math.floor(r() * skins.length)], shade = 1.7 + r() * 1.2, floor = 2.45 + r() * .65, from = foot + r() * .5, top = high * (1.02 - ragged + r() * ragged), steps: Stack['steps'] = [];
    let y = from, stick = out.length % 2 ? 1.3 + r() * 1.1 : r() * .7;
    while (y < top) { const y1 = y + floor * (1 + Math.floor(r() * 3)); steps.push({ y0: y, y1, out: Math.min(most, stick) }); y = y1; const by = (.45 + r() * .95) * (r() < .5 ? -1 : 1); stick = stick + by < 0 || stick + by > 2.7 ? stick - by : stick + by; stick = Math.min(2.7, Math.max(0, stick)); }
    out.push({ x0: x, x1: x + w, high: y, floor, from, steps, paint: { scan: skin[0], tint: skin[1].map((c) => c * shade) as unknown as RGB, wet: .9, grime: skins === SKINS ? .6 : .75 } }); x += w;
  }
  return out;
}
const outAt = (k: Stack | undefined, y: number): number => k?.steps.find((q) => y >= q.y0 && y < q.y1)?.out ?? 0;
const TIN: Paint = { scan: 'roof-tin', tint: [.8, .9, 1], wet: 1, grime: .8 };

/** Somebody at a lit window: head and shoulders, dark against the room. */
function figure(s: Shape, x: number, y: number, z: number, tall: number): void {
  const dark: Paint = { scan: 'plain', tint: [.03, .025, .025] }, w = .23, neck = y + tall * .62, top = y + tall * .92;
  s.quad([x - w, y, z], [x + w, y, z], [x + w * .8, neck, z], [x - w * .8, neck, z], dark); s.quad([x - .09, neck, z], [x + .09, neck, z], [x + .075, top, z], [x - .075, top, z], dark);
}

/** Old paint that came off, or that never did: a torn patch of another colour on a wall facing +z. */
export function patch(s: Shape, x: number, y: number, z: number, w: number, h: number, paint: Paint, r: () => number, /** close to the lens: finer edges, loose flakes round them, and the shade of the paint that lifts */ fine = false): void {
  const n = fine ? 260 : 96, a = r() * 9, b = r() * 9, rim = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return .66 + .15 * Math.sin(t * 3 + a) + .1 * Math.sin(t * 7 + b) + .03 * Math.sin(t * 17 + a * 3) + .025 * Math.sin(t * 29 + b * 5) + (fine ? .022 * Math.sin(t * 53 + a * 7) + .016 * Math.sin(t * 91 + b * 3) : 0) + r() * .05; });
  const torn = (X: number, Y: number, Z: number, W: number, H: number, k: readonly number[], c: Paint): void => { const m = k.length, edge = k.map((q, i) => { const t = i / m * Math.PI * 2, u = X + Math.cos(t) * W * q, v = Y + Math.sin(t) * H * q; return s.point([u, v, Z], [0, 0, 1], u, v, c); }), mid = s.point([X, Y, Z], [0, 0, 1], X, Y, c); for (let i = 0; i < m; i++) s.tri(mid, edge[i], edge[(i + 1) % m]); };
  if (!fine) { torn(x, y, z, w, h, rim, paint); return; }
  const dark: Paint = { ...paint, tint: (paint.tint ?? [1, 1, 1]).map((c) => c * .3) as unknown as RGB, grime: 1 };
  const both = (X: number, Y: number, W: number, H: number, k: readonly number[], lift: number): void => { torn(X, Y, z, W, H, k, dark); torn(X - lift * .7, Y - lift, z + .002, W, H, k, paint); };
  both(x, y, w, h, rim, .014);
  for (let i = 0; i < 46; i++) { const at = Math.floor(r() * n), t = at / n * Math.PI * 2, q = rim[at] * (1.02 + r() * r() * .5), size = (.012 + r() * r() * .075) * (.6 + Math.min(w, h)), m = 7 + Math.floor(r() * 5); both(x + Math.cos(t) * w * q, y + Math.sin(t) * h * q, size * (.6 + r() * .8), size, Array.from({ length: m }, () => .55 + r() * .5), .007); }
}

/** One far wall. `toEye` is the end of the wall (-1 or 1 along x) that faces those who walk up the street. */
export function farWall(s: Shape, wide: number, high: number, seed: number, near: boolean, toEye: -1 | 0 | 1, shops = true, o: { skins?: Skin[]; /** in the sun: things hang on every bay, and awnings are hung by whoever asks */ day?: boolean; /** far off in the sun: what the near walls carry, at a tenth of the detail */ dots?: boolean; /** metres that upper floors may stand out */ most?: number } = {}): void {
  const r = dice(seed + 400), row = stacks(wide, high, r, shops ? 3.2 : 0, o.skins, o.dots ? .13 : .3, o.most), paint = row[0].paint, h = wide / 2;
  if (shops) s.quad([-h, 0, 0], [h, 0, 0], [h, 3.9, 0], [-h, 3.9, 0], paint);
  // a tower in the sun is a house first, and boxes hung on it second: two or three bays in a row share one flat wall
  const calm = new Set<Stack>(); if (o.dots) for (let i = 0; i < row.length;) { const m = 1 + Math.floor(r() * 2.4), of = row.slice(i, i + m); if (m > 1) for (const k of of) { calm.add(k); k.paint = of[0].paint; k.floor = of[0].floor; k.from = of[0].from; k.high = of[0].high; k.steps = of[0].steps.length > 2 ? [{ y0: k.from, y1: of[0].steps[of[0].steps.length >> 1].y0, out: .9 }, { y0: of[0].steps[of[0].steps.length >> 1].y0, y1: k.high, out: .4 }] : [{ y0: k.from, y1: k.high, out: .6 }]; } i += m; }
  // (what is far must shine through more air)
  const through = o.day ? .35 : seed >= 700 ? 3.2 : near ? 1.1 : 1.9;
  // (cheap ones from 45 m on)
  const far = (seed >= 4 && seed < 300) || seed >= 700; let one = seed * 1000;
  const windowAt = (x: number, y: number, z: number, wd: number, tl: number, right?: V3): void => {
    const lit = r() < .62; s.pane({ at: [x, y, z], right, wide: wd, tall: tl, room: Math.floor(r() * 8), lit: lit ? (.6 + r() * 1.5) * through : 0, colour: LIT[Math.floor(r() * LIT.length)] });
    // (in the sun a window without a frame is a black hole)
    if (o.day && near && right) { const f: Paint = { scan: 'metal-green', tint: frames[Math.floor(wd * 97) % 3], grime: .5 }, d = right[2] > 0 ? 1 : -1, e = d > 0 ? -1 : 1, bar = (a: number, b: number, c: number, g: number): void => { const z0 = z + a * d, z1 = z + c * d; s.box([Math.min(x - e * .01, x + e * .07), y + b, Math.min(z0, z1)], [Math.max(x - e * .01, x + e * .07), y + g, Math.max(z0, z1)], f, { skip: 'yz' }); };
      bar(-.06, -.06, wd + .06, 0); bar(-.06, tl, wd + .06, tl + .06); bar(-.06, 0, 0, tl); bar(wd, 0, wd + .06, tl); for (let i = 1, n = Math.max(2, Math.round(wd / .5)); i < n; i++) bar(wd * i / n - .02, 0, wd * i / n + .02, tl); bar(0, tl * .68, wd, tl * .68 + .04); }
    if (o.day && near && !right) { const f: Paint = { scan: 'metal-green', tint: frames[Math.floor(wd * 97) % 3], grime: .5 }, t = .05, box = (a: number, b: number, c: number, d: number): void => s.box([x + a, y + b, z - .01], [x + c, y + d, z + .05], f, { skip: 'z' }); box(-t, -t, wd + t, 0); box(-t, tl, wd + t, tl + t); box(-t, 0, 0, tl); box(wd, 0, wd + t, tl); for (let i = 1, n = Math.max(2, Math.round(wd / .5)); i < n; i++) box(wd * i / n - .02, 0, wd * i / n + .02, tl); box(0, tl * .68, wd, tl * .68 + .04); s.box([x - .12, y - .14, z], [x + wd + .12, y - .05, z + .14], { scan: 'concrete-plain', tint: [1.5, 1.5, 1.5], grime: .8 }, { skip: 'z' }); }
    if (lit && !right && seed < 700 && wd > .6 && r() < .12) figure(s, x + wd * (.3 + r() * .4), y, z + .012, Math.min(tl * .9, 1));
  };
  // By day nothing hides a bare wall. Every bay carries three to five things, with dice of their own, so that the night's walls stay.
  const clutter = (k: Stack, z: number, y: number, f: number, at: number): void => {
    const e = dice(seed * 977 + at * 131 + f * 17), W = k.x1 - k.x0, mid = (k.x0 + k.x1) / 2, tall = k.floor, cheap = far || e() < (o.day ? .3 : .8), n = (): number => ++one;
    const other = (o.skins ?? SKINS)[Math.floor(e() * (o.skins ?? SKINS).length)];
    if (e() < .7) patch(s, k.x0 + W * (.25 + e() * .5), y + tall * (.2 + e() * .6), z + .007, W * (.16 + e() * .2), tall * (.12 + e() * .2), { scan: other[0], tint: other[1].map((c) => c * (1.1 + e() * .8)) as unknown as RGB, grime: .8 }, e);
    // pipes at the edge of each house: old iron, some of it new, each with rust below its clamps
    for (let i = 0, m = 1 + Math.floor(e() * 3); i < m; i++) { const x = k.x0 + .1 + i * .13, c = e(); s.tube([[x, y, z + .07], [x, y + tall, z + .07]], .03 + e() * .035, { scan: 'metal-flaking', tint: c < .4 ? [1.5, 1.1, .85] : c < .7 ? [1.1, 1.4, 1.3] : [1.9, 1.9, 1.8], grime: .9 }, 6); s.box([x - .07, y + tall * .5, z], [x + .07, y + tall * .5 + .05, z + .13], { scan: 'metal-flaking', tint: [.7, .5, .4], grime: 1 }, { skip: 'z' }); }
    // bundles of wire under the ceiling, from house to house
    for (let i = 0, m = 2 + Math.floor(e() * 3); i < m; i++) { const h = y + tall - .2 - i * .05 - e() * .12, sag = .05 + e() * .22; s.tube(Array.from({ length: 5 }, (_, j): V3 => [k.x0 + W * j / 4, h - Math.sin(j / 4 * Math.PI) * sag, z + .06 + i * .02]), .011, { scan: 'plain', tint: [.025, .025, .028] }, 4); }
    if (e() < .85) s.at([k.x0 + W * (.25 + e() * .5), y + .15, z], 0, () => airBox(s, { seed: n(), far: cheap }));
    if (e() < .42) s.at([mid, y + tall - .35, z], 0, () => washing(s, { wide: W * (.6 + e() * .3), seed: n(), far: cheap }));
    if (e() < .4) s.at([mid, y + .2, z], 0, () => greens(s, { wide: W * (.4 + e() * .4), seed: n(), far: cheap }));
    if (e() < .4) s.at([mid, y + tall * .78, z], 0, () => leanTo(s, { wide: W * (.6 + e() * .35), seed: n(), far: cheap }));
    if (e() < .45) creeper(s, e, k.x0 + W * .1, k.x0 + W * (.3 + e() * .6), y + tall, z + .06, .8 + e() * 1.6, cheap);
  };
  const dots = (k: Stack, z: number, y: number, f: number, at: number): void => {
    const e = dice(seed * 733 + at * 97 + f * 13), W = k.x1 - k.x0, tall = k.floor, mid = (k.x0 + k.x1) / 2, old = (c: number): Paint => ({ scan: 'concrete-stained', tint: [c, c * .97, c * .92], grime: 1 });
    // a stain down from the ceiling, a walk with its rail and shade, a hood, an air box, and washing as dots
    for (let i = 0; i < 2; i++) if (e() < .6) { const w = W * (.08 + e() * .22), x = k.x0 + e() * (W - w); s.quad([x, y + tall * e() * .6, z + .006], [x + w * .7, y + tall * e() * .6, z + .006], [x + w, y + tall, z + .006], [x, y + tall, z + .006], { ...k.paint, tint: k.paint.tint!.map((c) => c * (.45 + e() * .3)) as unknown as RGB, grime: 1 }); }
    if (e() < .5) { const a = k.x0 + W * e() * .25, b = k.x1 - W * e() * .25, c: Paint = { scan: 'plain', tint: [.05, .055, .06] }; s.quad([a, y + 1, z + .01], [b, y + 1, z + .01], [b, y + tall - .25, z + .01], [a, y + tall - .25, z + .01], c); s.box([a, y + .1, z], [b, y + 1, z + .75], old(.8 + e() * .8), { skip: 'z' }); for (let i = 1; i < 4; i++) { const x = a + (b - a) * i / 4; s.quad([x - .04, y + 1, z + .72], [x + .04, y + 1, z + .72], [x + .04, y + tall - .2, z + .72], [x - .04, y + tall - .2, z + .72], old(1.1)); } }
    else { const n = 2 + Math.floor(e() * 3); for (let i = 0; i < n; i++) { const w = W / n * (.35 + e() * .25), x = k.x0 + W * (i + .5) / n - w / 2, h = .8 + e() * .5, v = y + .6 + e() * .3; s.quad([x - .08, v - .08, z + .012], [x + w + .08, v - .08, z + .012], [x + w + .08, v + h + .08, z + .012], [x - .08, v + h + .08, z + .012], old(1.6)); s.pane({ at: [x, v, z + .02], wide: w, tall: h, room: Math.floor(e() * 8), lit: 0 }); } }
    if (e() < .4) s.box([mid - W * .4, y + tall - .3, z], [mid + W * .4, y + tall - .22, z + .8], TIN, { skip: 'z' });
    if (e() < .5) { const x = k.x0 + W * (.1 + e() * .6); s.box([x, y + .2, z], [x + .8, y + .75, z + .45], old(1.7), { skip: 'z' }); }
    if (e() < .5) for (let i = 0, n = 3 + Math.floor(e() * 4); i < n; i++) { const x = k.x0 + W * (.1 + .8 * i / n), w = W / n * .55, h = .5 + e() * .5, c = e(); s.quad([x, y + tall - .5 - h, z + .9], [x + w, y + tall - .5 - h, z + .9], [x + w, y + tall - .5, z + .9], [x, y + tall - .5, z + .9], { scan: 'plain', tint: c < .6 ? [.55, .54, .5] : c < .8 ? [.32, .16, .14] : [.16, .24, .34] }); }
  };
  // green over the edges, as dots: clumps of leaves on a rail or a hood, and what hangs from them
  const leafy = (k: Stack, z: number, y: number, f: number, at: number): void => {
    const e = dice(seed * 541 + at * 71 + f * 23), W = k.x1 - k.x0; if (e() > .5) return;
    const x = k.x0 + W * e() * .6, w = .7 + e() * 1.5, over = y + (e() < .5 ? 1.05 : k.floor - .1), n = 7 + Math.floor(e() * 7);
    for (let i = 0; i < n; i++) { const a = x + w * i / n, h = .25 + e() * .3, down = e() * e() * 1.5, c = .7 + e() * .7, g: Paint = { scan: 'plain', tint: [.035 * c, .06 * c, .018 * c] }; s.quad([a, over - down, z + .82], [a + w / n * 1.5, over - down * .7, z + .84], [a + w / n * 1.2, over + h, z + .8], [a + w / n * .2, over + h * .8, z + .8], g, { normal: [.2, .5, .84] }); }
  };
  row.forEach((k, at) => {
    const beside = row[at + toEye], W = k.x1 - k.x0;
    k.steps.forEach((q, i) => {
      s.box([k.x0, q.y0, -2.5], [k.x1, q.y1, q.out], k.paint, { skip: 'z' });
      const over = k.steps[i + 1]?.out ?? -1, under = i ? k.steps[i - 1].out : 0;
      if (q.out - over > .3) s.box([k.x0 - .12, q.y1, Math.max(-1, over)], [k.x1 + .12, q.y1 + .07, q.out + .32], TIN, { skip: 'z' });
      if (near && q.out - under > .3) for (const x of [k.x0 + .15, k.x1 - .15]) s.tube([[x, q.y0 - 1, under + .03], [x, q.y0, q.out - .08]], .045, { scan: 'metal-flaking', tint: [.5, .5, .52], wet: .8, grime: .8 }, 4);
      for (let y = q.y0, f = 0; y < q.y1 - 1; y += k.floor, f++) {
        const z = q.out, tall = k.floor, way = r(), sill = y + .5 + r() * .35;
        const what = r(), mid = (k.x0 + k.x1) / 2;
        if (o.dots) leafy(k, z, y, i * 9 + f, at);
        if (calm.has(k)) { // rows of windows, floor over floor, with a ledge under each; every other floor somebody has built something on
          if (r() < .5) { dots(k, z, y, i * 9 + f, at); continue; }
          for (let q = 0; q < 2; q++) { const x = k.x0 + W * r() * .8, w = W * (.05 + r() * .16), c = .4 + r() * .35; s.quad([x, y + r(), z + .006], [x + w * .6, y + r(), z + .006], [x + w, y + tall, z + .006], [x, y + tall, z + .006], { ...k.paint, tint: k.paint.tint!.map((v) => v * c) as unknown as RGB, grime: 1 }); }
          const n = Math.max(2, Math.round(W / 1.15)), trim: Paint = { ...k.paint, tint: k.paint.tint!.map((c) => Math.min(2, c * 1.25)) as unknown as RGB }; for (let c = 0; c < n; c++) { const x = k.x0 + W * (c + .24) / n, w = W / n * .52; s.pane({ at: [x, y + .85, z + .012], wide: w, tall: 1.2, room: Math.floor(r() * 8), lit: 0 }); s.box([x - .1, y + .72, z], [x + w + .1, y + .83, z + .16], trim, { skip: 'z' }); if (r() < .2) s.box([x, y + .1, z], [x + .7, y + .62, z + .42], { scan: 'concrete-stained', tint: [1.4, 1.38, 1.3], grime: 1 }, { skip: 'z' }); if (r() < .16) s.box([x - .15, y + 2.12, z], [x + w + .15, y + 2.18, z + .7], TIN, { skip: 'z' }); }
          continue;
        }
        if (way < .26) { const wd = W * (.55 + r() * .25), tl = 1.15 + r() * .4; windowAt(k.x0 + W * .1, sill, z + .012, wd, tl); s.at([k.x0 + W * .1 + wd / 2, what < .55 ? sill : sill + tl + .22, z], 0, () => { if (what < .55) cage(s, { wide: wd, tall: tl, seed: ++one, far }); else leanTo(s, { wide: wd + .4, seed: ++one, far }); }); }
        else if (way < .5) { const a = W * (.2 + r() * .16), b = W * (.16 + r() * .2); windowAt(k.x0 + W * .1, sill, z + .012, a, .8 + r() * .7); windowAt(k.x1 - W * .1 - b, sill + r() * .35, z + .012, b, .6 + r() * .8); }
        else if (way < .72) {
          // a room hung on the front, with a tin roof of its own
          const x0 = k.x0 + W * r() * .3, x1 = x0 + W * (.5 + r() * .2), o = z + .5 + r() * .65, y0 = y + .12, y1 = y + tall - .35 - r() * .3, coat: Paint = { scan: ['metal-sheet', 'plaster-mossy', 'roof-tin', 'wood-planks', 'concrete-dark', 'metal-green'][Math.floor(r() * 6)], tint: [1.15, 1.22, 1.3], wet: .9, grime: .7 };
          s.box([x0, y0, z], [x1, y1, o], coat, { skip: 'z' }); s.box([x0 - .14, y1, z], [x1 + .14, y1 + .06, o + .28], TIN, { skip: 'z' });
          const n = x1 - x0 > 1.7 ? 2 : 1, step = (x1 - x0) / n; for (let c = 0; c < n; c++) windowAt(x0 + step * (c + .12), y0 + .5, o + .012, step * (.5 + r() * .26), Math.min(y1 - y0 - .65, .8 + r() * .6));
          if (toEye) windowAt(toEye < 0 ? x0 - .012 : x1 + .012, y0 + .55, toEye < 0 ? z + .1 : o - .1, o - z - .2, .8, toEye < 0 ? [0, 0, 1] : [0, 0, -1]);
        } else if (way < .88) {
          windowAt(k.x0 + W * .16, y + .12, z + .012, W * .34, 1.9); if (r() < .6) windowAt(k.x0 + W * .6, sill, z + .012, W * .26, 1);
          s.at([mid, y + .1, z], 0, () => homeBalcony(s, { wide: W * .86, seed: ++one, far }));
        } else { windowAt(k.x0 + W * (.15 + r() * .3), sill + .2, z + .012, .6 + r() * .3, .6 + r() * .4); s.at([k.x1 - .7, y + .4, z], 0, () => airBox(s, { seed: ++one, far })); }
        if (way > .26 && way < .5) { if (what < .4) s.at([mid, y + tall - .2, z], 0, () => washing(s, { wide: W * .8, seed: ++one, far })); else if (what < .65) s.at([mid, y + .35, z], 0, () => greens(s, { wide: W * .7, seed: ++one, far })); }
        if (near && (o.day || (y < 26 && (seed > 300 || seed % 50 < 4) && (at + i + f) % 3))) clutter(k, z, y, i * 9 + f, at); else if (o.dots) dots(k, z, y, i * 9 + f, at);
        // where a house stands out from its neighbour, its side has a window too: seen along a wall, those are the ones that show
const past = toEye ? outAt(beside, y + tall / 2) : 9, free = z - past; if (free > .6) {
          const n = free > 1.7 ? 2 : 1, one = free / n, X = toEye < 0 ? k.x0 : k.x1, way2: V3 = toEye < 0 ? [0, 0, 1] : [0, 0, -1];
          for (let c = 0; c < n; c++) { const wd = one * (.5 + r() * .25), low = y + .55 + r() * .3, from = past + one * c + (one - wd) / 2; windowAt(X + toEye * .012, low, toEye < 0 ? from : from + wd, wd, .8 + r() * .7, way2); }
          if (near && r() < .4) s.at([X, y + .1, past + free / 2], toEye * 90, () => balcony(s, { wide: free * .9, out: .55, kind: r() < .6 ? 'cage' : 'wall', plants: 1, seed: seed * 13 + at * 5 + f }));
        }
      }
    });
    // a hut, a tank or nothing on each roof, and a mast here and there
    const last = k.steps[k.steps.length - 1].out, a = k.x0 + W * r() * .3, t = 1.4 + r() * 2.2;
    if (r() < .75) s.box([a, k.high, -2.4], [a + W * (.4 + r() * .3), k.high + t, last - .3], { scan: ['metal-sheet', 'concrete-dark', 'roof-tin'][Math.floor(r() * 3)], tint: [.8, .8, .82], wet: .8, grime: .8 }, { skip: 'y' });
    const top = r(); if (top < .5) s.at([k.x1 - .6, k.high, last - .7], r() * 360, () => { if (top < .28) aerial(s, { seed: ++one, far }); else tank(s, { seed: ++one, far }); });
  });
  if (!shops) return;
  // the street floor is shops, side by side, open to the street: one band of warm light to the very back
  for (let b = 0; b < Math.round(wide / 3.6); b++) {
    const w3 = wide / Math.round(wide / 3.6), x = -h + b * w3; if (r() < .16) continue;
    const room = [ROOMS.roast, ROOMS.goods, ROOMS.tea, ROOMS.tailor, ROOMS.noodleShop][Math.floor(r() * 5)], cloth = ([[.8, .22, .18], [.5, .5, .46], [.35, .45, .4], [.85, .5, .3]] as RGB[])[Math.floor(r() * 4)];
    if (near) s.at([x + w3 / 2, 0, .8], 0, () => { shop(s, { wide: w3 - .3, high: 2.7, room, lit: 1, front: ['tile-brown', 'wood-dark', 'tile-white'][Math.floor(r() * 3)] }); if (!o.day) s.at([0, 3.05, 0], 0, () => awning(s, { wide: w3 - .1, out: 1.2, drop: .4, tint: cloth })); });
    else { s.pane({ at: [x + .15, .1, .06], wide: w3 - .3, tall: 2.6, room, lit: .8 + r() * .5 }); s.box([x + .15, 0, .06], [x + w3 - .9, .95, .6], { scan: 'wood-dark', tint: [.8, .7, .6], wet: .4 }, { skip: 'yz' }); const c: Paint = { scan: 'plaster-pink', tint: cloth, wet: 1 }; s.quad([x, 2.7, 1.2], [x + w3, 2.7, 1.2], [x + w3, 3.1, 0], [x, 3.1, 0], c); if (b % 2 === 0) s.lamp({ at: [x + w3 / 2, 2.1, 1.1], colour: WARM, power: 26, reach: 8, kind: 'room' }); }
    if (near) for (const q of [x, x + w3 - .15]) s.box([q, 0, 0], [q + .15, 3.1, .86], paint, { skip: 'yz' });
  }
  // pipes down the whole wall
  for (let i = 0; i < 2; i++) { const x = -h + wide * (.15 + r() * .7); s.tube([[x, 0, 2.2], [x, high * .7, 2.2]], .08 + r() * .07, { scan: 'metal-flaking', tint: [.7, .7, .72], wet: .9, grime: .8 }, 6); }
}

/** What the near walls push out over the street, as boxes of the world. */
const JUTS: Box[] = BLOCKS.filter((b) => b.seed < 8).flatMap((b) => stacks(b.z0 - b.z1, b.high, dice(b.seed + 400)).flatMap((k) => k.steps.filter((q) => q.out > .5).map((q): Box => {
  const mid = (b.z0 + b.z1) / 2; return b.side < 0 ? [[-b.x, q.y0, mid - k.x1], [-b.x + q.out, q.y1, mid - k.x0]] : [[b.x - q.out, q.y0, mid + k.x0], [b.x, q.y1, mid + k.x1]]; })));
/** the shops stand back below the first floor, so that their light gets out */
const DEEP = 2.4, OVER = 3.3;
/** What stands in the way of light: walls, bridges and the ground. Low corner and high corner, metres. */
export const GORGE_BOXES: Box[] = [
  [[-HALF - 14, 0, BACK], [-HALF - DEEP, OVER, NEAR]], [[-HALF - 14, OVER, BACK], [-HALF, TALL, NEAR]], [[HALF + DEEP, 0, BACK], [HALF + 14, OVER, NEAR]], [[HALF, OVER, BACK], [HALF + 14, TALL, NEAR]],
  ...BLOCKS.map((b): Box => b.side < 0 ? [[-b.x - 22, 0, b.z1], [-b.x, b.high * .9, b.z0]] : [[b.x, 0, b.z1], [b.x + 22, b.high * .9, b.z0]]),
  ...JUTS, [[-HALF - 14, TALL, BACK], [-HALF - .9, TALL + 22, 0]], [[HALF + .9, TALL, BACK], [HALF + 14, TALL + 18, 0]],
  ...ENDS.map((e): Box => [[e.x - e.wide / 2, 0, e.z - 12], [e.x + e.wide / 2, e.high, e.z]]),
  // the awnings, all in one: without them the sky lights the pavement and the counters right through the cloth
  [[-HALF, 2.7, BACK], [-HALF + 1.3, 3, NEAR]], [[HALF - 1.3, 2.7, BACK], [HALF, 3, NEAR]],
  ...WAYS.map((w): Box => [[-16, w.y - .7, w.z - 1.4], [16, w.y + .4, w.z + 1.4]]),
  [[-40, -1, BACK - LAYERS * STEP], [40, 0, 12]],
];

/** An arched bridge from wall to wall, its deck at y = 0: rails, and a warm edge of light under the deck. The arch is tall and
 *  nearly round, as in 02b, and only the deck over it is thin: flat ones were what four judges of five named first. */
function crossing(s: Shape, span: number, seed: number, near: boolean): void {
  const r = dice(seed + 60), rise = Math.min(8.5, span * .43), top = rise + .34, half = span / 2;
  s.at([0, -top, 0], 0, () => arch(s, { span: span - .8, rise, deep: 2, over: .34, foot: .6, steps: near ? 26 : 18, paint: { scan: 'concrete-stained', tint: [.86, .88, .94], wet: 1, grime: .8 } }));
  for (const z of [-1.05, 1.05]) rail(s, [[-half, .22, z], [half, .22, z]], { every: near ? 1.5 : 2.4, paint: { scan: 'metal-flaking', tint: [.6, .62, .66], wet: 1, grime: .5 } });
  s.box([-half, .02, 1.25], [half, .055, 1.29], { scan: 'plain', tint: [1, .66, .34], glow: .1 });
  // two pipes along the side that is seen from the street, held by straps, and one that comes down where the bridge meets the wall
  const pipe: Paint = { scan: 'metal-flaking', tint: [.5, .48, .5], wet: 1, grime: .9 }, sides = near ? 8 : 5;
  for (const [y, q] of [[-.22, .13], [-.52, .08]] as const) s.tube([[-half, y, 1.2], [half, y, 1.2]], q, pipe, sides);
  for (let x = -half + 1; x < half; x += near ? 2.2 : 4) s.box([x - .05, -.64, 1], [x + .05, -.04, 1.36], pipe, { skip: 'z' });
  const down = r() < .5 ? -half + .9 : half - .9; s.tube([[down, -.3, 1.3], [down, -rise * .8, 1.3]], .1, pipe, sides);
}

export function gorge(s: Shape, wet: Shape = s): void {
  const left: Kind[] = ['shop', 'shop', 'shop', 'open', 'shop'], right: Kind[] = ['shop', 'shop', 'shop', 'shop', 'closed'], full = { rich: true };
  s.at([-HALF, 0, NEAR], 90, () => house(s, SHOPS, FLOORS, 21, left, { ...full, kitchen: 2 }));
  s.at([HALF, 0, BACK], -90, () => house(s, SHOPS, FLOORS, 34, Array.from({ length: SHOPS }, (_, i) => right[(SHOPS - 1 - i) % right.length]), full));
  // homes on top of the near houses
  for (const side of [-1, 1] as const) s.at([side * (HALF + .5), TALL, (NEAR + BACK) / 2 - 3], side < 0 ? 90 : -90, () => farWall(s, NEAR - BACK - 6, side < 0 ? 26 : 21, side < 0 ? 301 : 303, true, side, false));
  wet.quad([-HALF, 0, 12], [HALF, 0, 12], [HALF, 0, BACK], [-HALF, 0, BACK], { scan: 'paving-slabs', tint: [.4, .39, .42], wet: .74, grime: .7 });
  wet.quad([-24, 0, BACK], [24, 0, BACK], [24, 0, BACK - LAYERS * STEP], [-24, 0, BACK - LAYERS * STEP], { scan: 'paving-slabs', tint: [.4, .39, .42], wet: .74, grime: .7 });
  for (const x of [-HALF, HALF - .5]) s.box([x, 0, BACK], [x + .5, .12, 12], { scan: 'concrete-plain', tint: [.7, .7, .74], wet: 1, grime: .8 }, { bevel: .02, skip: 'yzZ' });

  // what people have hung on the near houses: between the shops and the third floor hardly a metre of wall is left bare
  const h = dice(902); let hung = 9000;
  for (const side of [-1, 1] as const) for (const y of [4.1, 7.05]) for (let z = NEAR - 1.4; z > BACK + 1; z -= 1.5 + h() * .9) {
    const k = h(), far = z < -9; s.at([side * HALF, y, z], side < 0 ? 90 : -90, () => {
      if (k < .36) airBox(s, { seed: ++hung, far }); else if (k < .58) s.at([0, 2.3, 0], 0, () => washing(s, { wide: 1.5 + h() * .7, seed: ++hung, far })); else if (k < .76) greens(s, { wide: 1.2 + h() * .6, seed: ++hung, far }); else if (k < .92) s.at([0, 2.1, 0], 0, () => leanTo(s, { wide: 1.4 + h() * .6, seed: ++hung, far }));
      s.tube([[-.8, -.1, .1], [-.8, 2.7, .1]], .035 + h() * .04, { scan: 'metal-flaking', tint: [.75, .66, .6], wet: .9, grime: .9 }, 6);
    });
  }
  for (const side of [-1, 1] as const) for (let i = 0; i < 5; i++) { const y = 6.6 + (i % 3) * .1 + (i > 2 ? 2.8 : 0), sag = .12 + h() * .3; s.tube(Array.from({ length: 13 }, (_, j): V3 => [side * (HALF - .1 - i * .02), y - Math.abs(Math.sin(j / 12 * Math.PI * 4)) * sag, NEAR - (NEAR - BACK) * j / 12]), .013, { scan: 'plain', tint: [.02, .02, .024] }, 4); }

  // big single characters on brackets over the street
  const signs: [string, RGB, RGB, number, number, number, number][] = [['麵', RED, RED, -1, -5.6, 4.5, 2.1], ['茶', PINK, PINK, -1, -12.5, 4.3, 1.5], ['藥', PINK, VIOLET, 1, -14.2, 4.3, 1.75], ['酒', GREEN, GREEN, 1, -11.4, 6, 1.7], ['押', GOLD, RED, 1, -3.2, 4.5, 1.9], ['冰', TEAL, TEAL, -1, -16.4, 6.4, 1.4]];
  for (const [text, colour, edge, side, z, y, size] of signs) s.at([side * HALF, y, z], side < 0 ? 90 : -90, () => hangSign(s, text, { size, colour, edge, power: colour === GOLD ? 11 : 26, off: 1.3, turn: side < 0 ? 52 : -52, board: { scan: 'wood-planks', tint: colour === GREEN || colour === TEAL ? [.4, .62, .54] : colour === GOLD ? [.95, .66, .36] : [.9, .4, .34], wet: .9, grime: 1 } }));

  for (const b of BLOCKS) {
    const long = b.z0 - b.z1, mid = (b.z0 + b.z1) / 2, near = b.seed < 8;
    s.at([b.side * b.x, 0, mid], b.side < 0 ? 90 : -90, () => farWall(s, long, b.high, b.seed, near, b.side < 0 ? -1 : 1));
    s.at([b.side * (b.x + 11), 0, b.z0], 0, () => farWall(s, 22, b.high, b.seed + 50, near, 0));
    const r = dice(b.seed + 900);
    // signs of the far shops: bent tubes as long as one can read them, then small upright boards, dimmer with the distance
    for (let i = 0; i < 3; i++) {
      const c = [PINK, RED, TEAL, GOLD, VIOLET][Math.floor(r() * 5)], word = ['茶', '麵', '藥房', '旅館', '酒家', '冰室'][Math.floor(r() * 6)], y = 4 + r() * 8, z = b.z0 - 2 - r() * (long - 4), x = b.side * (b.x - 2.9);
      if (near) s.at([x, y, z], 0, () => { neonSign(s, word, { size: .8 + r() * .5, colour: c, upright: true, power: 9, glow: .4 }); });
      else { s.box([x - .32, y, z - .08], [x + .32, y + 1.5 + r(), z], { scan: 'metal-flaking', tint: [.3, .3, .32], wet: .8, grime: 1 }); s.box([x - .2, y + .15, z], [x + .2, y + 1.3, z + .02], { scan: 'plain', tint: c, glow: .09 }); s.lamp({ at: [x, y + 1, z + .8], colour: c, power: 14, reach: 9, kind: 'sign' }); }
    }
  }
  farCity(s, ENDS, 3.2);
  for (const [i, w] of WAYS.entries()) {
    const at = BLOCKS.filter((b) => w.z <= b.z0 && w.z > b.z1), span = at.length ? at[0].x + at[1].x : HALF * 2, mid = at.length ? (at[1].x - at[0].x) / 2 : 0;
    if (w.kind === 'covered') s.at([mid, w.y, w.z], 0, () => coveredBridge(s, { long: span + .8, wide: 2.8, seed: i, roof: i % 2 ? 'tin' : 'tiles' }));
    else s.at([mid, w.y, w.z], 0, () => crossing(s, span + 1.2, i, w.z > -90));
    if (i) s.lamp({ at: [mid, w.y - 1.2, w.z + 1.6], colour: WARM, power: 24, reach: 10, kind: 'lamp' });
  }

  // every open shop throws its light out over the kerb: whoever stands near one has a warm side, and the wet stone before it a warm path
  const thrown: RGB[] = [WARM, PINK, WARM, WARM, RED];
  for (const side of [-1, 1] as const) for (let i = 0; i < SHOPS; i++) s.lamp({ at: [side * (HALF - 1.1), 2.25, NEAR - BAY * (i + .5)], colour: thrown[(i + (side > 0 ? 2 : 0)) % 5]!, power: thrown[(i + (side > 0 ? 2 : 0)) % 5] === WARM ? 26 : 16, reach: 6.5, kind: 'room' });

  // tables in front of the noodle shop, lanterns on wires, a kerb of stools
  for (const [x, z] of [[-HALF + 2, -1.2], [-HALF + 2.2, -4.4]] as const) { s.box([x - .45, .7, z - .7], [x + .45, .76, z + .7], { scan: 'wood-planks', tint: [.8, .6, .5], wet: .7 }, { bevel: .012 }); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box([x + a * .38 - .03, 0, z + b * .6 - .03], [x + a * .38 + .03, .7, z + b * .6 + .03], { scan: 'wood-dark', tint: [1.2, .7, .5], wet: .5 }, { skip: 'yY' }); for (const b of [-.35, .4]) s.at([x + .85, 0, z + b], 0, () => stool(s)); }
  // washing lines from house to house, over everybody's head
  for (const [z, y] of [[-9, 11.5], [-19, 13], [-27, 17], [-38, 15]] as const) line(s, [-HALF - 1, y, z], [HALF + 1, y + .8, z - 1.2], { seed: 5000 - z, far: z < -30 });
  const r = dice(12);
  for (let i = 0; i < 4; i++) { const z = -7 - i * 4, y = 6.2 + r() * 4, n = 14, p = (k: number): V3 => [-HALF + HALF * 2 * k / n, y - Math.sin(k / n * Math.PI) * .7, z + k * .05]; s.tube(Array.from({ length: n + 1 }, (_, k) => p(k)), .012, { scan: 'plain', tint: [.02, .02, .02] }, 4); if (i % 2 === 0) for (const k of [2, 5, 9, 12]) { const q = p(k); s.at([q[0], q[1] - .62, q[2]], 0, () => lantern(s, { size: .26 })); } }
}

/** Pots that boil in the open fronts, and drains that breathe. */
export const GORGE_STEAM: Steam[] = [
  { at: [-HALF + .35, 1.2, -4.1], high: 2.4, wide: .8, thick: 1 }, { at: [-HALF + .05, 1.15, -5.7], high: 2.2, wide: .5, thick: .7 }, { at: [HALF - .1, 1.15, -4.6], high: 2.3, wide: .5, thick: .6 }, { at: [HALF - .1, 1.15, -9.6], high: 2.4, wide: .55, thick: .7 },
  { at: [-HALF + .1, 1.15, -14.6], high: 2.6, wide: .6, thick: .7 }, { at: [HALF - 2.4, .05, -12], high: 3, wide: .7, thick: .45 }, { at: [-3.4, .05, -20], high: 3.6, wide: .9, thick: .5 }, { at: [5.4, .05, -30], high: 5, wide: 1.5, thick: .55 }, { at: [-5.5, .05, -44], high: 6, wide: 1.9, thick: .5 },
];
