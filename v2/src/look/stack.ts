// The stacked city's own bays: what a wall of the walled city is made of. Each is one flat of one storey, 3.2 m wide,
// a closed box that may stand in or out of the wall's line, so a wall of them has a ragged outline; each is full of
// what people hung on it: a cage of welded bar with their things in it, a glazed-in balcony, a lean-to of sheet, air
// conditioners in twos and threes, a bundle of pipes, a soil stack, washing, plants, bamboo scaffold. No face of one
// is left bare over a metre and a half. Dark: wet concrete, soot, brown steel; red only on pipes, rails and boards.
//   wall pieces  origin at the bottom centre on the wall's line, x across, y up, +z out of the wall
// One merged geometry a kind, instanced by the kit; every window of every kind is the kit's one 'pane', so all the
// glass of a wall is one draw. dressStack() covers a wall with them.
import * as THREE from 'three/webgpu';
import { Geo, S, V3, PX, NX, PY, NY, PZ, NZ } from './geo';
import { BAY_W, ST } from './modules';
import { rng } from './rng';
import type { Kit, KitChunk } from './kit';
import type { Look } from './index';

const W = BAY_W, H = ST, hw = W / 2;
/** how far back of its face a bay's sides go: further than any bay stands out, so no gap shows beside one */
const BACK = -1.9;

// colours, sRGB hex
const K = {
  conc: 0x6e6b65, concDark: 0x55534e, soot: 0x2b2a28, steel: 0x4a3b31, sheet: 0x54524d, sheetBrown: 0x4b3a2f,
  red: 0x8c2118, redDeep: 0x64170f, frame: 0x1f2625, pipe: 0x4d4c49, ac: 0x7c7b73, bamboo: 0x8f7c48, barrel: 0x27425f,
  leaf: 0x2f5a2a, pot: 0x6a3a26, net: 0x234a38, timber: 0x4a3524,
};
const CLOTH = [0xaaa697, 0x6a2f2a, 0x34465e, 0x8d8259, 0x44564f, 0xb8b3a4, 0x55505a];

/** a window of a kind: x0, y0, x1, y1, z, panes across */
type Win = [number, number, number, number, number, number];
type Hole = [number, number, number, number];

/** The bay's front wall at `z` with its openings (left to right, not overlapping), each with a reveal. */
function face(g: Geo, holes: Hole[], z = 0, deep = 0.16): void {
  const hs = [...holes].sort((a, b) => a[0] - b[0]);
  let x = -hw;
  for (const [x0, y0, x1, y1] of hs) {
    if (x0 > x + 1e-3) g.rectZ(x, 0, x0, H, z, -hw, 0, W, H);
    if (y0 > 1e-3) g.rectZ(x0, 0, x1, y0, z, -hw, 0, W, H);
    if (y1 < H - 1e-3) g.rectZ(x0, y1, x1, H, z, -hw, 0, W, H);
    x = x1;
  }
  if (x < hw - 1e-3) g.rectZ(x, 0, hw, H, z, -hw, 0, W, H);
  g.hex(K.soot).surf(S.concrete);
  for (const [x0, y0, x1, y1] of hs) g.reveal(x0, y0, x1, y1, z, z - deep);
}

/** The bay as a closed box: its face with openings, its sides, the slab's edge. */
function body(g: Geo, holes: Hole[], z = 0, deep = 0.16, col = K.conc): void {
  g.hex(col).surf(S.concrete, true);
  face(g, holes, z, deep);
  g.hex(K.concDark).surf(S.concrete, true);
  g.box(W, H, z - BACK, 0, H / 2, (z + BACK) / 2, PZ | NZ);
  g.hex(K.soot).surf(S.concrete);
  g.box(W, 0.18, 0.07, 0, H - 0.09, z + 0.035, PX | NX | NZ);
}

