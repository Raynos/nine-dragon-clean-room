// One-off set pieces built from the same geometry builder and materials as the
// kit: the Fook Tak temple, the bounty wall, sky bridges, the monorail and the
// far Spire. Each returns or fills Geo and places its own lamps, signs and
// instanced dressing through the Look.
import * as THREE from 'three/webgpu';
import { Geo, S, V3, PX, NX, NY, NZ, PZ, xform } from './geo';
import { MESH } from './surface';
import { rng } from './rng';
import type { KitChunk } from './kit';
import type { Look } from './index';

const C = {
  stone: 0x7d7a72, stoneDark: 0x55534e, cinnabar: 0xa8200f, cinnabarDeep: 0x7a160c, gold: 0xd8a437, jadeTile: 0x2f7a5c,
  tileRed: 0x8a2a1a, timber: 0x5a3c26, timberDark: 0x2e1f15, bronze: 0x5a4a2a, plasterRed: 0x8c2f22, concrete: 0x8d8a82,
  steel: 0x5c6165, paper: 0xd8cfae, paperOld: 0xb9ab82,
};

/** One tier of a Chinese hipped roof: concave slopes, corners that lift. Centre at the origin, eave at y = 0. */
export function roofTier(g: Geo, a: number, b: number, ridgeHalf: number, rise: number, lift: number, tile: number, trim: number): void {
  const prof = (t: number) => rise * (0.3 * t + 0.7 * t * t);
  const up = (u: number, t: number) => lift * Math.pow(Math.abs(u), 3) * (1 - t) * (1 - t);
  const front = (sz: number) => (u: number, t: number, o: THREE.Vector3) => {
    const hx = a + (ridgeHalf - a) * t;
    o.set(u * hx * (sz > 0 ? 1 : -1), prof(t) + up(u, t), sz * b * (1 - t));
  };
  const side = (sx: number) => (u: number, t: number, o: THREE.Vector3) => {
    o.set(sx * (a + (ridgeHalf - a) * t), prof(t) + up(u, t), -sx * u * b * (1 - t));
  };
  g.hex(tile).surf(S.roofTile);
  const slope = Math.hypot(b, rise) * 1.08;
  for (const sz of [1, -1]) g.grid(16, 8, (u, t, o) => front(sz)(u * 2 - 1, t, o), 2 * a, slope, true);
  for (const sx of [1, -1]) g.grid(12, 8, (u, t, o) => side(sx)(u * 2 - 1, t, o), 2 * b, slope, true);
  // ridges: the main one with lifted ends, four hips running out past the corners and curling up
  g.hex(trim).surf(S.gold);
  const main: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) { const u = (i / 10) * 2 - 1; main.push(V3(u * (ridgeHalf + 0.35), rise + 0.12 + Math.pow(Math.abs(u), 4) * 0.5, 0)); }
  g.tube(main, 0.16, 6, true);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const hip: THREE.Vector3[] = [];
    for (let i = 0; i <= 9; i++) {
      const t = 1 - i / 9;
      hip.push(V3(sx * (a + (ridgeHalf - a) * t), prof(t) + up(1, t) + 0.07, sz * b * (1 - t)));
    }
    const e = hip[hip.length - 1], d = e.clone().sub(hip[hip.length - 2]).setY(0).normalize();
    hip.push(e.clone().addScaledVector(d, 0.3).add(V3(0, 0.16, 0)), e.clone().addScaledVector(d, 0.5).add(V3(0, 0.45, 0)));
    g.tube(hip, 0.1, 5, true);
  }
  // the eave's edge board
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  for (const sz of [1, -1]) {
    const eave: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) { const u = (i / 14) * 2 - 1; eave.push(V3(u * a, up(u, 0) - 0.06, sz * b)); }
    g.tube(eave, 0.07, 4);
  }
  for (const sx of [1, -1]) {
    const eave: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) { const u = (i / 10) * 2 - 1; eave.push(V3(sx * a, up(u, 0) - 0.06, u * b)); }
    g.tube(eave, 0.07, 4);
  }
}

