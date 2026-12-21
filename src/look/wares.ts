// Wares: what the hand is near. A Build draws a counter, a crate, a bench and the goods on them as plain boxes;
// these are the things themselves, built into the box each one was given, so that what one walks into is what
// one sees. All of it goes into a place's fixed mesh: no draw of its own, and few triangles a thing (a street has
// hundreds of them).
import * as THREE from 'three/webgpu';
import { Geo, NY, PX, NX, PY, PZ, NZ, S } from './geo';
import { rng } from './rng';

type RGB = readonly [number, number, number];
const PINE: RGB = [0.44, 0.32, 0.18], OLD: RGB = [0.31, 0.23, 0.15], DARK: RGB = [0.17, 0.1, 0.055], TEA: RGB = [0.36, 0.27, 0.17];
const BAMBOO: RGB = [0.52, 0.4, 0.19], HESSIAN: RGB = [0.44, 0.35, 0.21], ZINC: RGB = [0.5, 0.52, 0.53], TOP: RGB = [0.43, 0.3, 0.17];
const TINS: readonly RGB[] = [[0.13, 0.27, 0.19], [0.55, 0.5, 0.36], [0.13, 0.22, 0.38], [0.4, 0.11, 0.07], [0.5, 0.36, 0.1]];
const FRUIT: readonly RGB[] = [[0.56, 0.07, 0.04], [0.74, 0.3, 0.04], [0.7, 0.2, 0.05], [0.62, 0.55, 0.14], [0.4, 0.5, 0.14]];
const BOLTS: readonly RGB[] = [[0.12, 0.32, 0.6], [0.72, 0.5, 0.1], [0.7, 0.2, 0.32], [0.12, 0.45, 0.38], [0.62, 0.1, 0.06], [0.6, 0.58, 0.5], [0.32, 0.26, 0.56]];
const PAINTS: readonly RGB[] = [[0.11, 0.24, 0.17], [0.36, 0.1, 0.065], [0.12, 0.2, 0.34], [0.42, 0.36, 0.24], [0.1, 0.26, 0.27], [0.3, 0.2, 0.11]];
const col = (g: Geo, c: RGB, k = 1): Geo => g.color(c[0] * k, c[1] * k, c[2] * k);
const QUARTER = new THREE.Matrix4().makeRotationY(Math.PI / 2);

/** which of these a wooden box is, by its size (metres: long, high, deep). Null: leave it the block it is. */
export function woodKind(long: number, high: number, deep: number): 'counter' | 'crate' | 'bench' | null {
  if (high < 0.24) return null;
  if (high >= 0.33 && high <= 0.6 && deep <= 0.8 && long >= 1.2) return 'bench';
  if (long >= deep * 2 && high >= 0.6 && high <= 1.45 && deep <= 1.6) return 'counter';
  if (long <= 3 && high <= 2 && deep >= 0.3 && long / deep <= 2.6) return 'crate';
  return null;
}

/** Runs `fn` with x along the box's long side: (half long, half high, half deep). */
function along(g: Geo, hx: number, hy: number, hz: number, fn: (L: number, H: number, D: number) => void): void {
  if (hx >= hz) { fn(hx, hy, hz); return; }
  g.push(QUARTER); fn(hz, hy, hx); g.pop();
}

/**
 * A shop's counter in its box: a dark plinth, a panelled front and back between stiles, a worktop that stands
 * proud of it, of worn wood or of zinc.
 */
export function counter(g: Geo, hx: number, hy: number, hz: number, seed: number): void {
  const r = rng(Math.floor(seed * 9973) + 11);
  along(g, hx, hy, hz, (L, H, D) => {
    const top = 0.06, foot = 0.1, paint = r.pick(PAINTS);
    col(g, DARK, 0.6).surf(S.timber).box(L * 2 - 0.08, foot, D * 2 - 0.1, 0, -H + foot / 2, 0, PY | NY);
    // (its panels are painted, as a shop's are, and the paint is worn: bare boards are for crates)
    col(g, paint).surf(S.paintedMetal).box(L * 2 - 0.05, H * 2 - foot - top, D * 2 - 0.07, 0, (foot - top) / 2, 0, PY | NY);
    // (a stile is one board through the counter: it shows on both of its long sides)
    col(g, paint, 0.55).surf(S.lacquer);
    const n = Math.max(2, Math.round((L * 2) / 0.95) + 1);
    for (let i = 0; i < n; i++) g.box(0.09, H * 2 - foot - top, D * 2 - 0.02, -L + 0.045 + (i / (n - 1)) * (L * 2 - 0.09), (foot - top) / 2, 0, PY | NY | (i > 0 && i < n - 1 ? PX | NX : 0));
    g.box(L * 2, 0.08, D * 2 - 0.02, 0, H - top - 0.04, 0, PY | NY | PX | NX);
    if (r.chance(0.35)) col(g, ZINC).surf(S.bareMetal); else col(g, TOP).surf(S.timber);
    g.box(L * 2 + 0.07, top, D * 2 + 0.07, 0, H - top / 2, 0);
  });
}