const bars = (g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, step: number, t = 0.024): void => {
  for (let x = x0; x <= x1 + 1e-3; x += step) g.box(t, y1 - y0, t, x, (y0 + y1) / 2, z, PY | NY | NZ);
};
const rail = (g: Geo, x0: number, x1: number, y: number, z: number, t = 0.035): void => { g.box(x1 - x0, t, t, (x0 + x1) / 2, y, z, PX | NX | NZ); };
const arm = (g: Geo, x: number, y: number, z0: number, z1: number, t = 0.035): void => { g.box(t, t, z1 - z0, x, y, (z0 + z1) / 2, PZ | NZ); };
/** a conduit along the wall with a box on it: the wires every flat has */
function wires(g: Geo, y: number, boxAt: number, z = 0): void {
  g.hex(K.pipe).surf(S.paintedMetal);
  g.box(W, 0.03, 0.03, 0, y, z + 0.02, PX | NX | NZ);
  g.box(W, 0.02, 0.02, 0, y - 0.07, z + 0.015, PX | NX | NZ);
  g.hex(K.soot).surf(S.paintedMetal);
  g.box(0.22, 0.3, 0.1, boxAt, y - 0.1, z + 0.05, NZ);
}
function acUnit(g: Geo, x: number, y: number, z = 0): void {
  g.hex(K.ac).surf(S.paintedMetal);
  g.box(0.74, 0.5, 0.3, x, y + 0.25, z + 0.2, NZ);
  g.hex(K.soot).surf(S.rubber);
  g.box(0.36, 0.36, 0.01, x - 0.13, y + 0.25, z + 0.356, NZ | PX | NX | PY | NY);
  g.hex(K.steel).surf(S.bareMetal);
  g.box(0.03, 0.03, 0.36, x - 0.3, y - 0.02, z + 0.18, PZ | NZ);
  g.box(0.03, 0.03, 0.36, x + 0.3, y - 0.02, z + 0.18, PZ | NZ);
  g.hex(K.soot).surf(S.rubber);
  g.tube([V3(x + 0.3, y + 0.1, z + 0.06), V3(x + 0.36, y - 0.5, z + 0.04), V3(x + 0.34, y - 1.1, z + 0.03)], 0.012, 3);
}
function pot(g: Geo, x: number, y: number, z: number, r: number, seed: number): void {
  g.hex(K.pot).surf(S.stone);
  g.cyl(r * 0.7, r, r * 1.3, 5, x, y, z, 'y', false);
  g.hex(K.leaf).surf(S.foliage);
  g.leaves(r * 2.2, x, y + r * 2.4, z, 7, r * 1.5, 1.1, seed);
}
function cloths(g: Geo, x0: number, x1: number, y: number, z: number, seed: number, alongZ = false): void {
  const q = rng(Math.floor(seed * 1000) + 3);
  g.surf(S.cloth);
  for (let x = x0; x < x1 - 0.2;) {
    const w = q.range(0.3, 0.6), h = q.range(0.45, 0.9);
    g.hex(q.pick(CLOTH));
    if (alongZ) g.box(0.016, h, w, z, y - h / 2, x + w / 2, PY | NY);
    else g.box(w, h, 0.016, x + w / 2, y - h / 2, z, PY | NY);
    x += w + q.range(0.05, 0.25);
  }
}

/** a bare bulb left on outside, and a fluorescent batten: the small warm lights a wall of flats is dotted with */
const bulb = (g: Geo, x: number, y: number, z: number): void => { g.color(4.2, 2.9, 1.4).surf(S.emissive); g.sphere(0.05, x, y, z, 5, 3); };
const batten = (g: Geo, x: number, y: number, z: number, len: number, cold = false): void => { g.color(cold ? 2.6 : 3.6, cold ? 3.4 : 2.9, cold ? 3.0 : 1.8).surf(S.emissive); g.box(len, 0.035, 0.035, x, y, z); };

interface Kind {
  name: string;
  about: string;
  /** how often it is picked, and how likely it is to go on up the wall from the flat below */
  weight: number; up: number;
  /** how far it may stand out of line, least and most (m) */
  push: [number, number];
  build: (g: Geo) => Win[];
}