/** The Fook Tak temple (福德廟): the square's landmark, about 13 m wide and 10 m tall. Front faces +z. */
export function temple(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw = 0, scale = 1): void {
  const g = new Geo();
  const base = xform(x, y, z, yaw, scale, scale, scale);
  const W = 5.6, D = 3.6; // half extents of the hall
  // plinth and steps
  g.hex(C.stone).surf(S.stone);
  g.box(W * 2 + 1.6, 0.9, D * 2 + 1.6, 0, 0.45, 0, NY);
  for (let i = 0; i < 5; i++) g.box(5.2, 0.18, 0.34, 0, 0.09 + i * 0.18, D + 0.8 + (4 - i) * 0.34 + 0.17, NY | NZ);
  // cheek walls beside the steps
  for (const sx of [-1, 1]) g.box(0.4, 0.9, 1.9, sx * 2.8, 0.45, D + 1.7, NY);
  // columns: cinnabar lacquer on stone drums
  const cols: [number, number][] = [];
  for (const cx of [-4.6, -1.7, 1.7, 4.6]) { cols.push([cx, D - 0.2]); cols.push([cx, -D + 0.2]); }
  for (const [cx, cz] of cols) {
    g.hex(C.stoneDark).surf(S.stone);
    g.cyl(0.36, 0.3, 0.3, 10, cx, 0.9, cz, 'y', false);
    g.hex(C.cinnabar).surf(S.lacquer);
    g.cyl(0.24, 0.22, 4.1, 10, cx, 1.2, cz, 'y', false);
    g.hex(C.gold).surf(S.gold);
    g.cyl(0.27, 0.27, 0.14, 10, cx, 4.9, cz, 'y', false);
  }
  // beams, a painted frieze, and bracket blocks under the eave
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(W * 2 + 0.4, 0.42, 0.34, 0, 5.3, D - 0.2);
  g.box(W * 2 + 0.4, 0.42, 0.34, 0, 5.3, -D + 0.2);
  g.box(0.34, 0.42, D * 2, -4.6, 5.3, 0); g.box(0.34, 0.42, D * 2, 4.6, 5.3, 0);
  g.hex(C.jadeTile).surf(S.lacquer);
  g.box(W * 2 + 0.3, 0.3, 0.3, 0, 4.92, D - 0.2, NY);
  g.hex(C.gold).surf(S.gold);
  g.box(W * 2 + 0.44, 0.06, 0.38, 0, 5.09, D - 0.2);
  for (let i = -8; i <= 8; i++) { g.box(0.3, 0.3, 0.5, i * 0.66, 5.66, D - 0.05); }
  g.hex(C.cinnabar).surf(S.lacquer);
  for (let i = -8; i <= 8; i++) { g.box(0.2, 0.16, 0.8, i * 0.66, 5.86, D + 0.05); }
  // side and back walls: cinnabar plaster on a stone dado
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(0.3, 4.2, D * 2 - 0.8, -W + 0.3, 3.0, -0.2); g.box(0.3, 4.2, D * 2 - 0.8, W - 0.3, 3.0, -0.2);
  g.box(W * 2 - 0.6, 4.2, 0.3, 0, 3.0, -D + 0.3);
  g.hex(C.stoneDark).surf(S.stone);
  g.box(0.36, 1.0, D * 2 - 0.7, -W + 0.3, 1.4, -0.2); g.box(0.36, 1.0, D * 2 - 0.7, W - 0.3, 1.4, -0.2);
  // floor and ceiling of the hall
  g.hex(C.timberDark).surf(S.timber);
  g.box(W * 2, 0.1, D * 2, 0, 5.56, 0, PX | NX | PZ | NZ);
  // altar: a table, the Earth God gilt and seated, offerings, candles
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(3.4, 1.0, 1.0, 0, 1.4, -D + 1.3);
  g.hex(C.gold).surf(S.gold);
  g.box(3.5, 0.06, 1.1, 0, 1.93, -D + 1.3);
  g.sphere(0.42, 0, 2.55, -D + 1.1, 10, 7, 1.25);
  g.sphere(0.24, 0, 3.22, -D + 1.1, 9, 6);
  g.cyl(0.6, 0.5, 0.22, 10, 0, 1.96, -D + 1.1);
  g.hex(C.cinnabar).surf(S.lacquer);
  g.box(2.6, 2.6, 0.12, 0, 3.4, -D + 0.55);
  for (const sx of [-1.2, -0.8, 0.8, 1.2]) {
    g.hex(0xb02018).surf(S.lacquer);
    g.cyl(0.035, 0.035, 0.3, 6, sx, 1.96, -D + 1.6);
    g.color(9, 5, 1.6).surf(S.emissive);
    g.sphere(0.035, sx, 2.3, -D + 1.6, 5, 4, 1.6);
  }
  // roofs: the big hip and a smaller one above a lattice band
  g.at(0, 6.0, 0);
  roofTier(g, W + 1.7, D + 1.7, 3.2, 2.3, 1.0, C.jadeTile, C.gold);
  g.pop();
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(7.2, 1.1, 3.6, 0, 8.3, 0, NY);
  g.at(0, 8.85, 0);
  roofTier(g, 4.6, 2.9, 2.2, 1.6, 0.8, C.jadeTile, C.gold);
  g.pop();
  // the pearl and two curling fish on the top ridge
  g.hex(C.gold).surf(S.gold);
  g.sphere(0.26, 0, 10.95, 0, 9, 6);
  for (const sx of [-1, 1]) g.tube([V3(sx * 2.4, 10.6, 0), V3(sx * 2.7, 11.0, 0), V3(sx * 2.5, 11.4, 0), V3(sx * 2.2, 11.5, 0)], 0.1, 5, true);
  // stone lions on pedestals, either side of the steps
  for (const sx of [-1, 1]) {
    g.hex(C.stone).surf(S.stone);
    g.box(0.9, 0.8, 1.2, sx * 3.9, 0.4, D + 2.3, NY);
    g.sphere(0.42, sx * 3.9, 1.25, D + 2.2, 9, 6, 1.05, 0.9, 1.25);
    g.sphere(0.3, sx * 3.9, 1.8, D + 2.55, 9, 6);
    g.box(0.16, 0.5, 0.16, sx * 3.9 - 0.18, 1.05, D + 2.75); g.box(0.16, 0.5, 0.16, sx * 3.9 + 0.18, 1.05, D + 2.75);
  }
  // the incense burner out front
  g.hex(C.stoneDark).surf(S.stone);
  g.box(1.3, 0.5, 1.3, 0, 0.25, D + 4.6, NY);
  g.hex(C.bronze).surf(S.bareMetal);
  g.lathe([[0.2, 0.5], [0.5, 0.62], [0.62, 0.95], [0.56, 1.25], [0.66, 1.32], [0.64, 1.36]], 14, 0, 0, D + 4.6);
  g.color(4, 1.2, 0.3).surf(S.emissive);
  g.cyl(0.5, 0.5, 0.02, 12, 0, 1.3, D + 4.6);
  chunk.addGeo(g, base, 0.37);

  const P = (lx: number, ly: number, lz: number, ry = 0) => new THREE.Matrix4().multiplyMatrices(base, xform(lx, ly, lz, ry));
  const world = (lx: number, ly: number, lz: number) => V3(lx, ly, lz).applyMatrix4(base);
  // lattice screens in the upper band
  const m = new Geo();
  m.hex(C.gold).surf(MESH.lattice as never);
  m.rectZ(-3.4, 7.8, 3.4, 8.8, 1.82);
  chunk.addGeo(m, base, 0, [1, 1, 1], 'mesh');
  // the plaque, lanterns under the eave, and the hall's own light
  look.sign(chunk, 'temple', P(0, 4.45, D + 0.02), 0.78, { depth: 0.1 });
  for (const lx of [-4.6, -1.7, 1.7, 4.6]) chunk.add('lantern', P(lx, 5.05, D + 0.75), Math.abs(lx) * 0.13 % 1);
  for (const lx of [-5.9, 5.9]) chunk.add('lantern', P(lx, 5.6, D + 1.2), 0.61);
  const a = world(0, 3.6, -D + 2.0), b = world(-3, 3.9, 0), c = world(3, 3.9, 0);
  look.lamp({ x: a.x, y: a.y, z: a.z, r: 1, g: 0.62, b: 0.25, power: 30, radius: 12 });
  look.lamp({ x: b.x, y: b.y, z: b.z, r: 1, g: 0.5, b: 0.2, power: 16, radius: 10 });
  look.lamp({ x: c.x, y: c.y, z: c.z, r: 1, g: 0.5, b: 0.2, power: 16, radius: 10 });
  const s = world(0, 1.45, D + 4.6);
  look.air.addSteam(s.x, s.y, s.z, 0.8);
  look.lamp({ x: s.x, y: s.y + 0.2, z: s.z, r: 1, g: 0.35, b: 0.1, power: 3, radius: 4 });
  // solids for the lamp bake
  const o0 = world(-W, 0, -D), o1 = world(W, 0.9, D);
  look.lamps.occlude(o0.x, y, o0.z, o1.x, y + 0.9, o1.z);
  const r0 = world(-W - 1.5, 5.9, -D - 1.5), r1 = world(W + 1.5, 6.6, D + 1.5);
  look.lamps.occlude(r0.x, r0.y, r0.z, r1.x, r1.y, r1.z);
  const bk0 = world(-W, 0.9, -D), bk1 = world(W, 5.5, -D + 0.5);
  look.lamps.occlude(bk0.x, bk0.y, bk0.z, bk1.x, bk1.y, bk1.z);
}

