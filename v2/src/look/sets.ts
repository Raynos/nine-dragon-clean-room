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
  // the Earth God, seated: gilt robe, an official's cap with its two wings, a white beard, a staff
  const gz = -D + 1.1;
  g.lathe([[0.62, 1.96], [0.66, 2.1], [0.5, 2.5], [0.4, 2.95], [0.3, 3.1], [0.12, 3.16]], 12, 0, 0, gz);
  g.sphere(0.3, -0.3, 2.42, gz + 0.42, 7, 5, 0.7); g.sphere(0.3, 0.3, 2.42, gz + 0.42, 7, 5, 0.7);
  g.tube([V3(-0.38, 3.0, gz), V3(-0.52, 2.7, gz + 0.25), V3(-0.3, 2.56, gz + 0.5)], 0.1, 6, true);
  g.tube([V3(0.38, 3.0, gz), V3(0.52, 2.7, gz + 0.25), V3(0.34, 2.6, gz + 0.5)], 0.1, 6, true);
  g.hex(0xd9a47c).surf(S.paper);
  g.sphere(0.21, 0, 3.36, gz + 0.02, 10, 7, 1.1);
  g.hex(0xe8e4d8).surf(S.paper);
  g.cyl(0.13, 0.02, 0.34, 7, 0, 2.92, gz + 0.19, 'y', false);
  g.hex(0x141210).surf(S.lacquer);
  g.box(0.36, 0.16, 0.3, 0, 3.6, gz); g.box(0.24, 0.14, 0.2, 0, 3.74, gz - 0.04);
  g.box(0.3, 0.05, 0.03, -0.32, 3.6, gz - 0.1); g.box(0.3, 0.05, 0.03, 0.32, 3.6, gz - 0.1);
  g.hex(C.timberDark).surf(S.timber);
  g.cyl(0.025, 0.025, 1.5, 5, 0.56, 1.96, gz + 0.46, 'y', false);
  g.hex(C.gold).surf(S.gold);
  g.sphere(0.07, 0.56, 3.5, gz + 0.46, 6, 4); g.sphere(0.09, -0.3, 2.62, gz + 0.52, 6, 4, 0.6);
  // his throne's back and the offerings: oranges in pyramids, a pot of joss sticks
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(1.5, 1.9, 0.12, 0, 2.9, gz - 0.42);
  g.hex(C.gold).surf(S.gold);
  g.box(1.62, 0.1, 0.16, 0, 3.9, gz - 0.42); g.box(0.1, 1.9, 0.16, -0.78, 2.9, gz - 0.42); g.box(0.1, 1.9, 0.16, 0.78, 2.9, gz - 0.42);
  for (const ox of [-1.25, 1.25]) {
    g.hex(0xd9d4c8).surf(S.tile); g.cyl(0.2, 0.12, 0.06, 10, ox, 1.96, gz + 0.62);
    g.hex(0xe07a16).surf(S.paintedMetal);
    for (const [ax, ay, az] of [[-0.08, 0, 0], [0.08, 0, 0], [0, 0, 0.09], [0, 0, -0.09], [0, 0.1, 0]]) g.sphere(0.07, ox + ax, 2.08 + ay, gz + 0.62 + az, 6, 4);
  }
  g.hex(C.bronze).surf(S.bareMetal);
  g.cyl(0.16, 0.12, 0.16, 9, 0, 1.96, gz + 0.72);
  g.hex(0x7a2018).surf(S.timber);
  for (let i = 0; i < 5; i++) g.cyl(0.006, 0.006, 0.32, 3, (i - 2) * 0.04, 2.1, gz + 0.72 + (i % 2) * 0.03, 'y', false);
  // carving and gilding: a corbel each side of every column, drip tiles along the eave, beasts down the hips
  g.hex(C.gold).surf(S.gold);
  for (const cx of [-4.6, -1.7, 1.7, 4.6]) for (const sx of [-1, 1]) {
    if (Math.abs(cx + sx * 0.8) > 5.2) continue;
    g.tube([V3(cx + sx * 0.22, 4.25, D - 0.2), V3(cx + sx * 0.5, 4.55, D - 0.2), V3(cx + sx * 0.6, 4.86, D - 0.2), V3(cx + sx * 1.05, 4.98, D - 0.2)], 0.055, 5, true);
    g.sphere(0.09, cx + sx * 0.62, 4.6, D - 0.2, 6, 4);
  }
  for (let i = -19; i <= 19; i++) { g.hex(i % 2 ? C.gold : C.jadeTile).surf(i % 2 ? S.gold : S.tile); g.cyl(0.1, 0.1, 0.05, 8, i * 0.36, 6.02 + Math.pow(Math.abs(i) / 19, 3) * 1.0, D + 1.68, 'z'); }
  g.hex(C.gold).surf(S.gold);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 1; i <= 4; i++) {
    const t = i / 5.5;
    g.sphere(0.12, sx * (W + 1.7 - (W + 1.7 - 3.2) * t) * 0.98, 6.0 + 2.3 * (0.3 * t + 0.7 * t * t) + 0.22 + Math.pow(1 - t, 2) * 0.9, sz * (D + 1.7) * (1 - t) * 0.98, 6, 4, 1.3);
  }
  // two dragons on the top ridge, facing the pearl
  for (const sx of [-1, 1]) {
    g.hex(C.jadeTile).surf(S.tile);
    g.tube([V3(sx * 2.0, 10.75, 0), V3(sx * 1.6, 11.15, 0), V3(sx * 1.2, 10.85, 0), V3(sx * 0.85, 11.2, 0), V3(sx * 0.5, 11.05, 0)], 0.09, 6, true);
    g.hex(C.gold).surf(S.gold);
    g.sphere(0.13, sx * 0.44, 11.07, 0, 6, 4, 0.8, 1.3); g.box(0.05, 0.16, 0.03, sx * 0.5, 11.22, 0.06); g.box(0.05, 0.16, 0.03, sx * 0.5, 11.22, -0.06);
  }
  // a stone balustrade along the plinth's front, either side of the steps
  g.hex(C.stone).surf(S.stone);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) { g.post(0.16, 0.75, 0.16, sx * (3.2 + i * 1.0), 0.9, D + 0.7); g.sphere(0.1, sx * (3.2 + i * 1.0), 1.72, D + 0.7, 6, 4); }
    g.box(3.0, 0.1, 0.12, sx * 4.7, 1.5, D + 0.7); g.box(3.0, 0.3, 0.08, sx * 4.7, 1.15, D + 0.7);
  }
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
  // stone lions on pedestals, either side of the steps: haunches down, chest up, a mane of curls, a ball under one paw
  for (const sx of [-1, 1]) {
    const lx = sx * 3.9, lz = D + 2.3;
    g.hex(C.stone).surf(S.stone);
    g.box(1.0, 0.16, 1.4, lx, 0.08, lz, NY); g.box(0.84, 0.62, 1.24, lx, 0.47, lz, NY); g.box(1.0, 0.12, 1.4, lx, 0.84, lz);
    g.sphere(0.36, lx, 1.22, lz - 0.26, 9, 6, 0.9, 1.0, 1.15);          // haunches
    g.sphere(0.3, lx, 1.42, lz + 0.12, 9, 6, 1.25, 0.95, 0.9);          // chest
    g.sphere(0.25, lx, 1.92, lz + 0.26, 9, 6);                          // head
    g.box(0.22, 0.16, 0.2, lx, 1.84, lz + 0.5);                         // muzzle
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; g.sphere(0.085, lx + Math.cos(a) * 0.24, 1.94 + Math.sin(a) * 0.24, lz + 0.14, 5, 4); }
    for (const ex of [-0.13, 0.13]) g.sphere(0.06, lx + ex, 2.16, lz + 0.26, 5, 4);
    for (const px of [-0.2, 0.2]) { g.post(0.14, 0.62, 0.16, lx + px, 0.9, lz + 0.36); g.box(0.16, 0.08, 0.24, lx + px, 0.94, lz + 0.46); }
    g.sphere(0.15, lx + sx * 0.2, 1.06, lz + 0.5, 7, 5);                // the ball
    g.tube([V3(lx, 1.2, lz - 0.6), V3(lx, 1.55, lz - 0.72), V3(lx, 1.8, lz - 0.6)], 0.07, 5, true); // tail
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
  look.sign(chunk, 'couplet-a', P(1.7, 2.9, D + 0.08), 2.2, { depth: 0.05, lamp: false });
  look.sign(chunk, 'couplet-b', P(-1.7, 2.9, D + 0.08), 2.2, { depth: 0.05, lamp: false });
  for (const lx of [-4.6, -1.7, 1.7, 4.6]) chunk.add('lantern', P(lx, 5.05, D + 0.75), Math.abs(lx) * 0.13 % 1);
  for (const lx of [-5.9, 5.9]) chunk.add('lantern', P(lx, 5.6, D + 1.2), 0.61);
  const a = world(0, 3.6, -D + 2.0), b = world(-3, 3.9, 0), c = world(3, 3.9, 0);
  look.lamp({ x: a.x, y: a.y, z: a.z, r: 1, g: 0.62, b: 0.25, power: 13, radius: 12 });
  look.lamp({ x: b.x, y: b.y, z: b.z, r: 1, g: 0.5, b: 0.2, power: 7, radius: 10 });
  look.lamp({ x: c.x, y: c.y, z: c.z, r: 1, g: 0.5, b: 0.2, power: 7, radius: 10 });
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
  // posters: a heading, a face in ink, the price, a red seal. The words are signs; the faces are cut from ink.
  const heads: [string, number, number, number, number][] = [];
  let px = -w / 2 + 0.35;
  while (px < w / 2 - 0.5) {
    const pw = r.range(0.44, 0.6), ph = r.range(0.66, 0.86);
    for (let row = 0; row < 2; row++) {
      if (r.chance(0.1)) continue;
      const cy = 1.3 + row * 0.95 + r.range(-0.05, 0.05), tilt = r.range(-0.05, 0.05), cx = px + pw / 2, z = -0.25 + row * 0.004;
      const old = r.chance(0.4);
      g.at(cx, cy, z, 0, 0, tilt);
      g.hex(old ? C.paperOld : C.paper).surf(S.paper);
      g.rectZ(-pw / 2, -ph / 2, pw / 2, ph / 2, 0);
      // the bust: shoulders, neck, head, and a hat, a topknot or a scar's patch
      g.hex(0x1d1a17).surf(S.paper);
      const hy = ph * 0.1, hr = pw * 0.15;
      g.quad(V3(-pw * 0.3, hy - hr * 2.3, 0.003), V3(pw * 0.3, hy - hr * 2.3, 0.003), V3(pw * 0.16, hy - hr * 1.2, 0.003), V3(-pw * 0.16, hy - hr * 1.2, 0.003));
      g.cyl(hr, hr, 0.002, 10, 0, hy, 0.003, 'z');
      const kind = r.int(0, 3);
      if (kind === 0) g.quad(V3(-hr * 1.8, hy + hr * 0.5, 0.004), V3(hr * 1.8, hy + hr * 0.5, 0.004), V3(hr * 0.2, hy + hr * 1.7, 0.004), V3(-hr * 0.2, hy + hr * 1.7, 0.004));
      else if (kind === 1) g.cyl(hr * 0.4, hr * 0.4, 0.002, 7, 0, hy + hr * 1.15, 0.004, 'z');
      else if (kind === 2) { g.hex(old ? C.paperOld : C.paper).surf(S.paper); g.rectZ(-hr * 0.7, hy - hr * 0.1, hr * 0.1, hy + hr * 0.25, 0.005); }
      g.hex(0xa81a12).surf(S.paper);
      g.rectZ(pw * 0.2, -ph * 0.46, pw * 0.38, -ph * 0.46 + pw * 0.18, 0.004);
      g.pop();
      heads.push([old ? 'poster-missing' : r.chance(0.5) ? 'poster-reward' : 'poster-wanted', cx, cy + ph * 0.36, z + 0.006, pw * 0.2]);
      if (!old) heads.push(['poster-silver', cx - pw * 0.08, cy - ph * 0.38, z + 0.006, pw * 0.12]);
    }
    px += pw + r.range(0.03, 0.1);
  }
  // a small tiled roof
  g.at(0, h + 0.55, 0);
  roofTier(g, w / 2 + 0.7, 1.35, w / 2 - 0.4, 0.75, 0.3, C.tileRed, C.cinnabarDeep);
  g.pop();
  chunk.addGeo(g, base, 0.71);
  const P = (lx: number, ly: number, lz: number, ry = 0) => new THREE.Matrix4().multiplyMatrices(base, xform(lx, ly, lz, ry));
  look.sign(chunk, 'bounty', P(0, h + 0.02, 0.62), 0.5, { depth: 0.06 });
  for (const [id, hx, hy, hz, hh] of heads) look.sign(chunk, id, P(hx, hy, hz), hh, { depth: 0.004, lamp: false });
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
    // a strip of windows each side: lit glass between posts, two doors, heads and seat backs against the light
    for (const sz of [-1, 1]) {
      const zf = sz * (w / 2 + 0.012), skip = sz > 0 ? NZ : PZ;
      g.color(2.3, 2.0, 1.45).surf(S.emissive);
      g.box(L - 1.0, 0.95, 0.03, x0 + L / 2, 2.1, zf, skip);
      g.hex(0xb9b6ab).surf(S.paintedMetal);
      for (let i = 0; i <= 12; i++) g.box(i % 4 === 0 ? 0.3 : 0.07, 1.0, 0.05, x0 + 0.5 + i * ((L - 1.0) / 12), 2.1, zf, skip);
      g.box(L - 1.0, 0.05, 0.05, x0 + L / 2, 2.3, zf, skip);
      for (const dx of [L * 0.27, L * 0.73]) { g.hex(0x8c1a10).surf(S.paintedMetal); g.box(1.3, 2.1, 0.045, x0 + dx, 1.5, zf, skip); g.color(2.0, 1.8, 1.3).surf(S.emissive); g.box(0.44, 0.9, 0.05, x0 + dx - 0.3, 2.05, zf, skip); g.box(0.44, 0.9, 0.05, x0 + dx + 0.3, 2.05, zf, skip); }
      g.hex(0x0c0c0e).surf(S.rubber);
      for (let i = 0; i < 9; i++) { const hx = x0 + 1.0 + i * 1.3 + (i * 7 % 3) * 0.2; g.sphere(0.13, hx, 1.98 + (i % 3) * 0.06, zf + sz * 0.02, 6, 4, 1.15, 1, 0.2); g.box(0.36, 0.3, 0.02, hx, 1.74, zf + sz * 0.02); }
    }
    g.hex(0x55585c).surf(S.bareMetal);
    g.box(1.6, 0.25, 1.2, x0 + L * 0.25, h + 0.65, 0); g.box(2.2, 0.2, 1.0, x0 + L * 0.7, h + 0.62, 0);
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