const KINDS: Kind[] = [
  {
    name: 'wc.cage', about: 'A flat with its window in a cage of welded bar: pots, a box, washing inside it, a sheet over it.',
    weight: 3, up: 0.25, push: [-0.1, 0.7],
    build: (g) => {
      body(g, [[-1.1, 0.95, 1.1, 2.55]]);
      g.hex(K.steel).surf(S.bareMetal);
      bars(g, -1.3, 1.3, 0.8, 2.7, 0.62, 0.2);
      for (const y of [0.8, 1.75, 2.7]) { rail(g, -1.3, 1.3, y, 0.62); arm(g, -1.3, y, 0, 0.62); arm(g, 1.3, y, 0, 0.62); }
      for (const z of [0.2, 0.42]) { g.box(0.024, 1.9, 0.024, -1.3, 1.75, z, PY | NY | NX); g.box(0.024, 1.9, 0.024, 1.3, 1.75, z, PY | NY | PX); }
      g.hex(K.sheet).surf(S.corrugated);
      g.box(2.66, 0.03, 0.66, 0, 0.8, 0.31);
      g.at(0, 2.86, 0, 0, 0.2); g.box(2.8, 0.03, 0.86, 0, 0, 0.4); g.pop();
      pot(g, -0.95, 0.82, 0.4, 0.13, 0.31); pot(g, -0.55, 0.82, 0.45, 0.1, 0.62); pot(g, 1.0, 0.82, 0.38, 0.12, 0.17);
      g.hex(K.barrel).surf(S.paintedMetal); g.cyl(0.14, 0.16, 0.34, 6, 0.55, 0.82, 0.4, 'y', true);
      g.hex(K.timber).surf(S.timber); g.box(0.42, 0.3, 0.3, 0.05, 0.97, 0.38, NY);
      cloths(g, -1.1, 0.4, 2.62, 0.5, 0.41);
      bulb(g, 0.9, 2.6, 0.45);
      wires(g, 3.12, 1.2);
      return [[-1.1, 0.95, 1.1, 2.55, -0.16, 2]];
    },
  },
  {
    name: 'wc.glazed', about: 'A balcony glazed in: a band of windows over a sill of sheet, an air conditioner under it.',
    weight: 3, up: 0.3, push: [0.1, 1.0],
    build: (g) => {
      body(g, [[-1.42, 1.08, 1.42, 2.6]], 0, 0.1, K.concDark);
      g.hex(K.sheetBrown).surf(S.corrugated, true);
      g.box(3.0, 0.92, 0.03, 0, 0.56, 0.016, NZ);
      g.hex(K.frame).surf(S.paintedMetal);
      for (const x of [-1.42, -0.47, 0.47, 1.42]) g.box(0.05, 1.52, 0.06, x, 1.84, -0.03, PY | NY | NZ);
      rail(g, -1.42, 1.42, 1.1, -0.03, 0.05); rail(g, -1.42, 1.42, 2.58, -0.03, 0.05); rail(g, -1.42, 1.42, 2.1, -0.03, 0.03);
      g.hex(K.sheet).surf(S.corrugated);
      g.at(0, 2.78, 0, 0, 0.26); g.box(3.1, 0.03, 0.5, 0, 0, 0.24); g.pop();
      acUnit(g, 0.9, 0.12);
      g.hex(K.red).surf(S.paintedMetal);
      g.cyl(0.045, 0.045, H, 5, -1.5, 0, 0.07, 'y', false);
      cloths(g, -1.2, 0.2, 1.02, 0.08, 0.23);
      batten(g, 0.3, 2.52, -0.06, 1.1);
      wires(g, 3.1, -0.9);
      return [[-1.42, 1.08, 1.42, 2.6, -0.1, 3]];
    },
  },
  {
    name: 'wc.leanto', about: 'A lean-to of sheet hung on the wall: a room more, on struts, with a small window.',
    weight: 2, up: 0.1, push: [-0.2, 0.3],
    build: (g) => {
      body(g, [[0.85, 1.5, 1.4, 2.4]]);
      const x0 = -1.45, x1 = 0.7, y0 = 0.35, y1 = 2.75, d = 1.05;
      g.hex(K.sheetBrown).surf(S.corrugated, true);
      g.rectZ(x0, y0, -0.75, y1, d); g.rectZ(-0.15, y0, x1, y1, d); g.rectZ(-0.75, y0, -0.15, 1.3, d); g.rectZ(-0.75, 2.2, -0.15, y1, d);
      g.hex(K.sheet).surf(S.corrugated, true);
      g.box(x1 - x0, y1 - y0, d, (x0 + x1) / 2, (y0 + y1) / 2, d / 2, PZ | NZ | PY);
      g.at((x0 + x1) / 2, y1 + 0.12, 0, 0, 0.22); g.box(x1 - x0 + 0.3, 0.03, d + 0.35, 0, 0, d / 2 + 0.05); g.pop();
      g.hex(K.timber).surf(S.timber);
      for (const x of [x0 + 0.1, x1 - 0.1]) g.tube([V3(x, -0.5, 0.02), V3(x, y0, d - 0.1)], 0.035, 4);
      g.hex(K.red).surf(S.paintedMetal);
      g.box(0.5, 0.04, 0.04, -0.45, 1.3, d + 0.02); g.box(0.5, 0.04, 0.04, -0.45, 2.2, d + 0.02);
      pot(g, 0.3, y1 + 0.1, 0.5, 0.12, 0.7);
      wires(g, 3.2, 1.25);
      g.hex(K.pipe).surf(S.paintedMetal); g.cyl(0.05, 0.05, H, 5, 1.52, 0, 0.07, 'y', false);
      return [[0.85, 1.5, 1.4, 2.4, -0.16, 1], [-0.75, 1.3, -0.15, 2.2, d - 0.03, 1]];
    },
  },
  {
    name: 'wc.acs', about: 'A flat with three air conditioners on its wall, their hoses down it, and a window.',
    weight: 3, up: 0.35, push: [-0.2, 0.6],
    build: (g) => {
      body(g, [[-0.1, 1.05, 1.3, 2.5]]);
      acUnit(g, -0.95, 0.5); acUnit(g, -0.95, 1.5); acUnit(g, -0.9, 2.55); acUnit(g, 0.65, 0.3);
      g.hex(K.frame).surf(S.paintedMetal);
      g.box(0.05, 1.45, 0.06, 0.6, 1.775, -0.1, PY | NY | NZ); rail(g, -0.1, 1.3, 2.05, -0.1, 0.04);
      g.hex(K.sheet).surf(S.corrugated);
      g.at(0.6, 2.72, 0, 0, 0.3); g.box(1.6, 0.03, 0.55, 0, 0, 0.26); g.pop();
      wires(g, 3.15, 0.2);
      g.hex(K.steel).surf(S.bareMetal); bars(g, -0.05, 1.25, 1.05, 1.7, 0.03, 0.16, 0.02);
      return [[-0.1, 1.05, 1.3, 2.5, -0.16, 2]];
    },
  },
  {
    name: 'wc.pipes', about: 'A flat crossed by the wall\'s risers: fire main in red, soil stack, water, gas, a meter box.',
    weight: 2, up: 0.85, push: [0, 0.15],
    build: (g) => {
      body(g, [[0.45, 1.35, 1.35, 2.45]]);
      const P: [number, number, number][] = [[-1.32, 0.09, K.red], [-1.05, 0.06, K.pipe], [-0.84, 0.045, K.soot], [-0.58, 0.115, K.steel], [-0.3, 0.04, K.red], [-0.14, 0.03, K.pipe]];
      for (const [x, r, c] of P) { g.hex(c).surf(S.paintedMetal); g.cyl(r, r, H, 6, x, 0, 0.05 + r, 'y', false); }
      g.hex(K.steel).surf(S.bareMetal);
      for (const y of [0.55, 2.05, 3.2]) g.box(1.5, 0.05, 0.03, -0.72, y, 0.26, NZ);
      g.hex(K.steel).surf(S.paintedMetal);
      g.cyl(0.15, 0.15, 0.07, 6, -0.58, 1.2, 0.165, 'y', true);
      g.hex(K.red).surf(S.paintedMetal);
      g.cyl(0.13, 0.13, 0.03, 7, -1.32, 1.5, 0.27, 'z', true);
      g.hex(K.soot).surf(S.paintedMetal);
      g.box(0.5, 0.7, 0.16, 0.12, 1.0, 0.08, NZ);
      g.hex(K.pipe).surf(S.paintedMetal);
      for (const x of [0.0, 0.12, 0.24]) g.box(0.025, 2.1, 0.025, x, 2.4, 0.03, PY | NY | NZ);
      g.hex(K.frame).surf(S.paintedMetal);
      g.box(0.05, 1.1, 0.06, 0.9, 1.9, -0.1, PY | NY | NZ);
      g.hex(K.steel).surf(S.bareMetal); bars(g, 0.5, 1.3, 1.35, 2.45, 0.03, 0.16, 0.02);
      return [[0.45, 1.35, 1.35, 2.45, -0.16, 2]];
    },
  },
  {
    name: 'wc.drain', about: 'A flat with the soil stack down it, a branch into it, and a louvred bathroom window.',
    weight: 2, up: 0.7, push: [0, 0.2],
    build: (g) => {
      body(g, [[-1.15, 1.6, 0.1, 2.5]]);
      g.hex(K.steel).surf(S.paintedMetal);
      g.cyl(0.16, 0.16, H, 7, 1.1, 0, 0.2, 'y', false);
      for (const y of [0.3, 2.0]) g.cyl(0.2, 0.2, 0.06, 7, 1.1, y, 0.2, 'y', true);
      g.tube([V3(-1.2, 0.95, 0.12), V3(0.5, 0.75, 0.14), V3(1.0, 0.5, 0.2)], 0.075, 5);
      g.tube([V3(-0.5, 1.6, 0.06), V3(-0.5, 0.88, 0.1)], 0.045, 4);
      g.hex(K.pipe).surf(S.paintedMetal);
      g.cyl(0.05, 0.05, H, 5, 0.72, 0, 0.08, 'y', false);
      g.hex(K.frame).surf(S.paintedMetal);
      for (let y = 1.66; y < 2.48; y += 0.14) { g.at(-0.52, y, 0.0, 0, 0.5); g.box(1.22, 0.012, 0.13, 0, 0, 0); g.pop(); }
      acUnit(g, -0.4, 2.7);
      g.hex(K.soot).surf(S.concrete);
      g.box(1.25, 0.9, 0.02, -0.52, 2.05, -0.15, NZ | PX | NX | PY | NY);
      wires(g, 1.35, -1.3);
      cloths(g, -1.3, 0.4, 0.74, 0.16, 0.77);
      g.hex(K.pipe).surf(S.bareMetal); rail(g, -1.4, 0.5, 0.76, 0.16, 0.02);
      return [];
    },
  },
  {
    name: 'wc.wash', about: 'A flat with poles out of its window and the washing threaded on them.',
    weight: 3, up: 0.2, push: [-0.2, 0.5],
    build: (g) => {
      body(g, [[-0.95, 1.0, 0.95, 2.5]]);
      g.hex(K.frame).surf(S.paintedMetal);
      g.box(0.05, 1.5, 0.06, 0, 1.75, -0.1, PY | NY | NZ); rail(g, -0.95, 0.95, 2.05, -0.1, 0.04);
      g.hex(K.bamboo).surf(S.timber);
      for (const x of [-0.6, 0.15, 0.75]) g.tube([V3(x, 2.35, -0.05), V3(x * 1.1, 2.3, 2.0)], 0.02, 4);
      cloths(g, 0.3, 1.9, 2.3, -0.63, 0.13, true); cloths(g, 0.25, 1.95, 2.3, 0.16, 0.57, true); cloths(g, 0.4, 1.8, 2.3, 0.8, 0.91, true);
      g.hex(K.sheet).surf(S.corrugated);
      g.at(0, 2.74, 0, 0, 0.3); g.box(2.2, 0.03, 0.5, 0, 0, 0.24); g.pop();
      acUnit(g, -1.1, 0.2); acUnit(g, 1.05, 0.25);
      bulb(g, -1.2, 2.5, 0.25);
      g.hex(K.steel).surf(S.bareMetal); bars(g, -0.9, 0.9, 1.0, 1.6, 0.03, 0.15, 0.02); rail(g, -0.95, 0.95, 1.6, 0.03, 0.025);
      wires(g, 3.15, -1.25);
      return [[-0.95, 1.0, 0.95, 2.5, -0.16, 2]];
    },
  },
  {
    name: 'wc.green', about: 'An open balcony behind a red rail, full of plants, a door and a window at its back.',
    weight: 2, up: 0.2, push: [0.0, 0.9],
    build: (g) => {
      body(g, [[-1.42, 0.14, 1.42, 2.85]], 0, 0.85);
      g.hex(K.red).surf(S.paintedMetal);
      rail(g, -1.42, 1.42, 1.15, 0.03, 0.05); rail(g, -1.42, 1.42, 0.2, 0.03, 0.04);
      g.hex(K.steel).surf(S.bareMetal); bars(g, -1.4, 1.4, 0.2, 1.15, 0.03, 0.14, 0.02);
      g.hex(K.pot).surf(S.stone);
      g.box(1.1, 0.18, 0.22, -0.8, 1.27, 0.06); g.box(0.9, 0.18, 0.22, 0.75, 1.27, 0.06);
      g.hex(K.leaf).surf(S.foliage);
      g.leaves(0.55, -0.8, 1.55, 0.1, 12, 0.3, 0.8, 0.21); g.leaves(0.5, 0.75, 1.5, 0.1, 10, 0.28, 0.8, 0.67);
      g.leaves(0.5, -1.15, 0.75, 0.16, 10, 0.26, 1.6, 0.45, 1); g.leaves(0.4, 0.3, 0.3, 0.14, 8, 0.24, 1.4, 0.83, 1);
      pot(g, 0.1, 0.16, -0.4, 0.16, 0.52);
      bulb(g, 0.7, 2.6, -0.4);
      g.hex(K.frame).surf(S.paintedMetal);
      g.box(0.05, 2.1, 0.05, -0.2, 1.2, -0.82, PY | NY | NZ);
      cloths(g, -1.2, 0.9, 2.7, -0.3, 0.35);
      g.hex(K.pipe).surf(S.bareMetal); rail(g, -1.42, 1.42, 2.72, -0.3, 0.02);
      wires(g, 3.2, 0.9);
      return [[-1.42, 0.14, -0.2, 2.25, -0.85, 1], [-0.2, 0.9, 1.42, 2.25, -0.85, 2]];
    },
  },
  {
    name: 'wc.tin', about: 'A flat with a tin awning over a half-shut roller, a tube lit under it, bars over the rest.',
    weight: 2, up: 0.15, push: [-0.2, 0.6],
    build: (g) => {
      body(g, [[-1.05, 0.9, 1.05, 2.6]]);
      g.hex(K.sheet).surf(S.corrugated, true);
      g.box(2.1, 0.75, 0.04, 0, 2.22, -0.05, NZ | PX | NX | PY);
      g.hex(K.sheetBrown).surf(S.corrugated, true);
      g.at(0, 2.95, 0, 0, 0.4); g.box(2.7, 0.03, 1.0, 0, 0, 0.48); g.pop();
      g.hex(K.steel).surf(S.bareMetal);
      for (const x of [-1.3, 1.3]) g.tube([V3(x, 2.1, 0.02), V3(x, 2.6, 0.9)], 0.018, 3);
      bars(g, -1.0, 1.0, 0.9, 1.85, 0.03, 0.17, 0.02); rail(g, -1.05, 1.05, 1.4, 0.03, 0.025);
      batten(g, 0, 2.66, 0.2, 1.1);
      acUnit(g, 1.05, 0.15);
      pot(g, -1.2, 0.02, 0.2, 0.12, 0.9);
      g.hex(K.soot).surf(S.concrete); g.box(0.5, 0.06, 0.3, -1.2, -0.01, 0.15, NZ);
      wires(g, 0.55, -0.3);
      return [[-1.05, 0.9, 1.05, 1.86, -0.16, 2]];
    },
  },
  {
    name: 'wc.scaffold', about: 'A flat behind bamboo scaffold: poles, ties, a plank, a green net over half of it.',
    weight: 2, up: 0.9, push: [0, 0.1],
    build: (g) => {
      body(g, [[-0.5, 1.0, 1.1, 2.5]]);
      g.hex(K.bamboo).surf(S.timber);
      for (const x of [-1.55, -0.5, 0.55, 1.55]) g.cyl(0.035, 0.035, H, 5, x, 0, 0.8, 'y', false);
      for (const y of [0.4, 2.1]) { g.cyl(0.03, 0.03, W, 5, -hw, y, 0.84, 'x', false); for (const x of [-1.5, 0.55]) g.cyl(0.025, 0.025, 0.82, 4, x, y + 0.04, 0, 'z', false); }
      g.tube([V3(-1.55, 0.4, 0.86), V3(1.55, 2.1, 0.86)], 0.025, 4);
      g.hex(K.timber).surf(S.timber);
      g.box(W, 0.04, 0.45, 0, 0.46, 0.55);
      g.hex(K.net).surf(S.cloth);
      g.box(1.7, 2.9, 0.012, -0.68, 2.0, 0.9, PX | NX | PY | NY);
      g.hex(K.frame).surf(S.paintedMetal);
      g.box(0.05, 1.5, 0.06, 0.3, 1.75, -0.1, PY | NY | NZ);
      acUnit(g, -1.0, 0.6);
      bulb(g, 1.3, 1.9, 0.7);
      wires(g, 3.15, 1.3);
      return [[-0.5, 1.0, 1.1, 2.5, -0.16, 2]];
    },
  },
  {
    name: 'wc.tank', about: 'A flat with a ledge on brackets: a steel tank, a blue drum, their pipes, a small window.',
    weight: 1, up: 0.05, push: [-0.2, 0.3],
    build: (g) => {
      body(g, [[-1.35, 1.55, -0.45, 2.45]]);
      g.hex(K.concDark).surf(S.concrete);
      g.box(2.0, 0.1, 0.95, 0.5, 0.45, 0.475, NZ);
      g.hex(K.steel).surf(S.bareMetal);
      for (const x of [-0.3, 1.3]) g.tube([V3(x, -0.3, 0.02), V3(x, 0.4, 0.85)], 0.03, 3);
      g.cyl(0.5, 0.5, 1.35, 9, 0.85, 0.5, 0.5, 'y', true);
      for (const y of [0.75, 1.5]) g.cyl(0.52, 0.52, 0.05, 9, 0.85, y, 0.5, 'y', false);
      g.hex(K.barrel).surf(S.paintedMetal);
      g.cyl(0.26, 0.26, 0.8, 7, -0.05, 0.5, 0.55, 'y', true);
      g.hex(K.red).surf(S.paintedMetal);
      g.tube([V3(0.85, 1.85, 0.5), V3(0.85, 2.3, 0.5), V3(0.85, 2.4, 0.08), V3(0.85, H, 0.08)], 0.04, 4);
      g.hex(K.pipe).surf(S.paintedMetal);
      g.tube([V3(1.35, 0.7, 0.5), V3(1.5, 0.7, 0.3), V3(1.5, 0, 0.08)], 0.03, 4);
      g.hex(K.steel).surf(S.bareMetal); bars(g, -1.3, -0.5, 1.55, 2.45, 0.03, 0.16, 0.02);
      wires(g, 3.1, -0.2);
      acUnit(g, -0.95, 0.5);
      pot(g, -0.6, 0.5, 0.75, 0.11, 0.3);
      return [[-1.35, 1.55, -0.45, 2.45, -0.16, 1]];
    },
  },
  {
    name: 'wc.room', about: 'A room with no front: a rail, a half curtain, the lamp inside seen from the street.',
    weight: 2, up: 0.2, push: [-0.2, 0.8],
    build: (g) => {
      body(g, [[-1.38, 0.16, 1.38, 2.8]], 0, 0.6, K.concDark);
      g.hex(K.red).surf(S.paintedMetal);
      rail(g, -1.38, 1.38, 1.05, 0.02, 0.05);
      g.hex(K.steel).surf(S.bareMetal); bars(g, -1.3, 1.3, 0.16, 1.05, 0.02, 0.26, 0.022);
      g.hex(CLOTH[1]).surf(S.cloth);
      g.box(0.9, 1.5, 0.015, -0.9, 2.05, -0.1, PX | NX | PY | NY);
      g.hex(K.timber).surf(S.timber);
      g.box(0.8, 0.05, 0.45, 0.6, 0.85, -0.3); g.box(0.05, 0.7, 0.05, 0.3, 0.5, -0.3); g.box(0.05, 0.7, 0.05, 0.9, 0.5, -0.3);
      bulb(g, 0.4, 2.55, -0.25);
      g.hex(K.sheet).surf(S.corrugated);
      g.at(0, 2.98, 0, 0, 0.3); g.box(2.9, 0.03, 0.6, 0, 0, 0.3); g.pop();
      pot(g, 1.15, 1.08, 0.02, 0.1, 0.44);
      cloths(g, -0.2, 1.3, 2.7, -0.05, 0.61);
      wires(g, 3.25, -1.2);
      return [[-1.38, 0.16, 1.38, 2.8, -0.6, 2]];
    },
  },
  {
    name: 'wc.stair', about: 'A stairwell: three narrow lit windows between concrete fins, a number painted out.',
    weight: 1, up: 0.9, push: [0, 0.3],
    build: (g) => {
      body(g, [[-1.25, 0.4, -0.55, 3.0], [-0.35, 0.4, 0.35, 3.0], [0.55, 0.4, 1.25, 3.0]]);
      g.hex(K.concDark).surf(S.concrete, true);
      for (const x of [-1.42, -0.45, 0.45, 1.42]) g.box(0.16, H, 0.22, x, H / 2, 0.11, NZ | PY | NY);
      g.hex(K.steel).surf(S.bareMetal);
      for (const x of [-0.9, 0, 0.9]) { rail(g, x - 0.35, x + 0.35, 1.25, 0.02, 0.03); rail(g, x - 0.35, x + 0.35, 2.1, 0.02, 0.03); }
      g.hex(K.red).surf(S.paintedMetal);
      g.cyl(0.04, 0.04, H, 5, 1.56, 0, 0.26, 'y', false);
      batten(g, 0, 3.2, 0.06, 0.9, true);
      return [[-1.25, 0.4, -0.55, 3.0, -0.16, 1], [-0.35, 0.4, 0.35, 3.0, -0.16, 1], [0.55, 0.4, 1.25, 3.0, -0.16, 1]];
    },
  },
  {
    name: 'wc.works', about: 'A workshop a floor or two up: a glazed front behind a folding gate, a board over it.',
    weight: 1.5, up: 0.1, push: [-0.2, 0.4],
    build: (g) => {
      body(g, [[-1.4, 0.12, 1.4, 2.6]], 0, 0.2);
      g.hex(K.steel).surf(S.bareMetal);
      bars(g, -1.38, 0.3, 0.12, 2.6, 0.03, 0.11, 0.018);
      rail(g, -1.4, 1.4, 0.2, 0.03, 0.03); rail(g, -1.4, 0.3, 1.35, 0.03, 0.03); rail(g, -1.4, 1.4, 2.55, 0.03, 0.03);
      g.hex(K.redDeep).surf(S.paintedMetal, true);
      g.box(3.0, 0.62, 0.06, 0, 3.0, 0.05, NZ);
      g.color(2.6, 3.4, 3.0).surf(S.emissive);
      g.box(1.1, 0.03, 0.03, 0.6, 2.5, -0.12);
      g.hex(K.barrel).surf(S.paintedMetal); g.cyl(0.2, 0.2, 0.6, 6, 1.1, 0.12, 0.3, 'y', true);
      g.hex(K.timber).surf(S.timber); g.box(0.5, 0.36, 0.4, 0.6, 0.3, 0.3, NY);
      return [[-1.4, 0.12, 1.4, 2.6, -0.2, 3]];
    },
  },
];