/** The bounty wall (懸賞榜): a roofed board of posters where the Bounty Clerk works. Front faces +z. */
export function bountyWall(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw = 0, seed = 5): void {
  const r = rng(seed);
  const g = new Geo();
  const base = xform(x, y, z, yaw);
  const w = 5.4, h = 3.0;
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  for (const sx of [-1, 1]) { g.post(0.2, h + 0.3, 0.2, (sx * w) / 2, 0, 0.5); g.post(0.2, h + 0.5, 0.2, (sx * w) / 2, 0, -0.5); }
  g.box(w + 0.3, 0.2, 0.2, 0, h + 0.2, 0.5); g.box(w + 0.3, 0.2, 0.2, 0, h + 0.4, -0.5);
  // the board, a ledge, a stone kerb
  g.hex(C.timberDark).surf(S.timber);
  g.box(w - 0.1, 2.3, 0.08, 0, 1.75, -0.3);
  g.hex(C.timber).surf(S.timber);
  g.box(w - 0.1, 0.06, 0.4, 0, 0.62, -0.1);
  g.hex(C.stone).surf(S.stone);
  g.box(w + 0.6, 0.18, 1.6, 0, 0.09, 0, NY);
  // posters: paper sheets, each with its ink portrait block and a red seal
  let px = -w / 2 + 0.35;
  while (px < w / 2 - 0.5) {
    const pw = r.range(0.42, 0.62), ph = r.range(0.6, 0.85);
    for (let row = 0; row < 2; row++) {
      if (r.chance(0.12)) continue;
      const cy = 1.3 + row * 0.95 + r.range(-0.06, 0.06), tilt = r.range(-0.06, 0.06);
      g.at(px + pw / 2, cy, -0.25 + row * 0.004, 0, 0, tilt);
      g.hex(r.chance(0.5) ? C.paper : C.paperOld).surf(S.paper);
      g.rectZ(-pw / 2, -ph / 2, pw / 2, ph / 2, 0);
      g.hex(0x2a2622).surf(S.paper);
      g.rectZ(-pw * 0.3, -ph * 0.05, pw * 0.3, ph * 0.38, 0.003);
      for (let l = 0; l < 3; l++) g.rectZ(-pw * 0.32, -ph * 0.2 - l * 0.07, pw * (0.1 + r() * 0.2), -ph * 0.2 - l * 0.07 + 0.025, 0.003);
      g.hex(0xa81a12).surf(S.paper);
      g.rectZ(pw * 0.16, -ph * 0.42, pw * 0.36, -ph * 0.42 + pw * 0.2, 0.004);
      g.pop();
    }
    px += pw + r.range(0.03, 0.12);
  }
  // a small tiled roof
  g.at(0, h + 0.55, 0);
  roofTier(g, w / 2 + 0.7, 1.35, w / 2 - 0.4, 0.75, 0.3, C.tileRed, C.cinnabarDeep);
  g.pop();
  chunk.addGeo(g, base, 0.71);
  const P = (lx: number, ly: number, lz: number, ry = 0) => new THREE.Matrix4().multiplyMatrices(base, xform(lx, ly, lz, ry));
  look.sign(chunk, 'bounty', P(0, h + 0.02, 0.62), 0.5, { depth: 0.06 });
  chunk.add('bulb', P(-1.4, h + 0.1, 0.75), 0.3);
  chunk.add('bulb', P(1.4, h + 0.1, 0.75), 0.6);
  chunk.add('crate', P(-2.0, 0.18, 0.5, 0.3), 0.2, { tint: [0.7, 0.2, 0.15] });
  const o0 = V3(-w / 2, 0.5, -0.4).applyMatrix4(base), o1 = V3(w / 2, 3, -0.2).applyMatrix4(base);
  look.lamps.occlude(Math.min(o0.x, o1.x), o0.y, Math.min(o0.z, o1.z), Math.max(o0.x, o1.x), o1.y, Math.max(o0.z, o1.z));
}