/** A packing crate in its box: boards between a post at each corner, rails round its head and foot, a brace across. */
export function crate(g: Geo, hx: number, hy: number, hz: number, seed: number, light: boolean): void {
  const r = rng(Math.floor(seed * 9973) + 23), wood = r.pick([PINE, PINE, OLD, TEA]), t = Math.min(0.08, Math.max(0.035, Math.min(hx, hy, hz) * 0.22));
  col(g, wood).surf(S.timber).box(hx * 2 - t * 0.6, hy * 2 - 0.01, hz * 2 - t * 0.6);
  col(g, wood, 0.62);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(t, hy * 2, t, sx * (hx - t / 2), 0, sz * (hz - t / 2), NY | (sx > 0 ? NX : PX) | (sz > 0 ? NZ : PZ));
  if (light) return;
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) g.box(hx * 2 - t * 2, t, t * 0.5, 0, sy * (hy - t / 2), sz * (hz - t * 0.25), PX | NX | (sz > 0 ? NZ : PZ));
    for (const sx of [-1, 1]) g.box(t * 0.5, t, hz * 2 - t * 2, sx * (hx - t * 0.25), sy * (hy - t / 2), 0, PZ | NZ | (sx > 0 ? NX : PX));
  }
  // (a brace from corner to corner on its two long sides, where there is room for one)
  if (Math.max(hx, hz) > 0.45 && hy > 0.3) along(g, hx, hy, hz, (L, H, D) => {
    const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z), a = L - t, b = H - t, w = t * 0.6;
    g.quad(V(-a, -b, D + 0.002), V(-a + w * 2, -b, D + 0.002), V(a, b, D + 0.002), V(a - w * 2, b, D + 0.002));
    g.quad(V(a, -b, -D - 0.002), V(a - w * 2, -b, -D - 0.002), V(-a, b, -D - 0.002), V(-a + w * 2, b, -D - 0.002));
  });
}

/** A long bench in its box: a plank on two board legs set in from its ends, a stretcher between them. */
export function longBench(g: Geo, hx: number, hy: number, hz: number): void {
  along(g, hx, hy, hz, (L, H, D) => {
    col(g, OLD).surf(S.timber).box(L * 2, 0.07, D * 2, 0, H - 0.035, 0);
    col(g, DARK, 1.3);
    for (const s of [-1, 1]) g.box(0.07, H * 2 - 0.07, D * 2 - 0.1, s * (L - Math.min(0.32, L * 0.3)), -0.035, 0, PY | NY);
    g.box(L * 2 - Math.min(0.64, L * 0.6), 0.08, 0.05, 0, -H * 0.3, 0, PX | NX);
  });
}

/**
 * One thing in a heap of things left by a wall (a Build's clutter), in its box, by the shade the Build gave it:
 * a lacquered chest with a gilt band, a sack, a tin trunk with its lid and label.
 */
export function packed(g: Geo, shade: string, hx: number, hy: number, hz: number, seed: number, light: boolean): boolean {
  const r = rng(Math.floor(seed * 9973) + 37);
  if (shade === 'red') {
    g.color(0.36, 0.045, 0.03).surf(S.lacquer).box(hx * 2 - 0.02, hy * 2 - 0.01, hz * 2 - 0.02);
    g.color(0.55, 0.4, 0.12).surf(S.gold).box(hx * 2, 0.045, hz * 2, 0, hy * 0.42, 0, PY | NY);
    if (!light) g.color(0.1, 0.03, 0.02).surf(S.lacquer).box(hx * 2 + 0.01, 0.02, hz * 2 + 0.01, 0, hy * 0.62, 0, PY | NY);
    return true;
  }
  if (shade === 'cloth') {
    // a sack, full and tied: its belly sags over what it lies on
    // (of hemp, or of flour-sack cotton, or old and grey: never a colour, which at this size would be a jewel)
    const c = r.pick([HESSIAN, HESSIAN, [0.5, 0.47, 0.4], [0.34, 0.33, 0.31]] as RGB[]);
    col(g, c, r.range(0.85, 1.1)).surf(S.cloth).sphere(1, 0, -hy * 0.06, 0, 8, 5, hy * 1.06, hx * 1.04, hz * 1.04);
    if (!light) g.color(0.2, 0.15, 0.09).box(0.03, hy * 2.1, hz * 2.1, hx * 0.55, -hy * 0.06, 0);
    return true;
  }
  if (shade === 'metal') {
    const c = r.pick(TINS);
    col(g, c).surf(S.paintedMetal).box(hx * 2 - 0.02, hy * 2 - 0.04, hz * 2 - 0.02, 0, -0.02, 0, PY);
    col(g, c, 0.6).box(hx * 2, 0.045, hz * 2, 0, hy - 0.0225, 0);
    // (its label, on both long sides: nobody knows which way a heap is looked at)
    along(g, hx, hy, hz, (L, H, D) => { g.color(0.6, 0.55, 0.42).surf(S.paper).box(L * 1.0, H * 0.9, D * 2 - 0.012, 0, -H * 0.12, 0, PX | NX | PY | NY); });
    return true;
  }
  return false;
}

/**
 * Goods set out on a counter, in the box the Build gave them, by its shade: fruit heaped on a bamboo tray, bolts
 * of cloth, pots with their lids, steamers of buns.
 */