/**
 * A paifang: cinnabar columns on stone drums, two painted lintels with the name board between them, brackets, and
 * a hipped tile roof with lifted corners. `cols` are where its columns stand along its width, measured from the
 * middle; `beam` is the height of the lower lintel's underside and `top` that of the roof's ridge. Faces +z.
 */
export function paifang(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, o: { cols: readonly number[]; beam: number; top: number; depth?: number; sign?: string; lanterns?: boolean }): void {
  const g = new Geo(), lo = Math.min(...o.cols), hi = Math.max(...o.cols), span = hi - lo, mid = (lo + hi) / 2;
  const k = Math.min(1.6, Math.max(0.6, o.top / 11)), r = 0.34 * k, d = o.depth ?? 1.4 * k;
  const eave = Math.max(o.beam + 1.5 * k, o.top - 1.9 * k), band = eave - o.beam;
  g.at(x, y, z, yaw);
  for (const cx of o.cols) {
    // a square stone foot, a drum on it, the column, a gilt collar under the lintel
    g.hex(C.stone).surf(S.stone);
    g.box(r * 4.2, 0.5 * k, r * 4.2, cx, 0.25 * k, 0, NY);
    g.box(r * 3.4, 0.9 * k, r * 3.4, cx, 0.95 * k, 0, NY);
    g.hex(C.stoneDark).surf(S.stone);
    g.cyl(r * 1.5, r * 1.25, 0.4 * k, 12, cx, 1.4 * k, 0, 'y', false);
    g.hex(C.cinnabar).surf(S.lacquer);
    g.cyl(r * 1.05, r, eave - 1.8 * k, 12, cx, 1.8 * k, 0, 'y', false);
    g.hex(C.gold).surf(S.gold);
    g.cyl(r * 1.2, r * 1.2, 0.16 * k, 12, cx, o.beam - 0.5 * k, 0, 'y', false);
    g.cyl(r * 1.2, r * 1.2, 0.12 * k, 12, cx, 1.95 * k, 0, 'y', false);
  }
  // lintels: the lower one painted jade with gilt edges, the upper one cinnabar, the board's ground between them
  const lw = span + r * 5, lh = band * 0.26;
  g.hex(C.jadeTile).surf(S.lacquer);
  g.box(lw, lh, r * 1.7, mid, o.beam + lh / 2, 0);
  g.hex(C.cinnabarDeep).surf(S.lacquer);
  g.box(lw + r * 1.4, lh * 0.9, r * 1.9, mid, eave - lh * 0.95, 0);
  g.box(span, band - lh * 1.9, r * 0.8, mid, o.beam + band / 2 - lh * 0.2, 0, PX | NX);
  g.hex(C.gold).surf(S.gold);
  for (const yy of [o.beam + 0.04, o.beam + lh - 0.04, eave - lh * 0.5]) g.box(lw + 0.1, 0.07 * k, r * 1.8, mid, yy, 0);
  // the lintel's ends, past the columns, carved to a cloud's curl
  for (const s of [-1, 1]) { g.hex(C.gold).surf(S.gold); g.cyl(lh * 0.42, lh * 0.42, r * 1.75, 10, mid + s * (lw / 2 + 0.02), o.beam + lh / 2, -r * 0.875, 'z', true); }
  // brackets under the eave: gilt blocks on jade arms
  const nb = Math.max(4, Math.round(span / (0.95 * k)));
  for (let i = 0; i <= nb; i++) {
    const bx = lo + (span * i) / nb;
    g.hex(i % 2 ? C.jadeTile : C.cinnabar).surf(S.lacquer);
    g.box(0.26 * k, 0.2 * k, d * 0.9, bx, eave - 0.24 * k, 0);
    g.hex(C.gold).surf(S.gold);
    g.box(0.3 * k, 0.14 * k, 0.3 * k, bx, eave - 0.07 * k, d * 0.36);
    g.box(0.3 * k, 0.14 * k, 0.3 * k, bx, eave - 0.07 * k, -d * 0.36);
  }
  // the roof, and a pearl on its ridge
  const a = span / 2 + 1.5 * k, rise = o.top - eave - 0.3 * k;
  g.at(mid, eave, 0);
  roofTier(g, a, d / 2 + 0.95 * k, a * 0.86, rise, 0.75 * k, C.jadeTile, C.gold);
  g.hex(C.gold).surf(S.gold);
  g.sphere(0.3 * k, 0, rise + 0.42 * k, 0, 10, 7);
  g.pop();
  g.pop();
  chunk.addGeo(g);
  // the board, on both faces; lanterns under the lintel
  if (o.sign) {
    const bh = Math.min((band - lh * 1.9) * 0.82, span * 0.16), by = o.beam + band / 2 - lh * 0.2;
    look.sign(chunk, o.sign, xform(x + Math.cos(yaw) * mid, y + by, z - Math.sin(yaw) * mid, yaw), bh, { lamp: false, depth: r * 0.8 + 0.14 });
  }
  if (o.lanterns !== false) {
    const n = Math.max(2, Math.round(span / 4.5));
    for (let i = 0; i < n; i++) { const lx = lo + (span * (i + 0.5)) / n; if (Math.abs(lx - mid) < 0.2 && n % 2) continue; chunk.add('lantern', xform(x + Math.cos(yaw) * lx, y + o.beam, z - Math.sin(yaw) * lx), (i * 0.37 + 0.11) % 1); }
  }
}