/** A string of lanterns on a sagging cable between two points. */
export function lanternString(look: Look, chunk: KitChunk, a: THREE.Vector3, b: THREE.Vector3, n: number, sag = 1.2, seed = 1, kind: 'lantern' | 'bulb' = 'lantern'): void {
  const g = new Geo();
  g.hex(0x101010).surf(S.rubber);
  const pts: THREE.Vector3[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)); }
  g.tube(pts, 0.012, 3);
  chunk.addGeo(g, undefined, 0, [1, 1, 1], 'kit', true);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    chunk.add(kind, xform(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t), (seed * 0.37 + i * 0.173) % 1);
  }
}

/** Loose cables strung between two walls: three to six lines, each with its own sag. */
export function cableSpan(chunk: KitChunk, a: THREE.Vector3, b: THREE.Vector3, seed = 1): void {
  const r = rng(seed);
  const g = new Geo();
  const n = r.int(3, 6);
  for (let k = 0; k < n; k++) {
    g.hex(r.pick([0x0c0c0c, 0x161616, 0x221a16])).surf(S.rubber);
    const sag = r.range(0.4, 2.2), oy = r.range(-0.5, 0.5), oz = r.range(-0.4, 0.4);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + oy - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t + oz)); }
    g.tube(pts, r.range(0.012, 0.03), 3);
  }
  chunk.addGeo(g, undefined, 0, [1, 1, 1], 'kit', true);
}