/** the far stand-ins: a closed box, one opening, one thing on it */
const FAR: ((g: Geo) => Win[])[] = [
  (g) => { body(g, [[-1.0, 1.0, 1.0, 2.5]]); g.hex(K.sheet).surf(S.corrugated); g.at(0, 2.75, 0, 0, 0.3); g.box(2.4, 0.03, 0.6, 0, 0, 0.3); g.pop(); g.hex(K.ac).surf(S.paintedMetal); g.box(0.7, 0.5, 0.3, -1.1, 0.5, 0.15, NZ); return [[-1.0, 1.0, 1.0, 2.5, -0.16, 2]]; },
  (g) => { body(g, [[-1.4, 1.1, 1.4, 2.6]], 0, 0.1, K.concDark); g.hex(K.sheetBrown).surf(S.corrugated, true); g.box(3.0, 0.9, 0.03, 0, 0.56, 0.016, NZ | PX | NX | PY | NY); g.hex(K.red).surf(S.paintedMetal); g.box(0.09, H, 0.09, -1.5, H / 2, 0.06, NZ | PY | NY); return [[-1.4, 1.1, 1.4, 2.6, -0.1, 3]]; },
  (g) => { body(g, [[0.2, 1.2, 1.3, 2.5]]); g.hex(K.steel).surf(S.paintedMetal); g.box(0.24, H, 0.2, -0.6, H / 2, 0.1, NZ | PY | NY); g.hex(K.red).surf(S.paintedMetal); g.box(0.14, H, 0.14, -1.2, H / 2, 0.07, NZ | PY | NY); g.hex(CLOTH[0]).surf(S.cloth); g.box(0.9, 0.7, 0.02, 0.7, 0.75, 0.3, PY | NY); return [[0.2, 1.2, 1.3, 2.5, -0.16, 1]]; },
  (g) => { body(g, [[-1.38, 0.16, 1.38, 2.8]], 0, 0.6, K.concDark); g.hex(K.red).surf(S.paintedMetal); g.box(2.76, 0.06, 0.05, 0, 1.05, 0.02, PX | NX | NZ); g.hex(K.leaf).surf(S.foliage); g.leaves(0.5, -0.7, 1.4, 0.1, 6, 0.4, 0.8, 0.3); return [[-1.38, 0.16, 1.38, 2.8, -0.6, 2]]; },
];