export function goods(g: Geo, shade: string, hx: number, hy: number, hz: number, seed: number, light: boolean): boolean {
  const r = rng(Math.floor(seed * 9973) + 41);
  if (shade === 'red' || shade === 'gold' || shade === 'rose' || shade === 'ochre') {
    let done = false;
    along(g, hx, hy, hz, (L, H, D) => {
      col(g, BAMBOO).surf(S.timber).box(L * 2, 0.06, D * 2, 0, -H + 0.03, 0, NY);
      const c = shade === 'gold' ? FRUIT[1] : shade === 'rose' ? ([0.72, 0.36, 0.3] as RGB) : r.pick(FRUIT), rad = Math.min(light ? 0.14 : 0.1, D * 0.42, H * 0.8);
      const nx = Math.max(1, Math.floor((L * 2 - 0.04) / (rad * 2))), nz = Math.max(1, Math.floor((D * 2 - 0.04) / (rad * 2)));
      col(g, c).surf(S.paintedMetal);
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.sphere(rad, (i - (nx - 1) / 2) * rad * 2 + r.range(-0.01, 0.01), -H + 0.06 + rad * 0.9, (j - (nz - 1) / 2) * rad * 2, light ? 5 : 6, light ? 3 : 4, 0.92);
      // (and a second layer in the hollows of the first, where there is height for it)
      if (H * 2 > rad * 3.2) for (let i = 0; i < nx - 1; i++) for (let j = 0; j < Math.max(1, nz - 1); j++) if (!light || (i + j) % 2 === 0) g.sphere(rad, (i - (nx - 2) / 2) * rad * 2, -H + 0.06 + rad * 2.3, (j - (Math.max(1, nz - 1) - 1) / 2) * rad * 2, light ? 5 : 6, light ? 3 : 4, 0.92);
      done = true;
    });
    return done;
  }
  if (shade === 'cloth') {
    along(g, hx, hy, hz, (L, H, D) => {
      // bolts of cloth lying side by side, their ends to the street
      const rad = Math.min(0.12, H * 0.9), n = Math.max(1, Math.floor((L * 2) / (rad * 2.05)));
      for (let i = 0; i < n; i++) { col(g, r.pick(BOLTS)).surf(S.cloth).cyl(rad, rad, D * 2 * r.range(0.86, 1), light ? 6 : 8, (i - (n - 1) / 2) * rad * 2.05, -H + rad, -D, 'z', true); }
      if (H * 2 > rad * 3.4) for (let i = 0; i < n - 1; i += light ? 2 : 1) { col(g, r.pick(BOLTS)).cyl(rad, rad, D * 2 * r.range(0.8, 0.95), light ? 6 : 8, (i - (n - 2) / 2) * rad * 2.05, -H + rad * 2.75, -D, 'z', true); }
    });
    return true;
  }
  if (shade === 'metal') {
    along(g, hx, hy, hz, (L, H, D) => {
      // pots of beaten tin with their lids, biggest in the middle
      const n = Math.max(1, Math.min(3, Math.floor((L * 2) / 0.32))), seg = light ? 7 : 10;
      for (let i = 0; i < n; i++) {
        const rad = Math.min(D * 0.8, L / n - 0.02, 0.2) * (n === 3 && i !== 1 ? 0.8 : 1), h = Math.min(H * 2 - 0.05, rad * 1.5), x = (i - (n - 1) / 2) * (L * 2 / n);
        col(g, ZINC, r.range(0.8, 1.1)).surf(S.bareMetal).lathe([[rad * 0.82, 0], [rad, h * 0.12], [rad, h * 0.9], [rad * 1.06, h * 0.9], [rad * 1.06, h * 0.95], [rad * 0.5, h * 1.02], [0, h * 1.05]], seg, x, -H, 0);
        g.color(0.08, 0.07, 0.07).box(0.05, 0.045, 0.05, x, -H + h * 1.07, 0, NY);
      }
    });
    return true;
  }
  if (shade === 'pale') {
    along(g, hx, hy, hz, (L, H, D) => {
      // bamboo steamers in stacks, the top one open on its buns
      const rad = Math.min(D * 0.85, 0.24), n = Math.max(1, Math.floor((L * 2) / (rad * 2.1))), seg = light ? 8 : 12, tier = 0.095;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * rad * 2.1, k = Math.max(1, Math.min(3, Math.floor((H * 2) / tier) - (i % 2)));
        col(g, BAMBOO).surf(S.timber);
        for (let j = 0; j < k; j++) g.cyl(rad, rad, tier - 0.012, seg, x, -H + j * tier, 0, 'y', j === k - 1);
        g.color(0.72, 0.68, 0.58).surf(S.paper);
        for (let a = 0; a < (light ? 3 : 5); a++) g.sphere(rad * 0.3, x + Math.cos(a * 2.1) * rad * 0.48, -H + k * tier, Math.sin(a * 2.1) * rad * 0.48, 5, 3, 0.75);
      }
    });
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------------------------- a shop's inside
/** what a shop sells, which is what its board says */
export type Trade = 'jars' | 'cloth' | 'wash' | 'food' | 'iron' | 'incense' | 'clocks' | 'drawers' | 'rice' | 'barber';
/** a board's words (signs.ts ids) to the trade behind them */
export const TRADES: Record<string, Trade> = {
  store: 'jars', wanhinglung: 'jars', herbal: 'drawers', clinic: 'drawers', herbalist: 'drawers', pharmacy: 'drawers', tailor: 'cloth', laundry: 'wash',
  congee: 'food', cakes: 'food', roast: 'food', wonton: 'food', hardware: 'iron', incense: 'incense', goldsmith: 'incense', watch: 'clocks', rice: 'rice', barber: 'barber',
};
const WALLS: readonly RGB[] = [[0.5, 0.46, 0.34], [0.3, 0.42, 0.36], [0.5, 0.36, 0.26], [0.34, 0.4, 0.46]];
const GLAZE: readonly RGB[] = [[0.3, 0.17, 0.08], [0.1, 0.2, 0.3], [0.5, 0.46, 0.38], [0.36, 0.1, 0.06], [0.16, 0.26, 0.14]];
const LINEN: readonly RGB[] = [[0.62, 0.6, 0.54], [0.44, 0.52, 0.6], [0.6, 0.56, 0.44], [0.5, 0.56, 0.5]];
const FRONT = NZ | PX | NX | PY | NY;

function tin(g: Geo, x: number, y: number, z: number, w: number, h: number, c: RGB): void {
  col(g, c).surf(S.paintedMetal).box(w, h, w * 0.85, x, y + h / 2, z, NY | NZ);
  g.color(0.62, 0.57, 0.44).surf(S.paper).box(w * 0.72, h * 0.46, 0.004, x, y + h * 0.5, z + w * 0.425 + 0.003, FRONT);
}
function jar(g: Geo, x: number, y: number, z: number, r: number, h: number, c: RGB, light: boolean): void {
  col(g, c).surf(S.tile);
  if (light) g.cyl(r * 0.85, r, h * 0.78, 6, x, y, z, 'y', false).cyl(r, r * 0.45, h * 0.22, 6, x, y + h * 0.78, z, 'y', false);
  else g.lathe([[r * 0.8, 0], [r, h * 0.2], [r, h * 0.7], [r * 0.5, h * 0.86], [r * 0.56, h], [0, h]], 8, x, y, z);
}
/** a shirt or a jacket on a hanger, its top at y */
function garment(g: Geo, x: number, y: number, z: number, c: RGB, long: number): void {
  col(g, c).surf(S.cloth).box(0.42, long, 0.03, x, y - long / 2, z, PY | NY);
  for (const s of [-1, 1]) g.at(x + s * 0.2, y - 0.03, z, 0, 0, s * 0.3).box(0.13, long * 0.8, 0.028, s * 0.06, -long * 0.4, 0, PY).pop();
  g.color(0.1, 0.1, 0.1).surf(S.bareMetal).box(0.015, 0.1, 0.015, x, y + 0.05, z, PY | NY);
}
/** a balance: a post, a beam, a pan hung from each end */
function scale(g: Geo, x: number, y: number, z: number, light: boolean): void {
  g.color(0.42, 0.31, 0.1).surf(S.gold).box(0.14, 0.03, 0.1, x, y + 0.015, z, NY).box(0.025, 0.4, 0.025, x, y + 0.2, z, PY | NY).box(0.5, 0.02, 0.02, x, y + 0.4, z);
  for (const s of [-1, 1]) { g.cyl(0.1, 0.07, 0.03, light ? 6 : 9, x + s * 0.24, y + 0.14 + s * 0.02, z, 'y', true); if (!light) g.color(0.08, 0.08, 0.08).box(0.006, 0.24, 0.006, x + s * 0.24, y + 0.28 + s * 0.02, z, PY | NY).color(0.42, 0.31, 0.1); }
}

/**
 * A shop's inside, for a bay a Build left bare: a painted back wall, a cupboard and shelves full of what it
 * sells, the same on its counter, things hung from a rail over the counter's front, and a bulb under an enamel
 * shade. In the shop's own frame: x along its front (its clear width `wide`), z out to the street (0 at its
 * front, -deep at its back wall), y up from its floor. The counter is from c0 to c1 along x, at z = cz, `top`
 * high. Nothing stands on the floor one walks on: shelves at the wall, things on the counter, things overhead.
 * Returns where steam comes off a pot, if there is one.
 */
export function shopFit(g: Geo, o: { wide: number; deep: number; c0: number; c1: number; cz: number; top: number; trade: Trade; seed: number; light: boolean; kitchen?: boolean; teaService?: boolean }): [number, number, number] | null {
  const { wide: W, deep: D, c0, c1, cz, top, trade, light } = o, r = rng(Math.floor(o.seed * 9973) + 53);
  const sw = W - 0.3, sz = -D + 0.2, sd = 0.34, step = light ? 1.35 : 1, cm = (c0 + c1) / 2, cl = c1 - c0;
  let steam: [number, number, number] | null = null;
  // the wall, the cupboard, the shelves
  col(g, trade === 'incense' ? [0.4, 0.07, 0.05] : r.pick(WALLS)).surf(S.plaster).box(W - 0.04, 2.66, 0.03, 0, 1.33, -D + 0.02, FRONT);
  const wood = r.chance(0.5) ? DARK : TEA;
  col(g, wood).surf(S.timber).box(sw, 0.78, sd + 0.08, 0, 0.39, sz + 0.04, NY | NZ);
  if (!light) for (let x = -sw / 2 + 0.5; x < sw / 2 - 0.2; x += 0.62) col(g, wood, 0.55).box(0.03, 0.62, 0.006, x, 0.4, sz + 0.04 + (sd + 0.08) / 2 + 0.002, FRONT);
  const kitchen = o.kitchen && trade === 'food';
  const boards = kitchen || trade === 'clocks' || trade === 'barber' ? [] : trade === 'drawers' ? [2.04] : [0.8, 1.42, 2.04];
  col(g, wood, 1.25);
  for (const y of boards) if (y > 0.8) g.box(sw, 0.04, sd, 0, y - 0.02, sz, NZ);
  if (boards.length > 1) for (const x of [-sw / 2 + 0.025, 0, sw / 2 - 0.025]) g.box(0.05, 1.9, sd, x, 0.78 + 0.95, sz, NZ | NY);
  /** things along a shelf, left to right */
  const row = (y: number, each: number, put: (x: number, y: number, i: number) => void): void => { const n = Math.max(1, Math.floor((sw - 0.24) / (each * step))); for (let i = 0; i < n; i++) put(-sw / 2 + 0.12 + ((i + 0.5) / n) * (sw - 0.24), y, i); };
  const tins = (y: number): void => row(y, 0.27, (x, v) => tin(g, x, v, sz, r.range(0.16, 0.22), r.range(0.2, 0.34), r.pick(TINS)));
  const jars = (y: number, big = 1): void => row(y, 0.3 * big, (x, v) => jar(g, x, v, sz, r.range(0.085, 0.11) * big, r.range(0.24, 0.34) * big, r.pick(GLAZE), light));
  const sacks = (y: number): void => row(y, 0.6, (x, v) => { col(g, HESSIAN, r.range(0.85, 1.1)).surf(S.cloth).sphere(1, x, v + 0.19, sz, light ? 6 : 8, light ? 4 : 5, 0.2, 0.27, 0.17); });
  const folds = (y: number, pale: boolean): void => row(y, 0.43, (x, v) => { const n = light ? 2 : r.int(3, 5), h = light ? 0.12 : 0.07; for (let j = 0; j < n; j++) col(g, r.pick(pale ? LINEN : BOLTS)).surf(S.cloth).box(0.34, h - 0.008, 0.3, x + r.range(-0.015, 0.015), v + j * h + h / 2, sz, NY | NZ); });
  // the rail over the counter's front, and what hangs from it
  const ry = 2.62, rz = cz + 0.42;
  const rail = (): void => { g.color(0.12, 0.12, 0.12).surf(S.bareMetal).box(cl, 0.025, 0.025, cm, ry, rz, PX | NX); for (const s of [-1, 1]) g.box(0.02, 3.5 - ry, 0.02, cm + s * (cl / 2 - 0.1), (3.5 + ry) / 2, rz, PY | NY); };
  const hang = (each: number, put: (x: number, i: number) => void): void => { rail(); const n = Math.max(1, Math.floor(cl / (each * step))); for (let i = 0; i < n; i++) put(c0 + ((i + 0.5) / n) * cl, i); };
  /** on the counter: a thing of the goods kind `shade`, `w` long, with its middle at x */
  const on = (shade: string, x: number, w: number, h = 0.22, d = 0.34): void => { g.at(x, top + h / 2, cz); goods(g, shade, w / 2, h / 2, d / 2, r(), light); g.pop(); };

  if (trade === 'jars') {
    tins(0.8); jars(1.42); row(2.04, 0.4, (x, v, i) => (i % 2 ? tin(g, x, v, sz, 0.26, 0.3, r.pick(TINS)) : jar(g, x, v, sz, 0.13, 0.4, r.pick(GLAZE), light)));
    scale(g, c0 + 0.45, top, cz, light);
    for (let i = 0; i < 3; i++) {
      const x = c1 - .3 - i*.3, z = cz - .05, h = o.teaService && i === 1 ? .345 : .3;
      jar(g, x, top, z, .1, h, r.pick(GLAZE), light);
      if (o.teaService) {
        g.hex(0x39281e).surf(S.lacquer).cyl(.06,.057,.034,9,x,top+h-.013,z);
        g.hex(0xd3973e).surf(S.gold).cyl(.061,.061,.008,9,x,top+h+.003,z,'y',false);
        g.at(x,top+h*.43,z,.09-i*.123);
        g.hex(0xf0d59c).surf(S.paper).box(.065,.114,.008,0,0,.098);
        g.hex(0xa72519).box(.024,.023,.003,.009,.028,.103);
        for (let j=0; j<3; j++) g.hex(0x403020).box(.032-.005*j,.005,.003,0,-j*.012-.007,.103);
        g.pop();
      }
    }
    if (cl > 2 && !o.teaService) tin(g, cl >= 3.5 ? cm - .69 : cm, top, cz + .135, 0.3, 0.24, TINS[4]);
  } else if (trade === 'rice') {
    sacks(0.8); sacks(1.42); tins(2.04);
    // tubs of rice, beans and millet, a heap in each and its price on a stick
    const grains: RGB[] = [[0.62, 0.59, 0.5], [0.36, 0.09, 0.06], [0.6, 0.57, 0.48], [0.56, 0.42, 0.12], [0.2, 0.3, 0.1]], n = Math.max(2, Math.min(4, Math.floor((cl - 0.7) / 0.5)));
    for (let i = 0; i < n; i++) {
      const x = c0 + 0.3 + i * 0.5 + (cl >= 3.5 && i === n-1 ? .55 : 0);
      col(g, OLD).surf(S.timber).cyl(0.2, 0.22, 0.2, light ? 7 : 10, x, top, cz, 'y', false);
      col(g, grains[i % 5]).surf(S.paper).sphere(1, x, top + 0.2, cz, light ? 7 : 10, 3, 0.1, 0.21, 0.21);
      g.color(0.6, 0.55, 0.42).box(0.1, 0.07, 0.006, x, top + 0.42, cz - 0.05).color(0.2, 0.14, 0.08).surf(S.timber).box(0.012, 0.2, 0.012, x, top + 0.3, cz - 0.05, PY | NY);
    }
    scale(g, c1 - 0.4, top, cz, light);
  } else if (trade === 'cloth' || trade === 'wash') {
    const pale = trade === 'wash';
    folds(0.8, pale); folds(1.42, pale);
    if (pale) row(2.04, 0.5, (x, v) => { g.color(0.5, 0.42, 0.28).surf(S.paper).box(0.38, 0.2, 0.28, x, v + 0.1, sz, NY | NZ); g.color(0.3, 0.07, 0.05).surf(S.cloth).box(0.02, 0.204, 0.284, x, v + 0.1, sz, NY | NZ); });
    else row(2.04, 0.3, (x, v) => { col(g, r.pick(BOLTS)).surf(S.cloth).cyl(0.075, 0.075, r.range(0.42, 0.56), 6, x, v, sz, 'y', true); });
    hang(0.56, (x) => garment(g, x, ry - 0.11, rz, pale ? r.pick(LINEN) : r.pick([[0.1, 0.13, 0.22], [0.2, 0.2, 0.2], [0.3, 0.24, 0.16], [0.36, 0.38, 0.4]] as RGB[]), pale ? 0.58 : 0.7));
    on('cloth', c0 + 0.6, 0.9, 0.26, 0.38);
    if (pale) { g.color(0.12, 0.12, 0.13).surf(S.bareMetal).box(0.2, 0.08, 0.11, c1 - 0.5, top + 0.04, cz, NY).box(0.14, 0.03, 0.03, c1 - 0.5, top + 0.15, cz); }
    else g.color(0.5, 0.42, 0.14).surf(S.timber).box(1, 0.012, 0.035, c1 - 0.7, top + 0.006, cz + 0.1, NY);
  } else if (trade === 'food') {
    if (!kitchen) {
      row(0.8, 0.36, (x, v) => { for (let j = 0, n = r.int(2, 4); j < n; j++) g.color(0.56, 0.53, 0.46).surf(S.tile).cyl(0.09, 0.12, 0.05, 6, x, v + j * 0.045, sz, 'y', false); });
      jars(1.42); tins(2.04);
    }
    // The pot on its ring, steamers, bowls and the cook's tools.
    const px = c0 + 0.42;
    g.color(0.1, 0.1, 0.1).surf(S.bareMetal).cyl(0.24, 0.24, 0.1, 8, px, top, cz, 'y', false);
    col(g, ZINC).lathe([[0.2, 0.1], [0.27, 0.16], [0.27, 0.4], [0.29, 0.4], [0.29, 0.43], [0.1, 0.48], [0, 0.49]], light ? 8 : 12, px, top, cz);
    g.color(0.2, 0.22, 0.1).surf(S.tile).cyl(0.255, 0.255, 0.005, light ? 8 : 12, px, top + 0.405, cz, 'y', true);
    steam = [px, top + 0.55, cz];
    on('pale', px + 0.75, 0.56, 0.3, 0.5);
    if (cl > 2.2) on(r.pick(['red', 'gold', 'ochre']), c1 - 0.5, 0.6, 0.24, 0.4);
    hang(0.46, (x, i) => {
      const wok = i % 4 === 1, ladle = i % 4 === 2, skimmer = i % 4 === 0;
      const length = (wok ? 0.305 : 0.414) + Math.sin(i * 6.88) * 0.077;
      g.at(x, ry, rz, 0.28 * Math.sin(i * 4.75), 0.09 * Math.cos(i * 9.7), 0.06 * Math.sin(i * 2.1));
      const V = THREE.Vector3;
      g.color(0.16, 0.14, 0.12).surf(S.bareMetal);
      if (light) g.box(0.016, 0.112, 0.016, 0, -0.042, 0);
      else g.tube([new V(0, -0.016, 0.02), new V(0, 0.02, 0.02), new V(0, 0.02, -0.02), new V(0, -0.032, -0.02), new V(0, -0.054, 0), new V(0, -0.081, 0)], 0.0075, 4);
      const grip = wok ? 0.026 : 0.019;
      col(g, i % 3 ? DARK : BAMBOO).surf(S.timber).cyl(grip, grip * 1.16, 0.17, 6, 0, -0.242, 0, 'y', true);
      col(g, ZINC, 0.56).surf(S.bareMetal).cyl(grip * 1.09, grip * 1.09, 0.024, 6, 0, -0.25, 0, 'y', false);
      g.box(wok ? 0.04 : 0.022, length - 0.211, 0.014, 0, -(length + 0.237) / 2, 0);
      if (wok || ladle) {
        const r = wok ? 0.157 : 0.076, d = wok ? 0.085 : 0.052;
        // Burnished lip around a blackened wok. Turn one ladle bowl out.
        g.at(0, -length - r * 0.93, 0, 0, ladle && i > 4 ? -1.54 : 1.5);
        col(g, ZINC, wok ? 0.115 : 0.49).lathe([[0, -d], [r * 0.53, -d * 0.9], [r, 0], [r * 0.95, 0], [r * 0.5, -d * 0.8], [0, -d * 0.89]], light ? 8 : 14);
        if (!light) col(g, ZINC, 0.61).lathe([[r * 1.01, -0.009], [r * 1.02, 0.001], [r * 0.95, 0.001]], 14);
        g.pop();
      } else if (skimmer) {
        for (const r of light ? [0.118, 0.066] : [0.118, 0.096, 0.074, 0.052, 0.03]) {
          const n = light ? 7 : 11, wire = Array.from({ length: n + 1 }, (_, j) => new V(r * Math.sin(j * Math.PI * 2 / n), -length - 0.116 + r * Math.cos(j * Math.PI * 2 / n), (r - 0.118) * 0.52));
          g.tube(wire, r < 0.1 ? 0.003 : 0.0065, 3);
        }
        const p = new V(0, -length - 0.116, -0.062);
        for (const a of [0, 1.57]) {
          const u = new V(0.118 * Math.sin(a), 0.118 * Math.cos(a), 0);
          g.tube([p.clone().add(u).setZ(0), p, p.clone().sub(u).setZ(0)], 0.004, 3);
        }
      } else {
        g.at(0, -length - 0.057, 0, 0, 0.29).box(0.088, 0.126, 0.008, 0, 0, 0);
        col(g, ZINC).box(0.094, 0.009, 0.006, 0, -0.063, 0).pop();
      }
      g.pop();
    });
  } else if (trade === 'iron') {
    // pans on the wall, kettles and tins on the shelves, buckets over them, pots on the rail
    tins(0.8);
    row(1.42, 0.42, (x, v) => { col(g, ZINC, r.range(0.7, 1.05)).surf(S.bareMetal).sphere(0.13, x, v + 0.11, sz, light ? 6 : 8, light ? 3 : 5, 0.85); g.box(0.035, 0.035, 0.14, x + 0.13, v + 0.14, sz, 0); g.color(0.08, 0.08, 0.08).box(0.02, 0.1, 0.14, x, v + 0.25, sz, NY); });
    row(2.04, 0.44, (x, v, i) => { col(g, i % 3 ? ZINC : TINS[3], r.range(0.8, 1)).surf(i % 3 ? S.bareMetal : S.paintedMetal).cyl(0.13, 0.17, 0.3, light ? 7 : 10, x, v, sz, 'y', false); });
    hang(0.5, (x, i) => { const rad = r.range(0.13, 0.2); col(g, i % 2 ? [0.09, 0.09, 0.095] : ZINC).surf(S.bareMetal).lathe([[0, -rad * 0.5], [rad * 0.7, -rad * 0.4], [rad, 0], [rad * 1.04, 0.02]], light ? 7 : 10, x, ry - 0.3, rz); g.box(0.02, 0.28, 0.02, x + rad, ry - 0.14, rz, PY | NY); });
    on('metal', c0 + 0.6, 0.95, 0.3, 0.4);
    g.color(0.42, 0.33, 0.17).surf(S.cloth).cyl(0.16, 0.16, 0.1, light ? 7 : 10, c1 - 0.45, top, cz, 'y', true);
  } else if (trade === 'incense') {
    // candles in pairs, bundles of sticks in paper bands, gold paper in reams; lanterns on the rail
    row(0.8, 0.34, (x, v) => { g.color(0.5, 0.36, 0.1).surf(S.gold).box(0.26, r.range(0.08, 0.24), 0.24, x, v + 0.08, sz, NY | NZ); });
    row(1.42, 0.3, (x, v) => { for (const s of [-1, 1]) g.color(0.5, 0.05, 0.035).surf(S.lacquer).cyl(0.04, 0.03, 0.34, 5, x + s * 0.055, v, sz, 'y', true); });
    row(2.04, 0.36, (x, v) => { g.color(0.36, 0.16, 0.1).surf(S.timber).cyl(0.07, 0.085, 0.46, 6, x, v, sz, 'y', true); g.color(0.56, 0.42, 0.12).surf(S.gold).cyl(0.082, 0.082, 0.09, 6, x, v + 0.16, sz, 'y', false); });
    hang(0.62, (x) => { g.color(0.56, 0.06, 0.04).surf(S.paper).sphere(0.15, x, ry - 0.3, rz, light ? 6 : 8, light ? 4 : 5, 1.1); g.color(0.5, 0.36, 0.1).surf(S.gold).cyl(0.07, 0.07, 0.04, 6, x, ry - 0.15, rz, 'y', false).cyl(0.07, 0.07, 0.04, 6, x, ry - 0.49, rz, 'y', false); g.color(0.1, 0.1, 0.1).box(0.01, 0.13, 0.01, x, ry - 0.06, rz, PY | NY); });
    on('red', c0 + 0.5, 0.7, 0.22, 0.36);
    g.color(0.36, 0.26, 0.09).surf(S.gold).lathe([[0.1, 0], [0.13, 0.03], [0.07, 0.1], [0.16, 0.2], [0.17, 0.24], [0.15, 0.24]], light ? 7 : 10, c1 - 0.45, top, cz);
    for (let i = 0; i < 3; i++) g.color(0.4, 0.1, 0.07).surf(S.timber).box(0.008, 0.26, 0.008, c1 - 0.45 + (i - 1) * 0.04, top + 0.34, cz + (i % 2) * 0.03, NY);
  } else if (trade === 'clocks') {
    // a wall of clocks, no two alike, every one right twice a day
    const rows = [1.25, 1.85, 2.4];
    rows.forEach((y, j) => row(y - 0.2, 0.52, (x, v, i) => {
      const rad = r.range(0.12, 0.2), z = -D + 0.04, seg = light ? 8 : 12, tall = !light && (i + j) % 4 === 0;
      col(g, r.pick([DARK, TEA, [0.1, 0.16, 0.14], [0.3, 0.07, 0.05]] as RGB[])).surf(S.lacquer);
      if (tall) g.box(rad * 1.5, rad * 3, 0.07, x, v + 0.2 - rad * 0.5, z + 0.035, NZ);
      g.cyl(rad, rad, 0.08, seg, x, v + 0.2, z, 'z', true);
      g.color(0.6, 0.56, 0.44).surf(S.paper).cyl(rad * 0.84, rad * 0.84, 0.006, seg, x, v + 0.2, z + 0.08, 'z', true);
      const a = r.range(0, 6.283), b = r.range(0, 6.283);
      g.color(0.05, 0.05, 0.05).surf(S.bareMetal);
      g.at(x, v + 0.2, z + 0.092, 0, 0, a).box(0.014, rad * 0.7, 0.004, 0, rad * 0.3, 0, FRONT).pop();
      g.at(x, v + 0.2, z + 0.094, 0, 0, b).box(0.02, rad * 0.46, 0.004, 0, rad * 0.2, 0, FRONT).pop();
    }));
    // a case on the counter: dark glass over a tray of watches
    g.color(0.3, 0.07, 0.05).surf(S.cloth).box(cl - 0.5, 0.05, 0.4, cm, top + 0.025, cz, NY);
    for (let i = 0, n = Math.floor((cl - 0.7) / 0.16); i < n; i++) g.color(0.5, 0.38, 0.12).surf(S.gold).cyl(0.035, 0.035, 0.012, 6, c0 + 0.35 + i * 0.16, top + 0.05, cz + ((i % 2) - 0.5) * 0.14, 'y', true);
    col(g, DARK).surf(S.timber);
    for (const s of [-1, 1]) g.box(cl - 0.46, 0.2, 0.02, cm, top + 0.1, cz + s * 0.21, NY).box(0.02, 0.2, 0.44, cm + s * (cl / 2 - 0.24), top + 0.1, cz, NY);
  } else if (trade === 'drawers') {
    // the wall of a hundred drawers, each with its knob; great jars over it; an urn of bitter tea and its bowls
    g.color(0.26, 0.1, 0.06).surf(S.lacquer).box(sw, 1.24, sd, 0, 0.78 + 0.62, sz, NZ | NY | PY);
    const zf = sz + sd / 2 + 0.003, nx = Math.max(2, Math.round(sw / (light ? 0.5 : 0.36))), ny = light ? 4 : 6;
    g.color(0.07, 0.03, 0.02);
    for (let i = 1; i < nx; i++) g.box(0.014, 1.24, 0.004, -sw / 2 + (i / nx) * sw, 1.4, zf, FRONT);
    for (let j = 1; j < ny; j++) g.box(sw, 0.014, 0.004, 0, 0.78 + (j / ny) * 1.24, zf, FRONT);
    g.color(0.5, 0.38, 0.12).surf(S.gold);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.box(0.034, 0.034, 0.012, -sw / 2 + ((i + 0.5) / nx) * sw, 0.78 + ((j + 0.5) / ny) * 1.24, zf + 0.006, NZ);
    jars(2.04, 1.5);
    g.color(0.46, 0.34, 0.11).surf(S.gold).lathe([[0.13, 0], [0.2, 0.06], [0.22, 0.3], [0.15, 0.42], [0.08, 0.46], [0.05, 0.54], [0, 0.56]], light ? 8 : 12, c0 + 0.45, top, cz);
    g.box(0.03, 0.03, 0.12, c0 + 0.45, top + 0.1, cz + 0.24, 0);
    for (let i = 0; i < 4; i++) g.color(0.56, 0.53, 0.46).surf(S.tile).cyl(0.045, 0.07, 0.05, 6, c0 + 0.95 + i * 0.2, top, cz + 0.08, 'y', false);
    scale(g, c1 - 0.4, top, cz, light);
  } else {
    // the barber's: a glass in a frame, bottles under it, towels on the rail, the pole by the door
    g.color(0.34, 0.42, 0.44).surf(S.bareMetal).box(Math.min(2.4, sw - 0.8), 1.1, 0.02, 0, 1.75, -D + 0.05, FRONT);
    col(g, wood).surf(S.timber);
    const mw = Math.min(2.4, sw - 0.8);
    for (const s of [-1, 1]) g.box(mw + 0.12, 0.06, 0.05, 0, 1.75 + s * 0.58, -D + 0.06, NZ).box(0.06, 1.1, 0.05, s * (mw / 2 + 0.03), 1.75, -D + 0.06, NZ);
    g.box(sw, 0.04, 0.24, 0, 1.0, -D + 0.16, NZ);
    for (let x = -mw / 2; x <= mw / 2; x += 0.24 * step) jar(g, x, 1.02, -D + 0.16, 0.045, r.range(0.14, 0.24), r.pick([[0.1, 0.3, 0.24], [0.44, 0.3, 0.08], [0.36, 0.1, 0.1], [0.14, 0.2, 0.36]] as RGB[]), true);
    hang(0.5, (x) => { col(g, r.pick(LINEN)).surf(S.cloth).box(0.34, 0.5, 0.05, x, ry - 0.26, rz, NY); });
    g.color(0.6, 0.56, 0.46).surf(S.paintedMetal).cyl(0.06, 0.06, 0.7, 8, -W / 2 + 0.14, 1.5, -0.14, 'y', true);
    for (let i = 0; i < 4; i++) g.color(0.56, 0.07, 0.05).cyl(0.063, 0.063, 0.08, 8, -W / 2 + 0.14, 1.56 + i * 0.16, -0.14, 'y', false);
    g.color(0.4, 0.3, 0.1).surf(S.gold).cyl(0.075, 0.075, 0.05, 8, -W / 2 + 0.14, 1.46, -0.14, 'y', true).cyl(0.075, 0.075, 0.05, 8, -W / 2 + 0.14, 2.2, -0.14, 'y', true);
  }
  // the bulb over the counter, under its enamel shade
  const by = 2.36, bx = cm + (trade === 'food' ? 0.5 : 0);
  g.color(0.06, 0.06, 0.06).surf(S.bareMetal).box(0.012, 3.56 - by - 0.14, 0.012, bx, (3.56 + by + 0.14) / 2, cz, PY | NY);
  g.color(0.07, 0.2, 0.15).surf(S.paintedMetal).lathe([[0.24, 0], [0.1, 0.1], [0.035, 0.14], [0, 0.15]], light ? 8 : 12, bx, by, cz);
  g.color(2.4, 1.7, 0.8).surf(S.emissive).sphere(0.05, bx, by + 0.01, cz, 6, 4);
  return steam;
}