/** A covered footbridge between two blocks: steel truss, tin roof, a lit strip of windows. Runs along local +x from the origin. */
export function skyBridge(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, len: number, seed = 1): void {
  const r = rng(seed);
  const g = new Geo();
  const base = xform(x, y, z, yaw);
  const w = 3.0, h = 3.0;
  g.hex(C.concrete).surf(S.concrete);
  g.box(len, 0.35, w, len / 2, 0.175, 0);
  g.hex(0x70777a).surf(S.corrugated);
  g.grid(1, 1, (u, t, o) => o.set(u * len, h + 0.55 - Math.abs(t - 0.5) * 0.5, (t - 0.5) * (w + 0.5)), len, w + 0.5, true);
  g.hex(r.pick([0x4d5a52, 0x5b3a2a, 0x4a4f58])).surf(S.paintedMetal);
  const nb = Math.max(2, Math.round(len / 3.2));
  const bay = len / nb;
  for (const sz of [-1, 1]) {
    const zz = (sz * w) / 2;
    g.box(len, 0.16, 0.14, len / 2, 0.42, zz); g.box(len, 0.16, 0.14, len / 2, h + 0.2, zz);
    g.box(len, 1.0, 0.06, len / 2, 0.9, zz);
    for (let i = 0; i <= nb; i++) g.box(0.14, h, 0.14, i * bay, h / 2 + 0.3, zz);
    for (let i = 0; i < nb; i++) g.tube([V3(i * bay, i % 2 ? 0.45 : h + 0.2, zz), V3((i + 1) * bay, i % 2 ? h + 0.2 : 0.45, zz)], 0.05, 4);
  }
  // pipes slung under it
  g.hex(0x6a2418).surf(S.paintedMetal);
  g.cyl(0.14, 0.14, len, 8, 0, -0.2, 0.6, 'x', false);
  g.hex(0x8a8d8a).surf(S.bareMetal);
  g.cyl(0.08, 0.08, len, 6, 0, -0.14, -0.5, 'x', false);
  chunk.addGeo(g, base, seed * 0.13 % 1);
  const P = (lx: number, ly: number, lz: number, ry = 0) => new THREE.Matrix4().multiplyMatrices(base, xform(lx, ly, lz, ry));
  for (let i = 0; i < nb; i++) {
    const s = r();
    for (const sz of [-1, 1]) chunk.add('pane', new THREE.Matrix4().multiplyMatrices(P((i + 0.5) * bay, 1.42, (sz * w) / 2 - sz * 0.02, sz > 0 ? 0 : Math.PI), new THREE.Matrix4().makeScale(bay - 0.2, 1.7, 1)), s, { data: [bay - 0.2, 1.7, 2, 0.25] });
    if (i % 2 === 0) {
      const p = V3((i + 0.5) * bay, h - 0.1, 0).applyMatrix4(base);
      look.lamp({ x: p.x, y: p.y - 3.4, z: p.z, r: 0.75, g: 1, b: 0.9, power: 5, radius: 9 });
    }
  }
}