let built: { geo: Geo; wins: Win[] }[] | null = null, far: { geo: Geo; wins: Win[] }[] | null = null;
const fulls = (): { geo: Geo; wins: Win[] }[] => (built ??= KINDS.map((k) => { const g = new Geo(); return { wins: k.build(g), geo: g }; }));
const fars = (): { geo: Geo; wins: Win[] }[] => (far ??= FAR.map((f) => { const g = new Geo(); return { wins: f(g), geo: g }; }));

export function defineStack(kit: Kit): void {
  KINDS.forEach((k, i) => kit.define(k.name, { about: k.about, size: [W, H, 1.2], full: () => [{ geo: fulls()[i].geo }] }));
  kit.define('wc.far', { about: 'A flat of the stacked city seen from far: its box, its window, one thing on it.', size: [W, H, 0.6], variants: FAR.length, full: (_t, v) => [{ geo: fars()[v].geo }] });
}

export interface StackOpts {
  /** the wall's left end at its foot, seen from outside; it faces +z turned by `yaw` */
  x: number; y: number; z: number; yaw: number;
  bays: number; floors: number; seed: number;
  /** asked per flat with its place: 2 the full flat, 1 the far stand-in, 0 nothing */
  detail: (p: THREE.Vector3) => number;
  /** scale on how far flats stand out of line (1 by default; 0 a flush wall) */
  ragged?: number;
  /** the share of windows lit (two in three by default) */
  lit?: number;
  /** flats left out: a deck's mouth, a gate */
  skip?: (bay: number, floor: number) => boolean;
}

