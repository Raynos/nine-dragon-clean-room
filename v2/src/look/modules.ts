// The kit's modules, at true scale. Sizes come from v2/src/metrics.ts where a
// metric exists (a storey is M.storeyHeight). Conventions:
//   wall pieces  origin at the bottom centre on the wall plane, x across, y up, +z out of the wall
//   street props origin on the ground at the centre
//   hung things  origin at the hook
import * as THREE from 'three/webgpu';
import { Geo, S, V3, PX, NX, PY, NY, PZ, NZ } from './geo';
import { glassQuad } from './glass';
import { signBox } from './signs';
import { MESH } from './surface';
import { rng } from './rng';
import type { Kit, Part } from './kit';
import { M } from '../metrics';
import { WINDOW_AWNING } from '../ground/window-awning';

export const BAY_W = 3.2;
export const ST = M.storeyHeight;

const T = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));

// colours, sRGB hex; Geo.hex() makes them linear
const C = {
  concrete: 0x77746d, concreteDark: 0x4c4a46, plaster: 0x99948a, frame: 0x3c4244, frameLight: 0x9aa09c,
  alu: 0xa9aeb0, steel: 0x6f7478, rustRed: 0x7a2c1c, cinnabar: 0xa32014, cinnabarDeep: 0x7c1810, gold: 0xd9a63a,
  timber: 0x6b4a30, timberDark: 0x3d2a1c, rubber: 0x151515, acCream: 0xbfbcae, tarpBlue: 0x27466b, tarpGreen: 0x2a5345,
  tarpRed: 0x6e2019, galv: 0x8f989b, stone: 0x77746c, leaf: 0x2f5a2a, pot: 0x8a4a2e, bamboo: 0xb59a5a, paper: 0xd9cfae,
};

/** A bay's wall panel with a hole, its reveal, its floor band; returns the builder. */
function bayShell(x0: number, y0: number, x1: number, y1: number, depth = 0.2): Geo {
  const g = new Geo();
  const W = BAY_W, h = W / 2;
  g.hex(C.plaster).surf(S.plaster, true);
  g.rectZ(-h, 0, x0, ST, 0, -h, 0, W, ST);
  g.rectZ(x1, 0, h, ST, 0, -h, 0, W, ST);
  if (y0 > 0.001) g.rectZ(x0, 0, x1, y0, 0, -h, 0, W, ST);
  if (y1 < ST - 0.001) g.rectZ(x0, y1, x1, ST, 0, -h, 0, W, ST);
  g.hex(C.concreteDark).surf(S.concrete);
  g.reveal(x0, y0, x1, y1, 0, -depth);
  // the floor slab's edge, proud of the wall
  g.hex(C.concrete).surf(S.concrete);
  g.box(W, 0.24, 0.07, 0, ST - 0.12, 0.035, PX | NX | NZ);
  return g;
}

/** Window frame bars round a pane, with `nm` mullions and a transom. */
function frame(g: Geo, x0: number, y0: number, x1: number, y1: number, z: number, nm: number, transom: boolean, col = C.frame): void {
  const t = 0.05, d = 0.06, skip = NZ;
  g.hex(col).surf(S.paintedMetal);
  g.box(x1 - x0, t, d, (x0 + x1) / 2, y0 + t / 2, z, skip | PX | NX);
  g.box(x1 - x0, t, d, (x0 + x1) / 2, y1 - t / 2, z, skip | PX | NX);
  g.box(t, y1 - y0, d, x0 + t / 2, (y0 + y1) / 2, z, skip | PY | NY);
  g.box(t, y1 - y0, d, x1 - t / 2, (y0 + y1) / 2, z, skip | PY | NY);
  for (let i = 1; i <= nm; i++) g.box(t * 0.8, y1 - y0, d, x0 + ((x1 - x0) * i) / (nm + 1), (y0 + y1) / 2, z, skip | PY | NY);
  if (transom) g.box(x1 - x0, t * 0.8, d, (x0 + x1) / 2, y0 + (y1 - y0) * 0.68, z, skip | PX | NX);
}