/** The monorail's beam on piers, running along local +x. Returns the train as its own group so the scene can move it. */
export function monorailBeam(chunk: KitChunk, x: number, y: number, z: number, yaw: number, len: number, piers: number[]): void {
  const g = new Geo();
  g.hex(C.concrete).surf(S.concrete);
  g.box(len, 1.5, 0.9, len / 2, -0.75, 0);
  g.hex(C.steel).surf(S.bareMetal);
  g.box(len, 0.12, 0.3, len / 2, 0.06, 0);
  for (const px of piers) { g.hex(C.concrete).surf(S.concrete); g.box(2.4, 1.2, 2.0, px, -2.1, 0); }
  chunk.addGeo(g, xform(x, y, z, yaw), 0.5);
}

/** A monorail train of three cars: lit window strips, a cinnabar stripe. Sits on its beam at y = 0, runs along +x. */
export function monorailTrain(): Geo {
  const g = new Geo();
  const L = 13, w = 2.7, h = 3.0;
  for (let c = 0; c < 3; c++) {
    const x0 = c * (L + 0.6);
    g.hex(0xc9c6bb).surf(S.paintedMetal);
    g.box(L, h, w, x0 + L / 2, h / 2 + 0.25, 0);
    g.hex(0x9c1d12).surf(S.paintedMetal);
    for (const sz of [-1, 1]) g.box(L + 0.02, 0.3, 0.04, x0 + L / 2, 0.95, sz * (w / 2 + 0.01));
    g.hex(0x2a2c30).surf(S.bareMetal);
    g.box(L - 1, 0.6, w + 0.3, x0 + L / 2, 0.0, 0);
    g.box(L * 0.6, 0.3, w * 0.6, x0 + L / 2, h + 0.4, 0);
    // the windows are the light
    for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {
      g.color(2.6, 2.3, 1.7).surf(S.emissive);
      g.box(1.5, 1.0, 0.03, x0 + 1.4 + i * 2.05, 2.1, sz * (w / 2 + 0.012), sz > 0 ? NZ : PZ);
    }
    g.color(3, 3, 3.4).surf(S.emissive);
    if (c === 0) g.box(0.03, 0.3, 1.6, x0 - 0.012, 1.2, 0);
    if (c === 2) { g.color(4, 0.3, 0.2).surf(S.emissive); g.box(0.03, 0.2, 1.6, x0 + L + 0.012, 1.2, 0); }
  }
  return g;
}