const _p = new THREE.Vector3();

/** Cover a wall with flats of the stacked city, each in or out of line. Returns how many it placed. */
export function dressStack(look: Pick<Look, 'tier'>, chunk: KitChunk, o: StackOpts): number {
  const r = rng(o.seed * 613 + 7);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw), one = new THREE.Vector3(1, 1, 1);
  const base = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), q, one);
  const at = (lx: number, ly: number, lz: number, sx = 1, sy = 1): THREE.Matrix4 => new THREE.Matrix4().multiplyMatrices(base, new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz), new THREE.Quaternion(), new THREE.Vector3(sx, sy, 1)));
  const total = KINDS.reduce((s, k) => s + k.weight, 0), ragged = o.ragged ?? 1, bias = (o.lit ?? 0.67) - 0.8;
  const below: number[] = new Array(o.bays).fill(-1), belowPush: number[] = new Array(o.bays).fill(0);
  let n = 0;
  for (let f = 0; f < o.floors; f++) {
    for (let i = 0; i < o.bays; i++) {
      // (every flat rolls the same dice whether it is drawn or not, so a wall does not change with the tier)
      const a = r(), b = r(), c = r(), d = r(), e = r(), seed = r();
      let k = below[i];
      if (k < 0 || a > KINDS[k].up) { let t = b * total; k = 0; while (k < KINDS.length - 1 && t > KINDS[k].weight) { t -= KINDS[k].weight; k++; } }
      const kind = KINDS[k], same = k === below[i];
      const push = (same && kind.up > 0.6 ? belowPush[i] : kind.push[0] + (kind.push[1] - kind.push[0]) * c) * ragged;
      below[i] = k; belowPush[i] = push;
      if (o.skip?.(i, f)) { below[i] = -1; continue; }
      const lx = (i + 0.5) * W, ly = f * H;
      const det = o.detail(_p.set(lx, ly + H / 2, 0).applyMatrix4(base));
      if (!det) continue;
      const shade = 0.72 + d * 0.46, warm = (e - 0.4) * 0.14;
      const tint: [number, number, number] = [shade * (1 + warm), shade, shade * (1 - warm)];
      const v = Math.floor(seed * FAR.length) % FAR.length;
      const { geo, wins } = det >= 2 ? fulls()[k] : fars()[v];
      // Only a few examples of each flat sit beside the phone's rooftop walk.
      // Put those in the street's existing detail mesh. The hundreds of upper
      // storeys and all panes still share their instances.
      if (det >= 2 && look.tier.name === 'phone') chunk.addGeo(geo, at(lx, ly, push), seed, tint, 'kit', true);
      else if (det >= 2) chunk.add(kind.name, at(lx, ly, push), seed, { tint });
      else chunk.add('wc.far', at(lx, ly, push), seed, { tint, variant: v });
      wins.forEach(([x0, y0, x1, y1, z, panes], j) => {
        chunk.add('pane', at(lx + (x0 + x1) / 2, ly + y0, push + z, x1 - x0, y1 - y0), (seed + j * 0.37) % 1, { data: [x1 - x0, y1 - y0, panes, bias] });
      });
      n++;
    }
  }
  return n;
}