function glassPart(x0: number, y0: number, x1: number, y1: number, z: number, panes = 0, bias = 0): Part {
  return { geo: GLASS, mat: 'glass', local: T((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, 1), data: [x1 - x0, y1 - y0, panes, bias] };
}
const GLASS = glassQuad();
const SIGN = signBox();

/** The flat stand-in for a far bay: the panel and a pane with its bars drawn in the glass. */
function bayLod(x0: number, y0: number, x1: number, y1: number, panes: number, bias = 0): Part[] {
  const g = new Geo();
  g.hex(C.plaster).surf(S.plaster, true);
  g.rectZ(-BAY_W / 2, 0, BAY_W / 2, ST, 0);
  return [{ geo: g }, glassPart(x0, y0, x1, y1, 0.01, panes, bias)];
}

/** A balcony's solid parapet: 0 plaster in the wall's paint, 2 green glazed tile under a stone cap, 3 cinnabar boards with a gilt rail. */
function parapet(g: Geo, v: number): void {
  if (v === 2) g.hex(0x1f8a72).surf(S.tile); else if (v === 3) g.hex(C.cinnabar).surf(S.lacquer); else g.hex(C.plaster).surf(S.plaster, true);
  g.box(BAY_W - 0.1, 0.95, 0.1, 0, 0.16 + 0.475, 1.0, NY);
  g.box(0.1, 0.95, 0.95, -BAY_W / 2 + 0.1, 0.16 + 0.475, 0.5, NY | PZ | NZ);
  g.box(0.1, 0.95, 0.95, BAY_W / 2 - 0.1, 0.16 + 0.475, 0.5, NY | PZ | NZ);
  if (v === 2) { g.hex(0xb9b29c).surf(S.concrete); g.box(BAY_W, 0.08, 0.2, 0, 1.15, 1.0); }
  if (v === 3) { g.hex(C.gold).surf(S.gold); g.box(BAY_W - 0.04, 0.06, 0.14, 0, 1.14, 1.0); g.box(BAY_W - 0.2, 0.04, 0.02, 0, 0.42, 1.06); }
}

const LEAVES = [0x2f5a2a, 0x3d6a2c, 0x274a26, 0x4a7430];

export function registerModules(kit: Kit): void {
  // ------------------------------------------------------------------ facade bays
  kit.define('bay.window', {
    about: 'One flat: a two-pane window with sill and rain hood, a lit room behind the glass.',
    size: [BAY_W, ST, 0.4], variants: 2,
    full: (_t, v) => {
      const x0 = -0.9, x1 = 0.9, y0 = 1.0, y1 = 2.55;
      const g = bayShell(x0, y0, x1, y1);
      frame(g, x0, y0, x1, y1, -0.16, 1, true, v ? C.frameLight : C.frame);
      g.hex(C.concrete).surf(S.concrete);
      g.box(x1 - x0 + 0.24, 0.07, 0.2, 0, y0 - 0.035, 0.05, NZ);
      if (v === 0) g.box(x1 - x0 + 0.3, 0.07, 0.42, 0, y1 + 0.14, 0.2, NZ);
      return [{ geo: g }, glassPart(x0, y0, x1, y1, -0.17)];
    },
    lod: () => bayLod(-0.9, 1.0, 0.9, 2.55, 2),
  });

  kit.define('bay.wide', {
    about: 'A wide three-pane strip window, the living room of a bigger flat.',
    size: [BAY_W, ST, 0.4],
    full: () => {
      const x0 = -1.35, x1 = 1.35, y0 = 0.95, y1 = 2.6;
      const g = bayShell(x0, y0, x1, y1);
      frame(g, x0, y0, x1, y1, -0.16, 2, true);
      g.hex(C.concrete).surf(S.concrete);
      g.box(x1 - x0 + 0.2, 0.07, 0.2, 0, y0 - 0.035, 0.05, NZ);
      return [{ geo: g }, glassPart(x0, y0, x1, y1, -0.17)];
    },
    lod: () => bayLod(-1.35, 0.95, 1.35, 2.6, 3),
  });

  kit.define('bay.balcony', {
    about: 'A balcony: slab, parapet and a glazed door behind. Its rail is a grapple anchor.',
    size: [BAY_W, ST, 1.1], variants: 4, lodVariants: 4,
    anchors: [[0, 1.15, 1.05]],
    full: (_t, v) => {
      const x0 = -1.2, x1 = 1.2, y0 = 0.16, y1 = 2.5;
      const g = bayShell(x0, y0, x1, y1, 0.14);
      frame(g, x0, y0, x1, y1, -0.1, 2, true);
      // slab and parapet
      g.hex(C.concrete).surf(S.concrete);
      g.box(BAY_W - 0.1, 0.16, 1.05, 0, 0.08, 0.525, NZ);
      if (v !== 1) parapet(g, v);
      else {
        g.hex(C.cinnabarDeep).surf(S.paintedMetal);
        for (const px of [-BAY_W / 2 + 0.1, 0, BAY_W / 2 - 0.1]) g.post(0.05, 1.0, 0.05, px, 0.16, 1.0);
        g.box(BAY_W - 0.1, 0.05, 0.06, 0, 1.16, 1.0);
        g.box(0.05, 0.05, 1.0, -BAY_W / 2 + 0.1, 1.16, 0.5);
        g.box(0.05, 0.05, 1.0, BAY_W / 2 - 0.1, 1.16, 0.5);
      }
      const parts: Part[] = [{ geo: g }, glassPart(x0, y0, x1, y1, -0.11)];
      if (v === 1) {
        const m = new Geo();
        m.hex(C.cinnabarDeep).surf(MESH.bars as never);
        m.rectZ(-BAY_W / 2 + 0.1, 0.2, BAY_W / 2 - 0.1, 1.15, 1.0);
        parts.push({ geo: m, mat: 'mesh', small: true });
      }
      return parts;
    },
    // (far off it keeps its slab and its parapet: a wall of flats is known by the shelves on it)
    lod: (_t, v) => {
      const p = bayLod(-1.2, 0.16, 1.2, 2.5, 3), g = p[0].geo as Geo;
      g.hex(C.concrete).surf(S.concrete);
      g.box(BAY_W - 0.1, 0.16, 1.05, 0, 0.08, 0.525, NZ);
      if (v !== 1) parapet(g, v);
      else {
        // the iron rail, far off: its top bar, its posts and a dark sheet for the bars
        g.hex(C.cinnabarDeep).surf(S.paintedMetal);
        g.box(BAY_W - 0.1, 0.06, 0.06, 0, 1.16, 1.0);
        for (const px of [-BAY_W / 2 + 0.1, BAY_W / 2 - 0.1]) g.box(0.06, 1.0, 0.06, px, 0.66, 1.0, NY | PY);
      }
      return p;
    },
  });

  kit.define('bay.room', {
    about: 'A flat with a room built out over the street: a tin and timber box on steel brackets with its own window and roof.',
    size: [BAY_W, ST, 1.5], variants: 3,
    full: (_t, v) => {
      const d = [1.3, 1.05, 1.45][v], w = [2.7, 3.0, 2.3][v], h = [2.75, 2.6, 2.95][v], y0 = 0.3;
      const g = new Geo();
      g.hex(C.plaster).surf(S.plaster, true);
      g.rectZ(-BAY_W / 2, 0, BAY_W / 2, ST, 0);
      g.hex(C.concrete).surf(S.concrete);
      g.box(BAY_W, 0.24, 0.07, 0, ST - 0.12, 0.035, PX | NX | NZ);
      // brackets and the floor
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) { g.box(0.06, 0.08, d, sx * (w / 2 - 0.2), y0 - 0.04, d / 2, NZ); g.quad(V3(sx * (w / 2 - 0.2), y0 - 0.08, d * 0.9), V3(sx * (w / 2 - 0.2), y0 - 0.7, 0.02), V3(sx * (w / 2 - 0.2) + 0.05, y0 - 0.7, 0.02), V3(sx * (w / 2 - 0.2) + 0.05, y0 - 0.08, d * 0.9)); }
      // the box: front with a window hole, two cheeks, the underside
      const wx0 = -w * 0.3, wx1 = w * 0.3, wy0 = y0 + 1.0, wy1 = y0 + 2.1;
      const skin = v === 1 ? S.plaster : S.corrugated;
      g.hex(v === 1 ? C.plaster : C.galv).surf(skin as never, true);
      g.rectZ(-w / 2, y0, wx0, y0 + h, d, -w / 2, y0, w, h);
      g.rectZ(wx1, y0, w / 2, y0 + h, d, -w / 2, y0, w, h);
      g.rectZ(wx0, y0, wx1, wy0, d, -w / 2, y0, w, h);
      g.rectZ(wx0, wy1, wx1, y0 + h, d, -w / 2, y0, w, h);
      g.quad(V3(w / 2, y0, d), V3(w / 2, y0, 0), V3(w / 2, y0 + h, 0), V3(w / 2, y0 + h, d));
      g.quad(V3(-w / 2, y0, 0), V3(-w / 2, y0, d), V3(-w / 2, y0 + h, d), V3(-w / 2, y0 + h, 0));
      g.hex(C.concreteDark).surf(S.concrete);
      g.quad(V3(-w / 2, y0, 0), V3(w / 2, y0, 0), V3(w / 2, y0, d), V3(-w / 2, y0, d));
      g.reveal(wx0, wy0, wx1, wy1, d, d - 0.08);
      frame(g, wx0, wy0, wx1, wy1, d - 0.05, 1, false, v === 2 ? C.frameLight : C.frame);
      // its roof: a sheet sloped out, rusting
      g.hex(C.galv).surf(S.corrugated);
      g.quad(V3(-w / 2 - 0.12, y0 + h - 0.05, d + 0.25), V3(w / 2 + 0.12, y0 + h - 0.05, d + 0.25), V3(w / 2 + 0.12, y0 + h + 0.3, 0), V3(-w / 2 - 0.12, y0 + h + 0.3, 0));
      return [{ geo: g }, glassPart(wx0, wy0, wx1, wy1, d - 0.09, 0, 0.15)];
    },
    lod: () => {
      const d = 1.2, w = 2.7, h = 2.75, y0 = 0.3;
      const g = new Geo();
      g.hex(C.plaster).surf(S.plaster, true);
      g.rectZ(-BAY_W / 2, 0, BAY_W / 2, ST, 0);
      g.hex(C.galv).surf(S.corrugated, true);
      g.box(w, h, d, 0, y0 + h / 2, d / 2, NZ);
      return [{ geo: g }, glassPart(-w * 0.3, y0 + 1.0, w * 0.3, y0 + 2.1, d + 0.01, 2, 0.15)];
    },
  });

  kit.define('bay.blank', {
    about: 'A blind bay: wall, a louvred vent, the slab edge. Breaks up the window grid.',
    size: [BAY_W, ST, 0.2], variants: 2,
    full: (_t, v) => {
      const g = new Geo();
      g.hex(C.plaster).surf(S.plaster, true);
      g.rectZ(-BAY_W / 2, 0, BAY_W / 2, ST, 0);
      g.hex(C.concrete).surf(S.concrete);
      g.box(BAY_W, 0.24, 0.07, 0, ST - 0.12, 0.035, PX | NX | NZ);
      if (v === 0) {
        g.hex(C.steel).surf(S.bareMetal);
        for (let i = 0; i < 5; i++) g.box(0.6, 0.02, 0.07, 0.6, 2.2 + i * 0.09, 0.04, NZ);
        g.box(0.66, 0.5, 0.03, 0.6, 2.38, 0.015, NZ);
      } else {
        // a window bricked up and rendered over
        g.hex(C.concreteDark).surf(S.concrete);
        g.box(1.5, 1.4, 0.04, 0, 1.75, 0.02, NZ);
      }
      return [{ geo: g }];
    },
  });

  kit.define('bay.door', {
    about: 'A street door: a painted timber leaf with a fanlight over it, a stone step, a tin hood.',
    size: [BAY_W, ST, 0.5], variants: 3,
    full: (_t, v) => {
      const x0 = -0.55, x1 = 0.55, y0 = 0.0, y1 = 2.75, leaf = [0x1f5a48, 0x8a2218, 0x23466e][v];
      const g = bayShell(x0, y0, x1, y1, 0.22);
      // the leaf, set back in its reveal: two panels and a rail, a brass handle
      g.hex(leaf).surf(S.lacquer);
      g.box(x1 - x0, 2.1, 0.06, 0, 1.05, -0.17, NZ | PX | NX | NY);
      g.hex(C.timberDark).surf(S.timber);
      g.box(x1 - x0, 0.08, 0.08, 0, 2.14, -0.16, NZ | PX | NX);
      g.box(0.05, 2.1, 0.02, 0, 1.05, -0.135, NZ | NY);
      g.hex(C.gold).surf(S.gold);
      g.box(0.04, 0.16, 0.04, 0.12, 1.05, -0.12, NZ);
      // the step and the hood
      g.hex(C.stone).surf(S.stone);
      g.box(x1 - x0 + 0.5, 0.14, 0.42, 0, 0.07, 0.12, NZ | NY);
      g.hex(C.galv).surf(S.corrugated);
      g.box(x1 - x0 + 0.7, 0.05, 0.6, 0, y1 + 0.2, 0.28, NZ);
      return [{ geo: g }, glassPart(x0, 2.18, x1, y1, -0.17)];
    },
    lod: (_t, v) => {
      const g = new Geo();
      g.hex(C.plaster).surf(S.plaster, true);
      g.rectZ(-BAY_W / 2, 0, BAY_W / 2, ST, 0);
      g.hex([0x1f5a48, 0x8a2218, 0x23466e][v]).surf(S.lacquer);
      g.rectZ(-0.55, 0, 0.55, 2.1, 0.01);
      return [{ geo: g }, glassPart(-0.55, 2.18, 0.55, 2.75, 0.01, 2)];
    },
  });

  kit.define('bay.shop', {
    about: 'A ground-floor shopfront: open front with a half-raised shutter, lit inside, a band for its sign.',
    size: [BAY_W, ST, 0.5],
    lamps: [{ x: 0, y: 1.9, z: 0.9, r: 1, g: 0.8, b: 0.55, power: 9, radius: 8 }],
    full: () => {
      const x0 = -1.4, x1 = 1.4, y0 = 0.0, y1 = 2.7;
      const g = bayShell(x0, y0, x1, y1, 0.3);
      // shutter housing and a third of the shutter down
      g.hex(C.galv).surf(S.corrugated);
      g.box(x1 - x0, 0.5, 0.05, 0, y1 - 0.25, -0.1, NZ | PX | NX);
      g.hex(C.steel).surf(S.bareMetal);
      g.box(x1 - x0 + 0.1, 0.24, 0.3, 0, y1 + 0.02, -0.05, NZ);
      // step
      g.hex(C.stone).surf(S.stone);
      g.box(x1 - x0 + 0.3, 0.12, 0.4, 0, 0.06, 0.1, NZ | NY);
      // fascia
      g.hex(C.concreteDark).surf(S.plaster, true);
      g.box(BAY_W - 0.06, 0.5, 0.1, 0, 3.05, 0.05, NZ);
      return [{ geo: g }, glassPart(x0, 0.12, x1, y1 - 0.5, -0.28, 0, 0.5)];
    },
    lod: () => bayLod(-1.4, 0.1, 1.4, 2.2, 0, 0.5),
  });

  kit.define('pane', {
    about: 'A bare pane of glass with a lit room behind: scale x and y to its size and pass data [w, h, panes, lit bias].',
    size: [1, 1, 0],
    full: () => [{ geo: GLASS, mat: 'glass' }],
  });

  // ------------------------------------------------------------------ wall dressing
  kit.define('attach.ac', {
    about: 'A split air-conditioner condenser on brackets, with its drain hose.',
    size: [0.82, 0.56, 0.4], variants: 2,
    full: (_t, v) => {
      const g = new Geo();
      g.hex(v ? 0xa9a595 : C.acCream).surf(S.paintedMetal);
      g.box(0.82, 0.56, 0.3, 0, 0.28, 0.2, NZ);
      g.hex(0x1a1a1a).surf(S.rubber);
      g.cyl(0.2, 0.2, 0.012, 12, 0.14, 0.28, 0.35, 'z');
      g.hex(0x2a2c2c).surf(S.bareMetal);
      g.box(0.44, 0.02, 0.014, 0.14, 0.28, 0.366, NZ);
      g.box(0.02, 0.44, 0.014, 0.14, 0.28, 0.366, NZ);
      g.hex(C.steel).surf(S.bareMetal);
      g.box(0.04, 0.04, 0.36, -0.3, -0.02, 0.18, NZ);
      g.box(0.04, 0.04, 0.36, 0.3, -0.02, 0.18, NZ);
      g.hex(0x202020).surf(S.rubber);
      g.tube([V3(-0.36, 0.1, 0.1), V3(-0.44, -0.1, 0.05), V3(-0.45, -0.9, 0.03)], 0.012, 3);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('attach.cage', {
    about: 'A window cage: the iron box bolted over a window, with a tin roof and whatever is stored in it.',
    size: [2.1, 1.6, 0.6], variants: 3,
    full: (_t, v) => {
      const r = rng(11 + v);
      const w = 2.1, h = 1.55, d = 0.6;
      const g = new Geo();
      const col = [0x5d6466, 0x7c2a1e, 0x3f5a4a][v];
      g.hex(col).surf(S.paintedMetal);
      for (const sx of [-1, 1]) {
        g.post(0.035, h, 0.035, (sx * w) / 2, 0, d);
        g.box(0.03, 0.03, d, (sx * w) / 2, 0.015, d / 2);
        g.box(0.03, 0.03, d, (sx * w) / 2, h, d / 2);
      }
      g.box(w, 0.035, 0.035, 0, 0.018, d);
      g.box(w, 0.035, 0.035, 0, h, d);
      g.box(w, 0.03, 0.03, 0, h * 0.5, d);
      // tin roof, sloped out
      g.hex(C.galv).surf(S.corrugated);
      g.quad(V3(-w / 2 - 0.05, h + 0.02, d + 0.12), V3(w / 2 + 0.05, h + 0.02, d + 0.12), V3(w / 2 + 0.05, h + 0.2, 0), V3(-w / 2 - 0.05, h + 0.2, 0));
      // floor sheet
      g.hex(C.steel).surf(S.bareMetal);
      g.box(w, 0.02, d, 0, 0.03, d / 2, NZ);
      // what lives in it
      if (r.chance(0.8)) { g.hex(C.pot).surf(S.concrete); g.cyl(0.13, 0.16, 0.24, 8, -0.6, 0.04, 0.38); g.hex(C.leaf).surf(S.foliage); g.sphere(0.26, -0.6, 0.5, 0.38, 7, 5, 1.1); }
      if (r.chance(0.7)) { g.hex(r.pick([0x2e5fa3, 0xa33b2e, 0xb9a15a])).surf(S.paintedMetal); g.box(0.5, 0.32, 0.36, 0.4, 0.2, 0.34, NZ); }
      if (r.chance(0.5)) { g.hex(0x6f6a5a).surf(S.cloth); g.box(0.4, 0.5, 0.05, 0.1, 0.9, 0.5); }
      const m = new Geo();
      m.hex(col).surf(MESH.bars as never);
      m.rectZ(-w / 2, 0, w / 2, h, d);
      m.quad(V3(-w / 2, 0, 0), V3(-w / 2, 0, d), V3(-w / 2, h, d), V3(-w / 2, h, 0));
      m.quad(V3(w / 2, 0, d), V3(w / 2, 0, 0), V3(w / 2, h, 0), V3(w / 2, h, d));
      return [{ geo: g, small: true }, { geo: m, mat: 'mesh', small: true }];
    },
  });

  kit.define('attach.pipe', {
    about: 'A storey of downpipe with its brackets. Stack it; tint picks iron red, grey or white.',
    size: [0.12, ST, 0.2],
    full: () => {
      const g = new Geo();
      g.hex(0xd0d0d0).surf(S.paintedMetal, true);
      g.cyl(0.055, 0.055, ST, 7, 0, 0, 0.12, 'y', false);
      g.cyl(0.07, 0.07, 0.1, 7, 0, ST * 0.62, 0.12, 'y', true);
      g.hex(C.steel).surf(S.bareMetal);
      g.box(0.16, 0.03, 0.14, 0, 0.5, 0.07, NZ);
      g.box(0.16, 0.03, 0.14, 0, ST - 0.6, 0.07, NZ);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('attach.pipe.big', {
    about: 'A storey of fire main or soil stack, 0.32 m across, flanged.',
    size: [0.36, ST, 0.5],
    full: () => {
      const g = new Geo();
      g.hex(0xd0d0d0).surf(S.paintedMetal, true);
      g.cyl(0.16, 0.16, ST, 10, 0, 0, 0.26, 'y', false);
      g.cyl(0.2, 0.2, 0.07, 10, 0, 0.4, 0.26, 'y', true);
      g.cyl(0.2, 0.2, 0.07, 10, 0, ST * 0.55, 0.26, 'y', true);
      g.hex(C.steel).surf(S.bareMetal);
      g.box(0.44, 0.05, 0.3, 0, ST - 0.3, 0.15, NZ);
      return [{ geo: g }];
    },
  });

  kit.define('attach.pipe.h', {
    about: 'A bay-width run of horizontal pipe on standoffs.',
    size: [BAY_W, 0.2, 0.25],
    full: () => {
      const g = new Geo();
      g.hex(0xd0d0d0).surf(S.paintedMetal, true);
      g.cyl(0.07, 0.07, BAY_W, 7, -BAY_W / 2, 0, 0.16, 'x', false);
      g.cyl(0.09, 0.09, 0.08, 7, -0.04, 0, 0.16, 'x', true);
      g.hex(C.steel).surf(S.bareMetal);
      g.box(0.04, 0.2, 0.16, -1.0, 0, 0.08, NZ);
      g.box(0.04, 0.2, 0.16, 1.0, 0, 0.08, NZ);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('attach.cables', {
    about: 'A bay-width bundle of sagging cables with a junction box: the wiring nobody planned.',
    size: [BAY_W, 0.6, 0.15], variants: 3,
    full: (_t, v) => {
      const r = rng(31 + v * 7);
      const g = new Geo();
      const n = 4 + v;
      for (let i = 0; i < n; i++) {
        g.hex(r.pick([0x111111, 0x1a1a1a, 0x2a2a2a, 0x3a2a20])).surf(S.rubber);
        const y0 = r.range(-0.1, 0.1), sag = r.range(0.08, 0.4), z = 0.04 + r.range(0, 0.06);
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(V3(-BAY_W / 2 + t * BAY_W, y0 - sag * 4 * t * (1 - t), z)); }
        g.tube(pts, r.range(0.008, 0.02), 3);
      }
      g.hex(0x7c7f7a).surf(S.paintedMetal);
      g.box(0.26, 0.34, 0.1, r.range(-1, 1), 0.1, 0.05, NZ);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('attach.awning', {
    about: 'An awning over a window or shop: corrugated tin or striped tarpaulin on a pipe frame.',
    size: [WINDOW_AWNING.width, 0.56, WINDOW_AWNING.run], variants: 3, lodVariants: 3,
    full: (_t, v) => {
      const { width: w, run: d, drop } = WINDOW_AWNING;
      const g = new Geo();
      if (v === 0) {
        g.hex(C.galv).surf(S.corrugated);
        g.grid(1, 1, (u, t, o) => o.set(-w / 2 + u * w, -t * drop, 0.02 + t * d), w, Math.hypot(d, drop), true);
      } else {
        // tarpaulin: sags between the frame bars
        g.hex(v === 1 ? C.tarpGreen : 0xc8c2b0).surf(S.cloth, true);
        g.grid(6, 4, (u, t, o) => o.set(-w / 2 + u * w, -t * drop - Math.sin(u * Math.PI * 3) ** 2 * 0.05 * t - Math.sin(t * Math.PI) * 0.06, 0.02 + t * d), w, Math.hypot(d, drop), true);
      }
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) g.tube([V3((sx * w) / 2, -drop - .22, 0.03), V3((sx * w) / 2, -drop, d)], 0.016, 4);
      g.tube([V3(-w / 2, -drop, d), V3(w / 2, -drop, d)], 0.016, 4);
      return [{ geo: g }];
    },
  });

  kit.define('attach.laundry', {
    about: 'A bamboo pole out of a window with the washing threaded on it.',
    size: [0.9, 1.1, 2.3], variants: 4, lodVariants: 4,
    full: (_t, v) => {
      const r = rng(71 + v * 13);
      const g = new Geo();
      const L = 2.2;
      g.hex(C.bamboo).surf(S.timber);
      g.tube([V3(0, 0, 0), V3(0, 0.06, L)], 0.018, 4);
      const cols = [0xd8d4c8, 0x9fb7c9, 0xb0443a, 0x3d4f6e, 0xc9b26a, 0x6e8f6a, 0xd9d9d9, 0x8a5a7a];
      let z = 0.35;
      while (z < L - 0.2) {
        const kind = r.int(0, 2);
        const w = kind === 2 ? r.range(0.7, 0.9) : r.range(0.42, 0.56);
        const h = kind === 1 ? r.range(0.8, 1.0) : kind === 2 ? r.range(0.9, 1.2) : r.range(0.55, 0.7);
        g.hex(r.pick(cols)).surf(S.cloth);
        const zc = z, sway = r.range(-0.12, 0.12);
        // hung through the pole, facing along it: seen broadside from the street
        g.grid(2, 3, (u, t, o) => o.set((u - 0.5) * w * (kind === 1 ? 1 - t * 0.25 : 1), 0.04 - t * h, zc + sway * t * t + Math.sin(u * 3.14) * 0.03 * t), w, h, true);
        z += r.range(0.22, 0.45);
      }
      return [{ geo: g, small: true }];
    },
  });

  kit.define('spill', {
    about: 'Green over a balcony\'s edge, or bougainvillea: a clump on the parapet and a fall of it down the front. Origin on the parapet top, at its outer face.',
    size: [1.6, 1.4, 0.6], variants: 2, lodVariants: 2,
    full: (_t, v) => {
      const r = rng(907 + v * 31), g = new Geo();
      for (let i = 0; i < 3; i++) g.hex(r.pick(LEAVES)).surf(S.foliage).blob(r.range(0.26, 0.38), r.range(-0.6, 0.6), r.range(0.02, 0.2), r.range(-0.2, 0.0), 6, 4, 0.8, 0.22, r());
      // what falls: leaf, or the flower itself in its paper colours
      for (let i = 0; i < (v ? 4 : 3); i++) {
        g.hex(v ? r.pick([0xc2186a, 0xd0307e, 0xb01060]) : r.pick(LEAVES)).surf(S.foliage);
        const x = r.range(-0.7, 0.7), y = r.range(-0.75, -0.15), z = r.range(0.06, 0.2), rad = r.range(0.22, 0.34), sd = r();
        g.blob(rad * 0.8, x, y, z, 6, 4, v ? 1.0 : 1.5, 0.25, sd).leaves(rad, x, y, z, 6, 0.3, v ? 1.0 : 1.5, sd, 3);
      }
      g.hex(LEAVES[1]).leaves(0.5, 0, 0.12, -0.08, 8, 0.34, 0.7, 0.3 + v, 3);
      return [{ geo: g, small: true }];
    },
    lod: (_t, v) => {
      const r = rng(907 + v * 31), g = new Geo();
      const cx = r.range(-0.3, 0.3);
      g.hex(LEAVES[0]).surf(S.foliage).blob(0.42, cx, 0.1, -0.1, 5, 3, 0.8, 0.2, r());
      // (what falls is leaves, not a lump: from near, a lump of four sides is a green crystal)
      g.hex(LEAVES[1]).leaves(0.34, cx, 0.1, -0.06, 5, 0.3, 0.8, 0.3 + v, 2);
      g.hex(v ? 0xc2186a : LEAVES[2]).leaves(0.26, cx + r.range(-0.1, 0.1), -0.3, 0.12, 5, 0.3, v ? 1.2 : 1.6, 0.6 + v, 2);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('shutters', {
    about: 'A pair of louvred shutters folded back beside a window, in the paint its tint gives. Origin as a bay\'s.',
    size: [BAY_W, ST, 0.1],
    full: () => {
      const g = new Geo();
      g.hex(0xd8d6cc).surf(S.timber, true);
      for (const sx of [-1, 1]) {
        g.box(0.44, 1.55, 0.05, sx * 1.14, 1.775, 0.035, NZ);
        // the rail across each leaf
        g.box(0.46, 0.07, 0.07, sx * 1.14, 1.775, 0.04, NZ);
      }
      return [{ geo: g, small: true }];
    },
  });

  kit.define('flowerbox', {
    about: 'A window box in flower under a sill. Origin as a bay\'s.',
    size: [1.6, 0.6, 0.3], variants: 2, lodVariants: 2,
    full: (_t, v) => {
      const r = rng(1201 + v * 7), g = new Geo();
      g.hex(C.pot).surf(S.concrete).box(1.5, 0.2, 0.24, 0, 0.86, 0.2, NY | NZ);
      for (let i = 0; i < 5; i++) {
        g.hex(i % 2 ? r.pick(LEAVES) : v ? r.pick([0xd9861a, 0xe0b020]) : r.pick([0xc2222a, 0xd04a6a])).surf(S.foliage);
        g.blob(r.range(0.13, 0.2), -0.6 + i * 0.3 + r.range(-0.05, 0.05), 1.0 + r.range(0, 0.08), 0.22, 5, 3, 0.85, 0.2, r());
      }
      return [{ geo: g, small: true }];
    },
    lod: (_t, v) => {
      const g = new Geo();
      g.hex(C.pot).surf(S.concrete).box(1.5, 0.2, 0.24, 0, 0.86, 0.2, NY | NZ);
      g.hex(v ? 0xd9861a : 0xc2222a).surf(S.foliage).box(1.4, 0.2, 0.22, 0, 1.06, 0.2, NY | NZ);
      return [{ geo: g, small: true }];
    },
  });

  // ------------------------------------------------------------------ signs
  kit.define('sign', {
    about: 'A sign board: a unit box scaled to the board. Place through Look.sign(), which finds the words in the atlas and adds the lamp.',
    size: [1, 1, 0.12],
    full: () => [{ geo: SIGN, mat: 'sign' }],
  });

  kit.define('sign.bracket', {
    about: 'The iron arm a blade sign hangs from.',
    size: [1.2, 0.5, 0.1],
    full: () => {
      const g = new Geo();
      g.hex(0x2c2c2c).surf(S.paintedMetal);
      g.box(1.3, 0.05, 0.05, 0.65, 0, 0);
      g.tube([V3(0, -0.5, 0), V3(1.1, -0.03, 0)], 0.015, 4);
      g.box(0.04, 0.6, 0.12, 0.02, -0.25, 0);
      return [{ geo: g, small: true }];
    },
  });

  // ------------------------------------------------------------------ lights
  kit.define('lantern', {
    about: 'A red paper lantern, 0.5 m, gold caps and a tassel. Hangs from its origin. Carries a lamp.',
    size: [0.5, 0.95, 0.5],
    lamps: [{ x: 0, y: -0.42, z: 0, r: 1, g: 0.2, b: 0.07, power: 7, radius: 7, flicker: 1 }],
    full: () => {
      const g = new Geo();
      g.hex(0x101010).surf(S.rubber);
      g.box(0.01, 0.2, 0.01, 0, -0.1, 0);
      g.color(2.9, 0.2, 0.06).surf(S.emissive);
      g.sphere(0.21, 0, -0.42, 0, 12, 8, 0.86);
      g.hex(C.gold).surf(S.gold);
      g.cyl(0.11, 0.09, 0.05, 10, 0, -0.23, 0);
      g.cyl(0.09, 0.11, 0.05, 10, 0, -0.66, 0);
      g.hex(0xb01a12).surf(S.cloth);
      g.box(0.03, 0.26, 0.03, 0, -0.8, 0);
      return [{ geo: g }];
    },
  });

  kit.define('bulb', {
    about: 'A bare bulb under a tin shade on its flex. Carries a warm lamp.',
    size: [0.3, 0.5, 0.3],
    lamps: [{ x: 0, y: -0.48, z: 0, r: 1, g: 0.72, b: 0.42, power: 11, radius: 7.5 }],
    full: () => {
      const g = new Geo();
      g.hex(0x101010).surf(S.rubber);
      g.box(0.012, 0.3, 0.012, 0, -0.15, 0);
      g.hex(0x55584f).surf(S.paintedMetal);
      g.cyl(0.16, 0.035, 0.1, 10, 0, -0.4, 0, 'y', false);
      g.color(7, 4.6, 2.2).surf(S.emissive);
      g.sphere(0.045, 0, -0.45, 0, 6, 4);
      return [{ geo: g }];
    },
  });

  kit.define('tube.light', {
    about: 'A bare fluorescent batten, 1.2 m, cold white. Carries a lamp.',
    size: [1.2, 0.08, 0.08],
    lamps: [{ x: 0, y: -0.1, z: 0, r: 0.72, g: 1, b: 0.9, power: 9, radius: 7 }],
    full: () => {
      const g = new Geo();
      g.hex(0x8a8d88).surf(S.paintedMetal);
      g.box(1.25, 0.04, 0.07, 0, 0, 0);
      g.color(2.6, 3.6, 3.2).surf(S.emissive);
      g.cyl(0.018, 0.018, 1.16, 5, -0.58, -0.04, 0, 'x', false);
      return [{ geo: g }];
    },
  });

  // ------------------------------------------------------------------ street
  kit.define('railing', {
    about: 'Two metres of edge railing: cinnabar posts and rails, chain-link between. Post at its left end.',
    size: [2, 1.15, 0.1],
    anchors: [[0, 1.15, 0]],
    full: () => {
      const g = new Geo();
      g.hex(0x5e130c).surf(S.paintedMetal);
      g.post(0.09, 1.15, 0.09, -1, 0, 0);
      g.box(2, 0.05, 0.05, 0, 0.14, 0, PX | NX);
      g.box(2, 0.05, 0.05, 0, 0.62, 0, PX | NX);
      g.cyl(0.04, 0.04, 2, 7, -1, 1.12, 0, 'x', false);
      const m = new Geo();
      m.hex(0x4a4f4c).surf(MESH.chain as never);
      m.rectZ(-0.95, 0.16, 1, 1.08, 0);
      return [{ geo: g }, { geo: m, mat: 'mesh', small: true }];
    },
  });

  kit.define('railing.post', {
    about: 'The closing post of a railing run.',
    size: [0.1, 1.15, 0.1],
    full: () => {
      const g = new Geo();
      g.hex(0x5e130c).surf(S.paintedMetal);
      g.post(0.09, 1.15, 0.09, 0, 0, 0);
      return [{ geo: g }];
    },
  });

  kit.define('railing.lamp', {
    about: 'A caged lamp that stands on a railing post. Carries a warm lamp.',
    size: [0.3, 0.45, 0.3],
    lamps: [{ x: 0, y: 0.5, z: 0, r: 1, g: 0.62, b: 0.3, power: 8, radius: 8 }],
    full: () => {
      const g = new Geo();
      g.hex(0x4a3a22).surf(S.bareMetal);
      g.box(0.26, 0.04, 0.26, 0, 0.02, 0);
      g.box(0.3, 0.04, 0.3, 0, 0.4, 0);
      g.cyl(0.1, 0.02, 0.07, 6, 0, 0.42, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.post(0.022, 0.36, 0.022, sx * 0.11, 0.04, sz * 0.11);
      for (const sx of [-1, 1]) { g.box(0.012, 0.36, 0.012, sx * 0.11, 0.22, 0); g.box(0.012, 0.36, 0.012, 0, 0.22, sx * 0.11); }
      g.color(3.6, 2.0, 0.75).surf(S.emissive);
      g.box(0.17, 0.3, 0.17, 0, 0.21, 0);
      return [{ geo: g }];
    },
  });

  kit.define('stairs', {
    about: 'A flight rising one storey: twenty stone steps between concrete strings, pipe handrails. Origin at the foot, climbing +z.',
    size: [2.4, ST, 5.6],
    full: () => {
      const g = new Geo();
      const n = 20, rise = ST / n, run = 0.28, w = 2.4;
      g.hex(C.stone).surf(S.stone);
      for (let i = 0; i < n; i++) g.box(w, rise, run, 0, rise * (i + 0.5), run * (i + 0.5), NY | NZ | PX | NX);
      g.hex(C.concrete).surf(S.concrete);
      for (const sx of [-1, 1]) {
        const x = sx * (w / 2 + 0.08);
        g.quadF(V3(x + sx * 0.08, -0.3, 0), V3(x + sx * 0.08, ST - 0.3, n * run), V3(x + sx * 0.08, ST + 0.25, n * run), V3(x + sx * 0.08, 0.25, 0), [0, 0], [6.6, 0], [6.6, 0.55], [0, 0.55], 6.6, 0.55);
        g.quadF(V3(x - sx * 0.08, 0.25, 0), V3(x - sx * 0.08, ST + 0.25, n * run), V3(x - sx * 0.08, ST - 0.3, n * run), V3(x - sx * 0.08, -0.3, 0), [0, 0.55], [6.6, 0.55], [6.6, 0], [0, 0], 6.6, 0.55);
        g.quad(V3(x - 0.08, 0.25, 0), V3(x + 0.08, 0.25, 0), V3(x + 0.08, ST + 0.25, n * run), V3(x - 0.08, ST + 0.25, n * run));
        g.hex(C.cinnabarDeep).surf(S.paintedMetal);
        g.tube([V3(x, 1.2, 0), V3(x, ST + 1.2, n * run)], 0.03, 5);
        for (const t of [0, 0.5, 1]) g.post(0.04, 0.95, 0.04, x, 0.25 + t * ST, t * n * run);
        g.hex(C.concrete).surf(S.concrete);
      }
      return [{ geo: g }];
    },
  });

  kit.define('tank', {
    about: 'A rooftop water tank on a steel frame, with its lid, hoops, ladder and feed pipe.',
    size: [2.4, 4.2, 2.4], variants: 2,
    full: (_t, v) => {
      const g = new Geo();
      const r = 1.1, h = 2.3, leg = 1.2;
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.post(0.1, leg, 0.1, sx * 0.8, 0, sz * 0.8);
      g.box(2.0, 0.1, 0.1, 0, leg - 0.05, 0.8); g.box(2.0, 0.1, 0.1, 0, leg - 0.05, -0.8);
      g.box(0.1, 0.1, 1.7, 0.8, leg - 0.05, 0); g.box(0.1, 0.1, 1.7, -0.8, leg - 0.05, 0);
      g.tube([V3(-0.8, 0.1, 0.8), V3(0.8, leg - 0.1, 0.8)], 0.025, 4);
      g.hex(v ? 0x8a3a24 : C.galv).surf(v ? S.paintedMetal : S.bareMetal);
      g.cyl(r, r, h, 18, 0, leg, 0, 'y', false);
      g.cyl(r + 0.02, 0.12, 0.5, 18, 0, leg + h, 0, 'y', false);
      g.cyl(r + 0.01, r + 0.01, 0.02, 18, 0, leg, 0, 'y', true);
      g.hex(0x4c4c48).surf(S.bareMetal);
      for (const t of [0.15, 0.5, 0.85]) g.cyl(r + 0.025, r + 0.025, 0.07, 18, 0, leg + h * t, 0, 'y', false);
      for (const sx of [-0.18, 0.18]) g.box(0.03, h + leg, 0.03, sx, (h + leg) / 2, r + 0.06);
      for (let i = 0; i < 9; i++) g.box(0.36, 0.025, 0.025, 0, 0.3 + i * 0.36, r + 0.06);
      g.hex(0xd0d0d0).surf(S.paintedMetal, true);
      g.tube([V3(0.5, leg + h + 0.2, 0), V3(1.3, leg + h + 0.25, 0), V3(1.35, 0, 0)], 0.05, 6);
      return [{ geo: g }];
    },
  });

  // ------------------------------------------------------------------ market
  kit.define('stall', {
    about: 'A market stall, 3 by 2.2 m: pipe frame, sagging tarpaulin, counter, pots and crates, two bulbs. Front faces +z. Steam rises from the pot.',
    size: [3.0, 2.9, 2.6], variants: 3, lodVariants: 3,
    lamps: [
      { x: -0.8, y: 2.05, z: 0.75, r: 1, g: 0.68, b: 0.36, power: 7, radius: 7 },
      { x: 0.8, y: 2.05, z: 0.75, r: 1, g: 0.68, b: 0.36, power: 7, radius: 7 },
    ],
    steam: [[-0.7, 1.15, 0.45, 0.9]],
    full: (_t, v) => {
      const r = rng(101 + v * 17);
      const g = new Geo();
      const w = 3.0, d = 2.2, hf = 2.45, hb = 2.85;
      // frame
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) {
        g.cyl(0.028, 0.028, hf, 6, (sx * w) / 2, 0, d / 2, 'y', false);
        g.cyl(0.028, 0.028, hb, 6, (sx * w) / 2, 0, -d / 2, 'y', false);
        g.tube([V3((sx * w) / 2, hb, -d / 2), V3((sx * w) / 2, hf, d / 2)], 0.022, 5);
      }
      g.tube([V3(-w / 2, hf, d / 2), V3(w / 2, hf, d / 2)], 0.022, 5);
      g.tube([V3(-w / 2, hb, -d / 2), V3(w / 2, hb, -d / 2)], 0.022, 5);
      // tarpaulin: overhangs the front, sags between the bars, a ragged lip
      g.hex([C.tarpBlue, C.tarpRed, C.tarpGreen][v]).surf(S.cloth, true);
      const ov = 0.7;
      g.grid(8, 6, (u, t, o) => {
        const z = -d / 2 - 0.15 + t * (d + 0.15 + ov);
        const base = hb + (hf - hb) * Math.min(1, (z + d / 2) / d) - Math.max(0, z - d / 2) * 0.45;
        const sag = Math.sin(u * Math.PI) * Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.16 + Math.sin(u * 17 + t * 9) * 0.015;
        o.set(-w / 2 - 0.12 + u * (w + 0.24), base - sag + 0.04, z);
      }, w + 0.24, d + ov + 0.15, true);
      // counter
      g.hex(C.timber).surf(S.timber);
      g.box(w - 0.3, 0.05, 0.8, 0, 0.88, 0.55);
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) for (const sz of [0.2, 0.9]) g.post(0.035, 0.86, 0.035, sx * (w / 2 - 0.25), 0, sz);
      g.hex(0x5c6062).surf(S.corrugated);
      g.rectZ(-w / 2 + 0.2, 0.05, w / 2 - 0.2, 0.84, 0.92);
      // back shelf and a board behind
      g.hex(C.timberDark).surf(S.timber);
      g.box(w - 0.2, 0.04, 0.4, 0, 1.3, -d / 2 + 0.3);
      g.box(w - 0.1, 1.5, 0.03, 0, 1.2, -d / 2 + 0.05);
      // the big pot and the steamers
      g.hex(0x8d9194).surf(S.bareMetal);
      g.cyl(0.26, 0.3, 0.3, 12, -0.7, 0.905, 0.45, 'y', true);
      g.hex(C.bamboo).surf(S.timber);
      for (let i = 0; i < 3; i++) g.cyl(0.24, 0.24, 0.1, 12, 0.1, 0.905 + i * 0.105, 0.5, 'y', true);
      if (v === 2) {
        // roast meats on a rail
        g.hex(C.steel).surf(S.bareMetal);
        g.tube([V3(-w / 2 + 0.2, 2.0, 0.95), V3(w / 2 - 0.2, 2.0, 0.95)], 0.012, 4);
        for (let i = 0; i < 6; i++) {
          g.hex(r.pick([0x7a2e12, 0x8f3a14, 0x6a2410])).surf(S.lacquer);
          g.sphere(0.11, -0.3 + i * 0.26, 1.72, 0.95, 7, 5, 2.0, 1, 0.7);
        }
      } else {
        // bowls, jars
        for (let i = 0; i < 6; i++) { g.hex(r.pick([0xd8d4c8, 0x9a4a3a, 0x3a5f8a])).surf(S.tile); g.cyl(0.07, 0.1, 0.07, 8, 0.6 + (i % 3) * 0.24, 0.905, 0.3 + Math.floor(i / 3) * 0.26, 'y', true); }
        for (let i = 0; i < 5; i++) { g.hex(r.pick([0x6a4a2a, 0x8a2a1a, 0x4a5a3a])).surf(S.tile); g.cyl(0.07, 0.06, 0.2, 7, -1.1 + i * 0.5, 1.32, -d / 2 + 0.3, 'y', true); }
      }
      // food: dumplings in the top steamer, a tray of greens, a pile of fruit, a wok on its ring of fire
      g.hex(0xe9e2d0).surf(S.paper);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; g.sphere(0.05, 0.1 + Math.cos(a) * 0.14, 1.24, 0.5 + Math.sin(a) * 0.14, 5, 4, 0.8); }
      g.hex(0x8f989b).surf(S.bareMetal);
      g.box(0.6, 0.04, 0.4, 0.85, 0.925, 0.75);
      for (let i = 0; i < 10; i++) { g.hex(r.pick([0x3f7a2c, 0x5a8f2e, 0x2f5a2a])).surf(S.foliage); g.sphere(0.07, 0.62 + (i % 5) * 0.115, 0.99, 0.66 + Math.floor(i / 5) * 0.17, 5, 4, 0.7, 1.4); }
      for (let i = 0; i < 9; i++) { g.hex(r.pick([0xe07a16, 0xc8321e, 0xd9b12e])).surf(S.paintedMetal); g.sphere(0.065, -0.15 + (i % 3) * 0.13 + (i > 5 ? 0.06 : 0), 0.97 + (i > 5 ? 0.1 : 0), 0.82 + Math.floor((i % 6) / 3) * 0.13, 6, 4); }
      g.hex(0x1a1a1c).surf(S.bareMetal);
      g.lathe([[0.02, 0.95], [0.2, 0.98], [0.3, 1.08], [0.31, 1.1]], 10, -1.15, 0, 0.5);
      g.color(4.5, 1.3, 0.25).surf(S.emissive);
      g.cyl(0.14, 0.14, 0.02, 8, -1.15, 0.93, 0.5);
      // crates under and beside
      for (let i = 0; i < 4; i++) {
        g.hex(r.pick([0x2a5f9f, 0xa3352a, 0x3d7a4f, 0xb8962e])).surf(S.paintedMetal);
        g.box(0.56, 0.3, 0.38, -1.0 + i * 0.65, 0.15 + (i === 1 ? 0.3 : 0), 0.2 + r.range(-0.05, 0.1));
      }
      return [{ geo: g }];
    },
    // the phone's stall, and a far one: the same frame, cloth, counter and wares in a tenth of the triangles
    lod: (_t, v) => {
      const r = rng(101 + v * 17), g = new Geo();
      const w = 3.0, d = 2.2, hf = 2.45, hb = 2.85, ov = 0.7;
      g.hex(C.steel).surf(S.bareMetal);
      for (const sx of [-1, 1]) { g.box(0.05, hf, 0.05, (sx * w) / 2, hf / 2, d / 2, PY | NY); g.box(0.05, hb, 0.05, (sx * w) / 2, hb / 2, -d / 2, PY | NY); }
      g.hex([C.tarpBlue, C.tarpRed, C.tarpGreen][v]).surf(S.cloth, true);
      g.grid(4, 3, (u, t, o) => {
        const z = -d / 2 - 0.15 + t * (d + 0.15 + ov);
        const base = hb + (hf - hb) * Math.min(1, (z + d / 2) / d) - Math.max(0, z - d / 2) * 0.45;
        o.set(-w / 2 - 0.12 + u * (w + 0.24), base - Math.sin(u * Math.PI) * Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.16 + 0.04, z);
      }, w + 0.24, d + ov + 0.15, true);
      g.hex(C.timber).surf(S.timber).box(w - 0.3, 0.05, 0.8, 0, 0.88, 0.55, NY);
      g.hex(0x5c6062).surf(S.corrugated).rectZ(-w / 2 + 0.2, 0.05, w / 2 - 0.2, 0.84, 0.92);
      g.hex(C.timberDark).surf(S.timber).box(w - 0.1, 1.5, 0.03, 0, 1.2, -d / 2 + 0.05, NZ);
      g.box(w - 0.2, 0.04, 0.4, 0, 1.3, -d / 2 + 0.3, NY);
      g.hex(0x8d9194).surf(S.bareMetal).cyl(0.26, 0.3, 0.3, 6, -0.7, 0.905, 0.45, 'y', true);
      g.hex(C.bamboo).surf(S.timber).cyl(0.24, 0.24, 0.3, 7, 0.1, 0.905, 0.5, 'y', true);
      // wares: a heap of fruit, a tray of greens, jars on the shelf
      g.hex(r.pick([0xe07a16, 0xc8321e, 0xd9b12e])).surf(S.paintedMetal).blob(0.2, -0.1, 0.99, 0.86, 5, 3, 0.6, 0.2, r());
      g.hex(0x4f8a2c).surf(S.foliage).box(0.56, 0.1, 0.36, 0.85, 0.98, 0.75, NY);
      for (let i = 0; i < 3; i++) g.hex(r.pick([0x6a4a2a, 0x8a2a1a, 0x4a5a3a])).surf(S.tile).box(0.14, 0.2, 0.14, -0.9 + i * 0.8, 1.42, -d / 2 + 0.3, NY);
      for (let i = 0; i < 3; i++) g.hex(r.pick([0x2a5f9f, 0xa3352a, 0x3d7a4f, 0xb8962e])).surf(S.paintedMetal).box(0.56, 0.3, 0.38, -1.0 + i * 0.75, 0.15, 0.25, NY);
      return [{ geo: g }];
    },
  });

  kit.define('stool', {
    about: 'A plastic stool.',
    size: [0.34, 0.46, 0.34],
    full: () => {
      const g = new Geo();
      g.hex(0xb02a1e).surf(S.paintedMetal, true);
      g.cyl(0.15, 0.13, 0.44, 8, 0, 0, 0, 'y', false);
      g.cyl(0.155, 0.155, 0.03, 8, 0, 0.43, 0, 'y', true);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('crate', {
    about: 'A plastic crate; tint picks its colour. Stack them.',
    size: [0.6, 0.32, 0.4],
    full: () => {
      const g = new Geo();
      g.hex(0xd0d0d0).surf(S.paintedMetal, true);
      g.box(0.6, 0.32, 0.4, 0, 0.16, 0, NY);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('planter', {
    about: 'A potted shrub, the green that climbs every balcony.',
    size: [0.7, 1.1, 0.7], variants: 2,
    full: (_t, v) => {
      const r = rng(211 + v);
      const g = new Geo();
      g.hex(C.pot).surf(S.concrete);
      g.cyl(0.2, 0.26, 0.36, 9, 0, 0, 0, 'y', false);
      g.hex(C.leaf).surf(S.foliage);
      g.hex(0x1a3418).blob(0.31, 0, 0.72, 0, 8, 5, 1.15, 0.2, 0.31 + v);
      g.hex(C.leaf).leaves(0.25, r.range(-0.04, 0.04), 0.74, 0, 18, 0.26, 1.2, 0.17 + v * 0.4, 3);
      return [{ geo: g, small: true }];
    },
    // seen from the street below: the pot, a dark heart and a dozen leaves
    lod: (_t, v) => {
      const g = new Geo();
      g.hex(C.pot).surf(S.concrete);
      g.cyl(0.2, 0.26, 0.36, 5, 0, 0, 0, 'y', false);
      g.hex(C.leaf).surf(S.foliage);
      g.hex(0x1a3418).blob(0.3, 0, 0.72, 0, 5, 3, 1.15, 0.2, 0.31 + v);
      g.hex(C.leaf).leaves(0.24, v ? 0.04 : -0.04, 0.74, 0, 9, 0.26, 1.2, 0.17 + v * 0.4, 2);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('umbrella', {
    about: 'An oil-paper umbrella left open to dry.',
    size: [1.1, 0.9, 1.1],
    full: () => {
      const g = new Geo();
      g.hex(0xb8892e).surf(S.cloth, true);
      g.cyl(0.55, 0.02, 0.2, 12, 0, 0.7, 0, 'y', false);
      g.hex(C.timberDark).surf(S.timber);
      g.cyl(0.012, 0.012, 0.9, 4, 0, 0, 0, 'y', false);
      return [{ geo: g, small: true }];
    },
  });

  // ------------------------------------------------------------------ what grows on a block
  kit.define('escape', {
    about: 'One storey of outside stair: a steel landing with a rail and a steep flight to the next. Stack it; variants mirror.',
    size: [3.0, ST, 1.15], variants: 2,
    full: (_t, v) => {
      const sx = v ? -1 : 1;
      const g = new Geo();
      g.hex(0x3b3f40).surf(S.bareMetal);
      g.box(3.0, 0.04, 1.05, 0, 0, 0.58);
      for (const x of [-1.42, 1.42]) g.tube([V3(x, -0.02, 1.05), V3(x, -0.85, 0.04)], 0.025, 4);
      g.hex(0x4a1c12).surf(S.paintedMetal);
      for (const x of [-1.46, 0, 1.46]) g.post(0.04, 1.02, 0.04, x, 0.02, 1.08);
      g.box(3.0, 0.04, 0.04, 0, 1.02, 1.08); g.box(3.0, 0.03, 0.03, 0, 0.55, 1.08);
      g.box(0.04, 0.04, 1.0, -1.46, 1.02, 0.58); g.box(0.04, 0.04, 1.0, 1.46, 1.02, 0.58);
      // the flight up to the next landing
      g.hex(0x3b3f40).surf(S.bareMetal);
      for (const z of [0.56, 1.0]) g.tube([V3(-1.1 * sx, 0.02, z), V3(1.1 * sx, ST, z)], 0.028, 4);
      for (let i = 1; i < 13; i++) { const t = i / 13; g.box(0.22, 0.025, 0.44, (-1.1 + 2.2 * t) * sx, ST * t, 0.78); }
      g.hex(0x4a1c12).surf(S.paintedMetal);
      g.tube([V3(-1.1 * sx, 0.95, 1.02), V3(1.1 * sx, ST + 0.95, 1.02)], 0.02, 4);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('roof.shed', {
    about: 'A tin shed on a roof or terrace: a room nobody approved, with a door and a sloped sheet roof.',
    size: [2.6, 2.4, 2.2], variants: 3,
    full: (_t, v) => {
      const w = [2.6, 3.2, 2.0][v], d = [2.2, 1.8, 2.4][v], h = [2.1, 2.3, 1.9][v];
      const g = new Geo();
      g.hex([C.galv, 0x6f7f86, 0x8a6a4a][v]).surf(S.corrugated, true);
      g.box(w, h, d, 0, h / 2, 0, NY);
      g.hex(C.galv).surf(S.corrugated);
      g.quad(V3(-w / 2 - 0.15, h + 0.02, d / 2 + 0.3), V3(w / 2 + 0.15, h + 0.02, d / 2 + 0.3), V3(w / 2 + 0.15, h + 0.4, -d / 2 - 0.1), V3(-w / 2 - 0.15, h + 0.4, -d / 2 - 0.1));
      g.hex(0x2a2f30).surf(S.paintedMetal);
      g.box(0.8, 1.8, 0.04, -w * 0.2, 0.9, d / 2 + 0.01);
      g.hex(0x7a2c1c).surf(S.paintedMetal);
      g.cyl(0.3, 0.3, 0.7, 10, w * 0.28, 0.35, d / 2 + 0.4);
      return [{ geo: g }];
    },
  });

  kit.define('roof.mast', {
    about: 'An aerial mast with crossbars and a red lamp on top.',
    size: [1.6, 4.4, 0.2], variants: 2,
    full: (_t, v) => {
      const g = new Geo();
      const h = v ? 5.2 : 3.6;
      g.hex(0x5a5f60).surf(S.bareMetal);
      g.cyl(0.03, 0.02, h, 5, 0, 0, 0, 'y', false);
      for (let i = 0; i < 4; i++) g.box(1.4 - i * 0.25, 0.02, 0.02, 0, h * 0.5 + i * 0.4, 0);
      for (const sx of [-1, 1]) g.tube([V3(0, h * 0.8, 0), V3(sx * 1.2, 0, 0.6)], 0.006, 3);
      g.color(4, 0.25, 0.15).surf(S.emissive);
      g.sphere(0.05, 0, h + 0.04, 0, 5, 4);
      return [{ geo: g, small: true }];
    },
  });

  kit.define('vine', {
    about: 'Green hanging over an edge: a clump on the lip and trails down the wall below. Origin on the lip.',
    size: [2.0, 3.5, 0.5], variants: 3,
    full: (_t, v) => {
      const r = rng(601 + v * 13);
      const g = new Geo();
      g.hex(C.leaf).surf(S.foliage);
      for (let i = 0; i < 4; i++) g.sphere(r.range(0.25, 0.42), r.range(-0.8, 0.8), r.range(0.05, 0.3), r.range(-0.1, 0.2), 7, 5, r.range(0.7, 1.0));
      for (let i = 0; i < 7; i++) {
        const x = r.range(-0.95, 0.95), w = r.range(0.12, 0.3), len = r.range(0.8, 3.4), z = r.range(0.05, 0.14);
        g.hex(r.pick([0x2f5a2a, 0x274a26, 0x3d6a2c])).surf(S.foliage);
        g.quad(V3(x - w, -len, z), V3(x + w * 0.4, -len - 0.2, z), V3(x + w, 0.1, z + 0.05), V3(x - w, 0.1, z + 0.05));
      }
      return [{ geo: g, small: true }];
    },
  });

  kit.define('lamp.post', {
    about: 'A cast-iron street lamp, 4.4 m, two caged lanterns on a cross arm. Carries a warm lamp that pools on the paving.',
    size: [1.1, 4.5, 0.4],
    lamps: [{ x: 0, y: 3.9, z: 0, r: 1, g: 0.66, b: 0.34, power: 26, radius: 11 }],
    full: () => {
      const g = new Geo();
      g.hex(0x1f2a26).surf(S.paintedMetal);
      g.cyl(0.16, 0.1, 0.5, 8, 0, 0, 0, 'y', false);
      g.cyl(0.06, 0.045, 3.8, 7, 0, 0.5, 0, 'y', false);
      g.box(1.0, 0.05, 0.05, 0, 4.25, 0);
      g.tube([V3(-0.3, 3.7, 0), V3(-0.1, 4.2, 0)], 0.015, 4); g.tube([V3(0.3, 3.7, 0), V3(0.1, 4.2, 0)], 0.015, 4);
      for (const sx of [-0.45, 0.45]) {
        g.hex(0x1f2a26).surf(S.paintedMetal);
        g.cyl(0.02, 0.16, 0.1, 6, sx, 4.12, 0, 'y', false);
        g.box(0.2, 0.03, 0.2, sx, 3.72, 0);
        g.color(5.2, 3.0, 1.2).surf(S.emissive);
        g.box(0.15, 0.3, 0.15, sx, 3.9, 0);
      }
      return [{ geo: g }];
    },
  });

  // the grapple anchor's mark: the one cold white-jade in the city, used nowhere else
  kit.define('anchor.mark', {
    about: 'A grapple anchor ring. White-jade is reserved for it.',
    size: [0.3, 0.3, 0.1],
    full: () => {
      const g = new Geo();
      g.color(1.6, 3.2, 2.7).surf(S.emissive);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push(V3(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0)); }
      g.tube(pts, 0.018, 5);
      return [{ geo: g, small: true }];
    },
  });
}

void PY; void PZ;