/** The Spire, far off and far above: a tapering lit tower, drawn as one mesh with its own haze. Base at the origin. */
export function spireGeo(height = 300): Geo {
  const g = new Geo();
  const H = height;
  // a waisted lattice shaft: wide feet, a narrow waist, opening again under the pod
  const prof: [number, number][] = [[15, 0], [9, 0.16], [5.6, 0.36], [4.2, 0.52], [4.4, 0.62], [6.0, 0.68]];
  // floodlit from its feet: the steel itself glows a dull red
  g.color(0.22, 0.045, 0.06).surf(S.emissive);
  g.lathe(prof.map(([r, t]) => [r, t * H] as [number, number]), 12, 0, 0, 0);
  // lit rings up the shaft, closer together toward the top
  for (let i = 0; i < 26; i++) {
    const t = 0.05 + 0.62 * Math.pow(i / 25, 0.85);
    let r = 15;
    for (let k = 0; k < prof.length - 1; k++) if (t >= prof[k][1] && t <= prof[k + 1][1]) r = prof[k][0] + (prof[k + 1][0] - prof[k][0]) * ((t - prof[k][1]) / (prof[k + 1][1] - prof[k][1]));
    g.color(i % 4 === 3 ? 2.2 : 1.5, i % 4 === 3 ? 0.35 : 0.5, i % 4 === 3 ? 0.9 : 0.42).surf(S.emissive);
    g.cyl(r + 0.2, r + 0.2, 0.35, 12, 0, t * H, 0, 'y', false);
  }
  // the pod: two decks of windows under a cap
  g.hex(0x39424e).surf(S.bareMetal);
  g.lathe([[6.0, 0.68 * H], [9.5, 0.7 * H], [10.0, 0.725 * H], [8.0, 0.75 * H], [3.2, 0.77 * H]], 14, 0, 0, 0);
  g.color(2.6, 1.9, 1.1).surf(S.emissive);
  g.cyl(9.8, 10.1, 0.012 * H, 14, 0, 0.703 * H, 0, 'y', false);
  g.color(3.2, 0.5, 0.7).surf(S.emissive);
  g.cyl(10.2, 10.2, 0.9, 14, 0, 0.727 * H, 0, 'y', false);
  // the mast, stepped, with a red lamp at each step and the beacon on top
  const steps: [number, number, number][] = [[3.2, 0.77, 0.85], [2.0, 0.85, 0.93], [0.9, 0.93, 1.0]];
  for (const [r, t0, t1] of steps) {
    g.hex(0x3a424c).surf(S.bareMetal);
    g.cyl(r, r * 0.7, (t1 - t0) * H, 8, 0, t0 * H, 0, 'y', false);
    g.color(5, 0.5, 0.4).surf(S.emissive);
    g.cyl(r + 0.4, r + 0.4, 0.8, 8, 0, t1 * H - 0.8, 0, 'y', false);
  }
  g.color(10, 1.0, 0.8).surf(S.emissive);
  g.sphere(1.5, 0, H + 0.8, 0, 8, 6);
  return g;
}

/** A plain block face to close what the bays leave open: roofs, ends, soffits. */
export function slab(chunk: KitChunk, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex = C.concrete, surf: number = S.concrete, skip = 0): void {
  const g = new Geo();
  g.hex(hex).surf(surf as never);
  g.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, skip);
  chunk.addGeo(g, undefined, ((x0 * 0.13 + z0 * 0.07 + y0 * 0.03) % 1 + 1) % 1);
}

void PX; void NX; void NZ;
