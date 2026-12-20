// Set pieces of the hand-built city: the things a Build marks and stands a grey box for, as the look's own models.
// Each is built where its mark stands, turned the mark's way (its front along +z at yaw 0), and merged into the
// District's one static mesh: a piece costs triangles, never a draw. Words come from the sign atlas.
import * as THREE from 'three/webgpu';
import { Geo, S, V3, NX, NY, PX, PY, xform } from './geo';
import { MESH } from './surface';
import { rng } from './rng';
import { roofTier } from './sets';
import type { KitChunk } from './kit';
import type { Look } from './index';

const C = {
  stone: 0x8f8a7e, stoneDark: 0x5e5b54, stonePale: 0x9c9585, cinnabar: 0xa8200f, cinnabarDeep: 0x7a160c, gold: 0xd8a437,
  jade: 0x2f7a5c, jadeDeep: 0x1f5a45, timber: 0x6a4528, timberPale: 0x9a7448, bronze: 0x5a4a2a, cream: 0xa8a08a,
  ochre: 0xa88c56, clothCream: 0xb8b09a, girder: 0x938c7c, glass: 0x1c2a33, wicker: 0xb08a4a, iron: 0x2c3a38, soil: 0x2e2419, dial: 0xe9e2cc, ink: 0x15130f,
};
const LEAF: readonly [number, number, number][] = [[0.036, 0.1, 0.026], [0.05, 0.12, 0.03], [0.028, 0.082, 0.034], [0.066, 0.125, 0.028]];
const BLOOM: readonly [number, number, number][] = [[0.5, 0.1, 0.24], [0.6, 0.36, 0.06], [0.52, 0.5, 0.42]];
const FRUIT: readonly [number, number, number][] = [[0.75, 0.32, 0.04], [0.2, 0.42, 0.08], [0.62, 0.07, 0.05], [0.72, 0.56, 0.1], [0.5, 0.14, 0.3]];

/** A tree in its stone planter: a bent trunk, boughs, a crown of leaf in clumps, a few in flower. `h` is its height. */
export function tree(chunk: KitChunk, x: number, y: number, z: number, h: number, wide: number, seed: number, light: boolean): void {
  const g = new Geo(), r = rng(Math.floor(seed * 9973) + 3), k = h / 5, pr = wide / 2;
  g.at(x, y, z, r() * 6.28);
  // the planter: a stone drum with a lip, earth in it, a ring of low green
  g.hex(C.stone).surf(S.stone).lathe([[pr * 0.86, 0], [pr * 0.9, 0.3], [pr * 0.8, 0.42], [pr * 0.78, 0.78], [pr * 0.84, 0.86], [pr * 0.7, 0.86], [pr * 0.7, 0.74]], light ? 10 : 16);
  g.hex(C.soil).surf(S.concrete).cyl(pr * 0.7, pr * 0.7, 0.04, light ? 8 : 12, 0, 0.72, 0);
  for (let i = 0, n = light ? 4 : 7; i < n; i++) {
    const a = (i / n) * 6.28 + r() * 0.5, c = LEAF[i % LEAF.length];
    const br = 0.3 + r() * 0.14, bx = Math.cos(a) * pr * 0.46, bz = Math.sin(a) * pr * 0.46, bs = r();
    g.color(c[0] * 0.55, c[1] * 0.55, c[2] * 0.55).surf(S.foliage).blob(br * 0.8, bx, 0.88, bz, 5, 3, 0.75, 0.16, bs);
    g.color(c[0], c[1], c[2]).leaves(br, bx, 0.9, bz, light ? 7 : 14, 0.26, 0.8, bs, 2);
  }
  // the trunk leans a little and forks; each bough ends in the crown
  const top = 2.7 * k, lean = (r() - 0.5) * 0.5;
  g.hex(C.timber).surf(S.timber);
  g.tube([V3(0, 0.74, 0), V3(lean * 0.3, 0.74 + top * 0.45, lean * 0.2)], 0.2 * k, 7);
  g.tube([V3(lean * 0.3, 0.74 + top * 0.45, lean * 0.2), V3(lean, 0.74 + top, -lean * 0.4)], 0.15 * k, 6);
  const clumps = light ? 5 : 9, cy = 0.74 + top, flower = r() < 0.34, petal = BLOOM[Math.floor(r() * BLOOM.length)];
  for (let i = 0; i < clumps; i++) {
    const a = (i / clumps) * 6.28 + r() * 0.7, out = i === 0 ? 0 : (0.75 + r() * 0.55) * k * 1.25, up = i === 0 ? 1.15 * k : (r() - 0.25) * 1.1 * k;
    const cx = lean + Math.cos(a) * out, cz = -lean * 0.4 + Math.sin(a) * out, rad = (i === 0 ? 1.25 : 0.75 + r() * 0.4) * k;
    if (i > 0 && !light) { g.hex(C.timber).surf(S.timber); g.tube([V3(lean, cy - 0.2 * k, -lean * 0.4), V3(cx * 0.8, cy + up * 0.6, cz * 0.8)], 0.06 * k, 5); }
    const c = LEAF[Math.floor(r() * LEAF.length)], by = cy + up + 0.5 * k;
    // a crown is leaves over a dark heart: its outline is leaf points and never a ball's
    const sy = 0.74 + r() * 0.2, sd = r();
    g.color(c[0] * 0.5, c[1] * 0.5, c[2] * 0.5).surf(S.foliage).blob(rad * 0.86, cx, by, cz, light ? 6 : 8, light ? 4 : 5, sy, 0.16, sd);
    g.color(c[0], c[1], c[2]).leaves(rad * 1.0, cx, by, cz, light ? 30 : 70, (light ? 0.5 : 0.4) * k, sy, sd);
    // in flower: sprays of blossom on the crown's sunny side
    if (flower) for (let j = 0, n = light ? 2 : 4; j < n; j++) {
      const fa = r() * 6.28, fu = 0.2 + r() * 0.7, fr = rad * 1.06;
      g.color(petal[0], petal[1], petal[2]).surf(S.foliage).blob(0.2 * k + r() * 0.12, cx + Math.cos(fa) * fr * Math.sqrt(1 - fu * fu), by + fu * fr * 0.8, cz + Math.sin(fa) * fr * Math.sqrt(1 - fu * fu), 5, 3, 0.8, 0.2, r());
    }
  }
  g.pop();
  chunk.addGeo(g);
}

/**
 * West Market's turning sign, about its own axis at the origin and from y 0 to `high`: an eight-sided drum of
 * cinnabar lacquer between two gilt rims, 九龍城 down four of its sides and a gilt fret on the other four, a tiled
 * cap with a finial, lanterns under its lower rim. It is built about the origin so that whoever holds it can turn it.
 */
export function turningSign(look: Look, chunk: KitChunk, r: number, high: number, light: boolean): void {
  const g = new Geo(), rb = r * 0.94, apo = rb * Math.cos(Math.PI / 8);
  g.push(new THREE.Matrix4().makeRotationY(Math.PI / 8));
  g.hex(C.cinnabar).surf(S.lacquer).lathe([[rb, 0.3], [rb, high - 0.3]], 8);
  g.hex(C.gold).surf(S.gold).lathe([[rb * 0.6, 0], [r + 0.22, 0.04], [r + 0.22, 0.3], [rb, 0.34]], 8).lathe([[rb, high - 0.34], [r + 0.22, high - 0.3], [r + 0.22, high - 0.04], [rb * 0.6, high]], 8);
  g.hex(0x1f6a4a).surf(S.roofTile).lathe([[r + 0.5, high - 0.06], [r * 0.55, high + 0.7], [0.5, high + 1.25]], 8);
  g.hex(C.gold).surf(S.gold).lathe([[0.5, high + 1.25], [0.2, high + 1.5], [0.34, high + 1.8], [0.04, high + 2.2]], 8);
  g.pop();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, face = new THREE.Matrix4().makeRotationY(a);
    g.push(face);
    if (k % 2 === 0) {
      // (the board itself is the sign atlas's; a gilt frame round it here)
      g.hex(C.gold).surf(S.gold);
      for (const sx of [-1, 1]) g.box(0.08, high - 1.3, 0.06, sx * 0.98, high / 2, apo + 0.03);
      g.box(2.04, 0.08, 0.06, 0, 0.69, apo + 0.03).box(2.04, 0.08, 0.06, 0, high - 0.69, apo + 0.03);
    } else {
      // a fret: a gilt border and a lozenge in it
      g.hex(C.gold).surf(S.gold);
      for (const sx of [-1, 1]) g.box(0.06, high - 1.6, 0.04, sx * 0.8, high / 2, apo + 0.02);
      g.box(1.66, 0.06, 0.04, 0, 0.83, apo + 0.02).box(1.66, 0.06, 0.04, 0, high - 0.83, apo + 0.02);
      g.push(new THREE.Matrix4().makeTranslation(0, high / 2, apo + 0.02).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 4)));
      g.box(0.9, 0.06, 0.04, 0, 0.45, 0).box(0.9, 0.06, 0.04, 0, -0.45, 0).box(0.06, 0.9, 0.04, 0.45, 0, 0).box(0.06, 0.9, 0.04, -0.45, 0, 0);
      g.pop();
    }
    g.pop();
    if (k % 2 === 0) look.sign(chunk, 'kowloon-plaque', new THREE.Matrix4().multiplyMatrices(face, new THREE.Matrix4().makeTranslation(0, high / 2, apo + 0.05)), high - 1.5, { lamp: false, depth: 0.06 });
    chunk.add('lantern', new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().makeRotationY(a + Math.PI / 8), new THREE.Matrix4().makeTranslation(0, -0.02, r + 0.05)), (k * 0.37 + 0.13) % 1, { lod: light });
  }
  chunk.addGeo(g);
}

/**
 * The giant tooth of Taiping Ward's dentists: a molar of ivory enamel on an arm out of the wall, four cusps on its
 * crown, two roots under it and its word on the face that looks into the court. `x, y, z` is the middle of its crown
 * where crown meets roots (y), `r` the crown's radius, `out` the way it faces (+1 or -1 along x), `wall` the wall's x.
 */
export function giantTooth(look: Look, chunk: KitChunk, x: number, y: number, z: number, r: number, out: number, wall: number): void {
  const g = new Geo(), ivory = 0xe6dfc8, k = r / 2.5;
  g.at(x, y, z);
  // the crown: a waist where it meets the gum, a full belly, a shoulder; it is deeper along the wall than out from it
  g.push(new THREE.Matrix4().makeScale(0.72, 1, 1));
  g.hex(ivory).surf(S.lacquer).lathe([[1.5 * k, -0.9 * k], [2.05 * k, -0.5 * k], [2.45 * k, 0.5 * k], [2.5 * k, 1.5 * k], [2.2 * k, 2.25 * k], [1.5 * k, 2.6 * k], [0.4 * k, 2.5 * k]], 14);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.sphere(1.25 * k, sx * 1.05 * k, 2.15 * k, sz * 1.1 * k, 9, 6, 0.62);
  // the gum line, in rose
  g.hex(0xb8504a).surf(S.lacquer).lathe([[1.48 * k, -1.0 * k], [1.62 * k, -0.86 * k], [1.56 * k, -0.7 * k]], 14);
  // two roots, splayed, tapering to a blunt point
  g.hex(0xd9cfb2).surf(S.lacquer);
  for (const s of [-1, 1]) {
    g.push(new THREE.Matrix4().makeTranslation(0, -0.8 * k, s * 1.1 * k).multiply(new THREE.Matrix4().makeRotationX(-s * 0.16)));
    g.lathe([[0.18 * k, -2.75 * k], [0.5 * k, -2.5 * k], [0.85 * k, -1.2 * k], [1.0 * k, 0], [0.9 * k, 0.3 * k]], 10);
    g.pop();
  }
  g.pop();
  // the arm out of the wall and the two straps it hangs by
  g.hex(0x2c2e30).surf(S.bareMetal).box(Math.abs(x - wall) + 1.2 * k, 0.22, 0.22, (wall - x) / 2 + out * 0.6 * k, 3.0 * k, 0);
  for (const s of [-1, 1]) g.box(0.08, 0.6 * k, 0.08, 0, 2.75 * k, s * 0.8 * k);
  g.pop();
  chunk.addGeo(g);
  look.sign(chunk, 'dentist-tooth', new THREE.Matrix4().makeRotationY((out * Math.PI) / 2).setPosition(x + out * 1.8 * k, y + 0.95 * k, z), 1.7 * k, { lamp: false, depth: 0.16 });
}

/**
 * A board of the way up out of Dragon Vein: painted tin in a dark iron frame, hung on two straps under a hooded lamp
 * of its own, and a cinnabar arrow at `at` along it (0: at the end it points to). Where it leads is written on the
 * Build's own board over the rest of the tin. Its middle at (x, y, z), `w` by `h`, looking the way `yaw` turns +z;
 * `arrow`: up, or to its reader's left or right.
 */
export function daySign(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, w: number, h: number, arrow: 'on' | 'left' | 'right', at = 0): void {
  const g = new Geo(), V = (a: number, b: number): THREE.Vector3 => new THREE.Vector3(a, b, 0.036);
  g.at(x, y, z, yaw);
  // the frame, the tin, a painted line round it, a bolt in each corner
  g.hex(0x1a211f).surf(S.paintedMetal).box(w + h * 0.16, h * 1.16, 0.1, 0, 0, -0.06);
  // its back: the tin's red underside, and the two iron straps that stiffen it
  g.hex(C.cinnabarDeep).surf(S.paintedMetal).box(w, h, 0.02, 0, 0, -0.115);
  g.hex(0x24201c).surf(S.bareMetal).box(w + h * 0.1, h * 0.07, 0.03, 0, h * 0.26, -0.13).box(w + h * 0.1, h * 0.07, 0.03, 0, -h * 0.26, -0.13);
  g.color(0.6, 0.55, 0.4).surf(S.paintedMetal).box(w, h, 0.06);
  g.hex(C.cinnabarDeep).surf(S.paintedMetal);
  for (const s of [-1, 1]) g.box(w - h * 0.14, h * 0.03, 0.07, 0, s * (h / 2 - h * 0.085), 0, PX | NX).box(h * 0.03, h * 0.83 + h * 0.03, 0.07, s * (w / 2 - h * 0.085), 0, 0, PY | NY);
  g.hex(0x24201c).surf(S.bareMetal);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.box(h * 0.035, h * 0.035, 0.08, sx * (w / 2 - h * 0.035), sy * (h / 2 - h * 0.035), 0);
  // the straps it hangs by, and its lamp: a tin hood on two arms, a tube under it
  for (const s of [-1, 1]) g.box(0.07, 0.9, 0.04, s * w * 0.36, h * 0.58 + 0.45, -0.07).box(0.05, 0.05, 0.42, s * w * 0.2, h * 0.58 + 0.12, 0.13);
  g.hex(0x1a211f).surf(S.paintedMetal).box(w * 0.56, 0.05, 0.36, 0, h * 0.58 + 0.17, 0.26).box(w * 0.56, 0.16, 0.04, 0, h * 0.58 + 0.09, 0.44);
  g.color(2.4, 1.9, 1.1).surf(S.emissive).box(w * 0.5, 0.05, 0.07, 0, h * 0.58 + 0.11, 0.3);
  // the arrow, painted on: a shaft and a head, the way it points
  // (on the end of the board the Build gave it; the words on the other end are a board of the Build's own)
  const a = h * 0.27, side = arrow === 'left' ? -1 : 1, ax = at || side * (w / 2 - h * 0.5);
  const dx = arrow === 'on' ? 0 : side, dy = arrow === 'on' ? 1 : 0, nx = -dy, ny = dx, t = a * 0.24;
  const P = (along: number, off: number): THREE.Vector3 => V(ax + dx * along + nx * off, dy * along + ny * off);
  g.hex(C.cinnabarDeep).surf(S.paintedMetal).quad(P(-a, -t), P(a * 0.2, -t), P(a * 0.2, t), P(-a, t)).quad(P(a * 0.1, -a * 0.72), P(a, 0), P(a, 0), P(a * 0.1, a * 0.72));
  g.pop();
  chunk.addGeo(g);
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  look.lamp({ x: x + sin * 1.1, y: y + h * 0.5, z: z + cos * 1.1, r: 1, g: 0.86, b: 0.62, power: 8 + w, radius: 7 + w * 0.4 });
}

/**
 * A noodle seller's great bowl, hung over his stall: a cinnabar bowl on a foot with a gilt rim and two gilt lines,
 * broth and a heap of noodles in it, and a pair of chopsticks lifting a hank of them out. Middle at (x, z), from `lo`
 * (under its foot) to `hi` (its rim), `r` at the rim.
 */
export function noodleBowl(chunk: KitChunk, x: number, z: number, lo: number, hi: number, r: number, seed: number): void {
  const g = new Geo(), h = hi - lo, R = rng(Math.floor(seed * 9973) + 5);
  g.at(x, lo, z);
  g.hex(C.cinnabar).surf(S.lacquer).lathe([[r * 0.5, 0], [r * 0.52, h * 0.16], [r * 0.6, h * 0.24], [r * 0.82, h * 0.5], [r * 0.95, h * 0.78], [r, h * 0.97]], 18);
  g.cyl(r * 0.5, r * 0.5, 0.04, 14, 0, 0, 0, 'y', true);
  g.hex(C.gold).surf(S.gold).lathe([[r * 1.0, h * 0.95], [r * 1.03, h * 0.99], [r * 0.96, h * 1.01]], 18).lathe([[r * 0.84, h * 0.52], [r * 0.875, h * 0.56]], 18).lathe([[r * 0.505, 0.02], [r * 0.525, h * 0.15]], 18);
  // broth to near the rim
  g.hex(0xa8742c).surf(S.lacquer).cyl(r * 0.95, r * 0.95, 0.04, 18, 0, h * 0.9, 0, 'y', true);
  // the noodles: loops heaped in the middle
  g.hex(0xe9d596).surf(S.plaster);
  for (let i = 0; i < 16; i++) {
    const a = R() * Math.PI * 2, d = R() * r * 0.4, rx = r * (0.2 + R() * 0.22), rz = r * (0.14 + R() * 0.2), up = h * (0.93 + (1 - d / (r * 0.4)) * 0.1 + R() * 0.03), tw = R() * Math.PI, pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 10; j++) { const t = (j / 10) * Math.PI * 2, px = Math.cos(t) * rx, pz = Math.sin(t) * rz; pts.push(V3(Math.cos(a) * d + px * Math.cos(tw) - pz * Math.sin(tw), up + Math.sin(t * 2 + i) * 0.05, Math.sin(a) * d + px * Math.sin(tw) + pz * Math.cos(tw))); }
    g.tube(pts, r * 0.03, 5);
  }
  // chopsticks from over the rim down into the heap, and the hank they lift
  const tip = V3(-r * 0.05, h * 1.5, 0), end = V3(r * 1.15, h * 2.35, r * 0.25);
  g.hex(0x6a1a10).surf(S.lacquer);
  for (const s of [-1, 1]) g.tube([V3(tip.x, tip.y, tip.z + s * r * 0.05), V3(end.x, end.y, end.z + s * r * 0.11)], r * 0.028, 6, true);
  g.hex(0xe9d596).surf(S.plaster);
  for (let i = 0; i < 7; i++) {
    const s = (i / 6 - 0.5) * r * 0.2, fx = (R() - 0.5) * r * 0.5, fz = (R() - 0.5) * r * 0.5, sway = (R() - 0.5) * r * 0.2;
    g.tube([V3(fx, h * 0.96, fz), V3(fx * 0.6 + sway, h * 1.14, fz * 0.6), V3(tip.x + sway * 0.5, h * 1.34, s * 0.8), V3(tip.x + r * 0.06, tip.y + 0.04, s), V3(tip.x + r * 0.14 + R() * 0.1, tip.y - h * 0.1, s + sway * 0.3)], r * 0.03, 5);
  }
  g.pop();
  chunk.addGeo(g);
}

// Bent cane hoops stretch a skin of silk. Vertex colours carry the shadow
// of each hoop through the paper instead of laying coplanar strips over it.
function silk(g: Geo, r: number, lo: number, h: number, phone: boolean): void {
  const seams = 12, width = seams * (phone ? 2 : 5), rings = phone ? 17 : 27;
  const start = g.vertexCount, steps = phone ? 2 : 3, height = rings * steps;
  const radius = (v: number) => r * (.541 + .557 * Math.pow(4 * v * (1 - v), .646));
  const y = (v: number) => lo + h * (.03 + .94 * v);
  g.surf(S.emissive).grid(width, height, (u, v, p) => {
    const a = u * Math.PI * 2, swell = Math.sin(a * seams / 2);
    const size = radius(v) + .037 * swell * swell;
    p.set(Math.sin(a) * size, y(v), Math.cos(a) * size);
  }, r * Math.PI * 2, h);
  for (let j = 0; j <= height; j++) {
    const v = j / height, core = Math.sin(v * Math.PI);
    const hoop = (j % steps === 0 ? .595 : 1) * (.92 + .08 * Math.cos(.583 * j));
    for (let i = 0; i <= width; i++) {
      const a = i * Math.PI * 2 / width, seam = Math.sin(a * seams / 2);
      const k = (start + j * (width + 1) + i) * 4;
      const fire = .76 + .24 * Math.cos(a * 3 + v - .51);
      const light = (.66 + .34 * seam * seam) * hoop * (.32 + core);
      g.col[k] = (1.65 + 1.08 * fire) * light;
      g.col[k + 1] = (.021 + .177 * core * fire * fire) * light;
      g.col[k + 2] = .018 * light;
    }
  }
  for (let i = 0; i < seams; i++) {
    const a = i * Math.PI * 2 / seams;
    const span = phone ? 10 : 14;
    const cord = Array.from({ length: span + 1 }, (_, j) => {
      const v = j / span, size = radius(v) + .017;
      return V3(Math.sin(a) * size, y(v), Math.cos(a) * size);
    });
    g.hex(0x852511).surf(S.lacquer).tube(cord, .032, 4);
    if (!phone) for (const j of [1, span - 1]) {
      const p = cord[j];
      g.hex(0xeabb55).surf(S.gold).sphere(.085, p.x, p.y, p.z, 5, 3, 1.44);
    }
  }
  const facets = phone ? 12 : 24;
  for (const end of [lo, lo + h]) {
    g.hex(C.cinnabarDeep).surf(S.lacquer).cyl(r * .586, r * .586, h * .09, facets, 0, end - h * .045);
    for (const d of [-1, 1]) g.hex(C.gold).surf(S.gold)
      .cyl(r * .605, r * .605, .094, facets, 0, end + h * d * .036 - .047);
    for (let i = 0; i < seams; i++) {
      g.at(0, end, 0, i * Math.PI * 2 / seams);
      g.hex(C.gold).surf(S.gold).box(.167, h * .068, .07, 0, 0, r * .581);
      if (!phone) g.hex(0xffd381).sphere(.055, 0, 0, r * .602, 6, 4);
      g.pop();
    }
  }
}

/** Lantern with turned brass caps, a knot and a brush of gilt silk cords. */
export function greatLantern(chunk: KitChunk, x: number, z: number, lo: number, hi: number, r: number, phone = false): void {
  const g = new Geo(), h = hi - lo;
  g.at(x, 0, z);
  silk(g, r, lo, h, phone);
  g.hex(C.gold).surf(S.gold).sphere(r * .16, 0, lo - h * .12, 0, 12, 6);
  g.hex(0xb01a0c).surf(S.cloth).lathe([[r * .16, lo - h * .48], [r * .211, lo - h * .22], [r * .05, lo - h * .14]], 12);
  g.hex(C.bronze).surf(S.bareMetal).cyl(.169, .124, h * .115, 8, 0, lo - h * .141);
  for (let i = 0; i < 12; i += phone ? 2 : 1) {
    g.at(0, lo, 0, i * Math.PI / 6);
    g.hex(i % 3 ? C.cinnabar : 0xd09238).surf(S.cloth).tube([
      V3(0, -h * .166, r * .114), V3(0, -h * .248, r * .233), V3(.04, -h * (.455 + .024 * (i % 4)), r * .201),
    ], .041, 4);
    g.pop();
  }
  g.pop();
  chunk.addGeo(g);
}

/** A dragon post of the Square's heart: a stone plinth, a bronze dragon wound up a drum, its pearl in gilt on top. */
export function dragonPost(chunk: KitChunk, x: number, y: number, z: number, yaw: number, wide: number): void {
  const g = new Geo(), w = wide;
  g.at(x, y, z, yaw);
  g.hex(C.stone).surf(S.stone).box(w, 0.2, w, 0, 0.1, 0, NY).box(w * 0.84, 0.34, w * 0.84, 0, 0.37, 0, NY);
  g.hex(C.stonePale).surf(S.stone).lathe([[w * 0.36, 0.54], [w * 0.44, 0.62], [w * 0.3, 0.7], [w * 0.26, 1.16], [w * 0.34, 1.24], [w * 0.2, 1.3]], 10);
  const path: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * Math.PI * 3.2; path.push(V3(Math.cos(a) * w * 0.33, 0.66 + t * 0.56, Math.sin(a) * w * 0.33)); }
  g.hex(C.bronze).surf(S.bareMetal).tube(path, 0.065, 6, true);
  const head = path[path.length - 1];
  g.sphere(0.11, head.x, head.y + 0.04, head.z, 6, 4, 0.8, 1.3, 1);
  g.hex(C.gold).surf(S.gold).sphere(0.15, 0, 1.44, 0, 8, 6);
  g.pop();
  chunk.addGeo(g);
}

/** A hand cart, its shafts along +x: a plank bed on two spoked wheels, baskets of whatever its owner sells. */
export function handCart(chunk: KitChunk, x: number, y: number, z: number, yaw: number, seed: number): void {
  const g = new Geo(), r = rng(Math.floor(seed * 7919) + 5);
  g.at(x, y, z, yaw);
  g.hex(C.timberPale).surf(S.timber).box(2.0, 0.08, 1.0, 0, 0.66, 0);
  for (const s of [-1, 1]) { g.box(2.0, 0.22, 0.05, 0, 0.8, s * 0.48); g.box(0.07, 0.07, 0.07, 0.95, 0.3, s * 0.36); }
  g.box(0.05, 0.22, 0.96, -0.98, 0.8, 0);
  g.hex(C.timber).surf(S.timber);
  for (const s of [-1, 1]) { g.tube([V3(0.2, 0.62, s * 0.42), V3(1.75, 0.82, s * 0.4)], 0.035, 5, true); g.box(0.06, 0.6, 0.06, 0.92, 0.33, s * 0.36); }
  // wheels: an iron tyre, a hub, six spokes
  for (const s of [-1, 1]) {
    g.hex(C.iron).surf(S.paintedMetal).cyl(0.44, 0.44, 0.06, 14, 0, 0.44, s * 0.56 - 0.03, 'z', true);
    g.hex(C.cinnabar).surf(S.lacquer).cyl(0.36, 0.36, 0.07, 12, 0, 0.44, s * 0.56 - 0.035, 'z', true);
    g.hex(C.gold).surf(S.gold).cyl(0.08, 0.08, 0.12, 8, 0, 0.44, s * 0.56 - 0.06, 'z', true);
  }
  g.hex(C.timber).surf(S.timber).cyl(0.035, 0.035, 1.16, 6, 0, 0.44, -0.58, 'z', false);
  // the load: three baskets heaped, each with one thing
  for (let i = 0; i < 3; i++) {
    const bx = -0.62 + i * 0.6, c = FRUIT[Math.floor(r() * FRUIT.length)];
    g.hex(C.wicker).surf(S.timber).lathe([[0.2, 0.7], [0.27, 0.98], [0.25, 0.98], [0.19, 0.74]], 9, bx, 0, (r() - 0.5) * 0.2);
    g.color(c[0], c[1], c[2]).surf(S.foliage).sphere(0.24, bx, 1.0, 0, 7, 4, 0.55);
    for (let j = 0; j < 4; j++) g.sphere(0.075, bx + (r() - 0.5) * 0.3, 1.08 + r() * 0.05, (r() - 0.5) * 0.3, 5, 3);
  }
  g.pop();
  chunk.addGeo(g);
}

/** a clock's face on the plane z = 0 looking along +z: a pale dial in a gilt rim, twelve marks, two hands at `at` o'clock */
function dial(g: Geo, r: number, at: number): void {
  g.hex(C.gold).surf(S.gold).cyl(r * 1.08, r * 1.08, 0.05, 20, 0, 0, -0.01, 'z', true);
  g.hex(C.dial).surf(S.paper).cyl(r, r, 0.03, 20, 0, 0, 0.04, 'z', true);
  g.hex(C.ink).surf(S.paintedMetal);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.at(Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.86, 0.075, 0, 0, -a); g.box(r * (i % 3 ? 0.035 : 0.06), r * (i % 3 ? 0.1 : 0.17), 0.02); g.pop(); }
  const hand = (a: number, len: number, w: number): void => { g.at(0, 0, 0.09, 0, 0, -a); g.box(w, len, 0.02, 0, len * 0.42, 0); g.pop(); };
  hand((at / 12) * 6.283, r * 0.5, r * 0.07);
  hand(((at * 12) % 12 / 12) * 6.283, r * 0.78, r * 0.045);
  g.hex(C.gold).surf(S.gold).cyl(r * 0.07, r * 0.07, 0.04, 8, 0, 0, 0.09, 'z', true);
}

/** The clock tower: a stone foot, a painted shaft with stone corners, four faces under a tiled roof. `s` is its mark's size. */
export function clockTower(chunk: KitChunk, x: number, y: number, z: number, yaw: number, s: readonly [number, number, number]): void {
  const g = new Geo(), w = s[0], h = s[1], sw = w * 0.7, head = w, hy = h * 0.69, hh = h * 0.225, top = hy + hh;
  g.at(x, y, z, yaw);
  g.hex(C.stone).surf(S.stone).box(w * 1.22, 0.3, w * 1.22, 0, 0.15, 0, NY).box(w * 1.02, 0.3, w * 1.02, 0, 0.45, 0, NY).box(sw * 1.12, 1.1, sw * 1.12, 0, 1.15, 0, NY);
  g.hex(C.ochre).surf(S.plaster).box(sw, hy - 1.7, sw, 0, 1.7 + (hy - 1.7) / 2, 0, NY);
  // stone at the corners, a cinnabar band a third of the way up, a door at the foot
  g.hex(C.stonePale).surf(S.stone);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.3, hy - 1.7, 0.3, sx * (sw / 2 - 0.1), 1.7 + (hy - 1.7) / 2, sz * (sw / 2 - 0.1), NY);
  g.hex(C.cinnabar).surf(S.lacquer).box(sw + 0.08, 0.34, sw + 0.08, 0, hy * 0.42, 0);
  g.hex(C.gold).surf(S.gold).box(sw + 0.12, 0.06, sw + 0.12, 0, hy * 0.42 + 0.2, 0).box(sw + 0.12, 0.06, sw + 0.12, 0, hy * 0.42 - 0.2, 0);
  g.hex(C.cinnabarDeep).surf(S.lacquer).box(0.9, 1.9, 0.08, 0, 2.65, sw / 2 + 0.02);
  // the cornice the head stands on, stepping out; the head; a face a side
  g.hex(C.stonePale).surf(S.stone).box(sw + 0.4, 0.26, sw + 0.4, 0, hy - 0.4, 0).box(head + 0.3, 0.3, head + 0.3, 0, hy - 0.12, 0);
  g.hex(C.cream).surf(S.plaster).box(head, hh, head, 0, hy + hh / 2, 0);
  for (let i = 0; i < 4; i++) { g.at(0, hy + hh / 2, 0, (i * Math.PI) / 2); g.at(0, 0, head / 2); dial(g, Math.min(head, hh) * 0.36, 10.17); g.pop(); g.pop(); }
  g.hex(C.cinnabar).surf(S.lacquer).box(head + 0.5, 0.24, head + 0.5, 0, top + 0.1, 0);
  g.at(0, top + 0.22, 0);
  roofTier(g, head / 2 + 0.75, head / 2 + 0.75, 0.12, h * 0.11, 0.5, C.jade, C.gold);
  g.hex(C.gold).surf(S.gold).sphere(0.28, 0, h * 0.11 + 0.3, 0, 8, 6);
  g.pop();
  g.pop();
  chunk.addGeo(g);
}

/** A clock on a post, a face each way along z: iron painted jade, a round case, a small roof over it. */
export function postClock(chunk: KitChunk, x: number, y: number, z: number, yaw: number, h: number): void {
  const g = new Geo(), cy = h - 0.75;
  g.at(x, y, z, yaw);
  g.hex(C.stone).surf(S.stone).box(0.7, 0.3, 0.7, 0, 0.15, 0, NY);
  g.hex(C.jadeDeep).surf(S.paintedMetal).lathe([[0.2, 0.3], [0.2, 0.55], [0.1, 0.75], [0.085, cy - 0.9], [0.13, cy - 0.78], [0.08, cy - 0.66]], 8);
  g.cyl(0.62, 0.62, 0.36, 18, 0, cy, -0.18, 'z', true);
  for (const s of [1, -1]) { g.at(0, cy, 0, s > 0 ? 0 : Math.PI); g.at(0, 0, 0.17); dial(g, 0.52, 3.6); g.pop(); g.pop(); }
  g.hex(C.gold).surf(S.gold).sphere(0.1, 0, cy + 0.74, 0, 6, 4);
  g.pop();
  chunk.addGeo(g);
}

/**
 * Auntie Seven's tea stall: its front along +z. A long timber counter under a striped cloth on cinnabar posts, urns
 * and steamers on the counter, jars on the shelves behind, lanterns along the front, stools before it. `s` is its
 * mark's size: across, up, and from back to front.
 */
export function teaStall(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, s: readonly [number, number, number], light: boolean): void {
  // (the Build gives the size in the world's axes: the long side is whichever is longer)
  const g = new Geo(), wide = Math.max(s[0], s[2]) - 1, deep = Math.min(s[0], s[2]), hw = wide / 2, front = 1.3, back = -deep / 2 - 0.3, r = rng(77);
  g.at(x, y, z, yaw);
  // the counter: planks, a stone top with a lip
  g.hex(C.timber).surf(S.timber).box(wide, 0.92, 0.6, 0, 0.46, front, NY);
  g.hex(C.timberPale).surf(S.timber);
  for (let i = 0, n = Math.round(wide / 0.9); i < n; i++) g.box(0.06, 0.8, 0.03, -hw + (i + 0.5) * (wide / n), 0.46, front + 0.31);
  g.hex(C.stonePale).surf(S.stone).box(wide + 0.16, 0.07, 0.76, 0, 0.955, front);
  // the back wall: boards, three shelves of jars
  g.hex(C.timber).surf(S.timber).box(wide, 2.9, 0.12, 0, 1.45, back, NY).box(0.12, 2.9, front - back, -hw, 1.45, (front + back) / 2, NY);
  g.hex(C.timberPale).surf(S.timber);
  for (const sy of [1.3, 1.85, 2.4]) g.box(wide - 0.3, 0.05, 0.32, 0, sy, back + 0.2);
  for (const sy of [1.3, 1.85, 2.4]) for (let i = 0, n = light ? 6 : 14; i < n; i++) {
    const jx = -hw + 0.5 + (i + r() * 0.4) * ((wide - 1) / n), c = [C.jade, C.cinnabarDeep, C.cream, C.bronze, C.ochre][Math.floor(r() * 5)];
    g.hex(c).surf(S.tile).lathe([[0.09, sy + 0.03], [0.12, sy + 0.14], [0.11, sy + 0.3], [0.06, sy + 0.36], [0.07, sy + 0.4]], 6, jx, 0, back + 0.2);
  }
  // on the counter: two bronze urns with a tap, stacks of bamboo steamers, cups in a row
  for (const ux of [-hw * 0.55, hw * 0.18]) {
    g.hex(C.bronze).surf(S.bareMetal).lathe([[0.2, 0.99], [0.27, 1.1], [0.3, 1.45], [0.22, 1.7], [0.12, 1.76], [0.14, 1.84]], 10, ux, 0, front - 0.05);
    g.hex(C.gold).surf(S.gold).cyl(0.02, 0.02, 0.16, 5, ux, 1.16, front + 0.2, 'z', true);
  }
  for (const [sx, n] of [[-hw * 0.2, 3], [hw * 0.55, 4], [hw * 0.8, 2]] as const) for (let i = 0; i < n; i++) {
    g.hex(C.wicker).surf(S.timber).cyl(0.26, 0.26, 0.13, 12, sx, 0.99 + i * 0.14, front - 0.02, 'y', i === n - 1);
    g.hex(C.timber).surf(S.timber).cyl(0.268, 0.268, 0.03, 12, sx, 1.04 + i * 0.14, front - 0.02, 'y', false);
  }
  g.hex(C.dial).surf(S.tile);
  for (let i = 0; i < (light ? 4 : 9); i++) g.cyl(0.035, 0.045, 0.07, 6, -hw * 0.95 + i * 0.16, 0.99, front + 0.16);
  // posts on stone feet, a beam along the front and one along the back
  const ph = s[1] - 0.25, eave = ph, ridge = ph + 0.7, reach = front + 0.9;
  for (const px of [-hw, 0, hw]) {
    g.hex(C.stone).surf(S.stone).box(0.34, 0.3, 0.34, px, 0.15, reach - 0.25, NY);
    g.hex(C.cinnabar).surf(S.lacquer).cyl(0.085, 0.075, eave - 0.3, 8, px, 0.3, reach - 0.25, 'y', false);
  }
  g.hex(C.cinnabarDeep).surf(S.lacquer).box(wide + 0.5, 0.12, 0.12, 0, eave, reach - 0.25).box(wide + 0.5, 0.12, 0.12, 0, ridge, back);
  // the cloth: cinnabar and cream by turns, sagging between the beams, a scalloped fall along the front
  const stripes = light ? 6 : Math.round(wide / 0.8), sw = (wide + 0.9) / stripes;
  for (let i = 0; i < stripes; i++) {
    g.hex(i % 2 ? C.clothCream : C.cinnabar).surf(S.cloth);
    const x0 = -hw - 0.45 + i * sw;
    g.grid(1, light ? 3 : 5, (u, t, o) => { const zz = back - 0.25 + t * (reach + 0.1 - back + 0.25); o.set(x0 + u * sw, ridge + (eave - ridge) * t - Math.sin(t * Math.PI) * 0.14 + 0.08, zz); }, sw, reach - back, true);
    g.grid(1, 1, (u, t, o) => { o.set(x0 + u * sw, eave + 0.08 - t * (0.3 + (i % 2) * 0.06), reach + 0.1 + t * 0.03); }, sw, 0.3, true);
  }
  g.pop();
  chunk.addGeo(g);
  // lanterns under the front beam, stools before the counter
  const put = (lx: number, ly: number, lz: number): THREE.Matrix4 => xform(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, y + ly, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz, yaw);
  for (let i = 0, n = light ? 3 : 5; i < n; i++) chunk.add('lantern', put(-hw + (i + 0.5) * (wide / n), eave - 0.08, reach - 0.25), (i * 0.37 + 0.2) % 1, { lod: light });
  for (let i = 0, n = light ? 3 : 6; i < n; i++) chunk.add('stool', put(-hw + 0.6 + i * ((wide - 1.2) / (n - 1)), 0, front + 0.85 + (i % 2) * 0.12), (i * 0.61 + 0.1) % 1);
  look.sign(chunk, 'teahouse', put(0, eave + 0.86, reach - 0.2), 1.35, { lamp: false, depth: 0.16 });
}

/** what a gate is made of: painted iron (a railway's), or stone under a tiled roof */
export type PortalStyle = 'iron' | 'stone';
/**
 * A gate that is not a paifang, on the Build's own piers: `cols` are where they stand along its width, `beams` the
 * undersides of its lintels from the lowest up, `top` its height. The board with `sign` hangs between the two
 * highest things it has; lanterns hang under the lowest lintel.
 */
export function portal(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, o: { style: PortalStyle; cols: readonly number[]; pier: number; beams: readonly number[]; top: number; sign?: string; lanterns?: number }): void {
  const g = new Geo(), mesh = new Geo(), lo = Math.min(...o.cols), hi = Math.max(...o.cols), span = hi - lo, mid = (lo + hi) / 2, pw = o.pier, iron = o.style === 'iron';
  const low = o.beams[0], high = o.beams[o.beams.length - 1], lh = iron ? Math.max(0.5, Math.min(1.1, o.top * 0.06)) : 0.95;
  g.at(x, y, z, yaw);
  for (const cx of o.cols) {
    g.hex(C.stone).surf(S.stone).box(pw * 1.5, 0.4, pw * 1.5, cx, 0.2, 0, NY).box(pw * 1.26, 1.1, pw * 1.26, cx, 0.95, 0, NY);
    if (iron) {
      // a riveted box column: plates between four angle irons, a collar under each lintel
      g.hex(C.jade).surf(S.paintedMetal).box(pw * 0.86, o.top - 1.5, pw * 0.86, cx, 1.5 + (o.top - 1.5) / 2, 0, NY);
      g.hex(C.jadeDeep).surf(S.paintedMetal);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(pw * 0.16, o.top - 1.5, pw * 0.16, cx + sx * pw * 0.43, 1.5 + (o.top - 1.5) / 2, sz * pw * 0.43, NY);
      for (let yy = 3; yy < o.top - 1; yy += 2.6) g.box(pw * 1.04, 0.14, pw * 1.04, cx, yy, 0);
    } else {
      g.hex(C.stonePale).surf(S.stone).box(pw, o.top - 1.5, pw, cx, 1.5 + (o.top - 1.5) / 2, 0, NY);
      g.hex(C.stone).surf(S.stone).box(pw * 1.2, 0.3, pw * 1.2, cx, low - 0.15, 0);
    }
  }
  const lw = span + pw * (iron ? 1.1 : 1.9);
  for (const by of o.beams) {
    if (iron) {
      // a girder: a web between two flanges, gilt along its edges
      g.hex(C.cinnabar).surf(S.paintedMetal).box(lw, lh, pw * 0.3, mid, by + lh / 2, 0);
      g.hex(C.cinnabarDeep).surf(S.paintedMetal).box(lw, 0.1, pw * 0.8, mid, by + 0.05, 0).box(lw, 0.1, pw * 0.8, mid, by + lh - 0.05, 0);
      for (let i = 0, n = Math.round(lw / 1.1); i <= n; i++) g.box(0.07, lh - 0.2, pw * 0.5, mid - lw / 2 + (i * lw) / n, by + lh / 2, 0);
    } else {
      g.hex(C.stonePale).surf(S.stone).box(lw, lh, pw * 1.1, mid, by + lh / 2, 0);
      g.hex(C.stone).surf(S.stone).box(lw + 0.3, 0.16, pw * 1.3, mid, by + lh + 0.08, 0);
    }
  }
  // knee braces from the piers to the lowest lintel
  if (iron) for (const [cx, s] of [[lo, 1], [hi, -1]] as const) { g.hex(C.jadeDeep).surf(S.paintedMetal); for (const sz of [-1, 1]) g.tube([V3(cx + s * pw * 0.4, low - span * 0.14, sz * pw * 0.3), V3(cx + s * span * 0.16, low + 0.05, sz * pw * 0.3)], 0.07, 5); }
  if (iron && o.beams.length > 1) {
    // lattice between the two lintels, either side of the board
    const y0 = low + lh, y1 = high, bw = Math.min(span * 0.62, (y1 - y0) * 3.4);
    mesh.at(x, y, z, yaw);
    mesh.hex(C.jadeDeep).surf(MESH.lattice as never);
    for (const [a, b] of [[lo + pw * 0.4, mid - bw / 2 - 0.2], [mid + bw / 2 + 0.2, hi - pw * 0.4]]) if (b - a > 0.4) mesh.quad(V3(a, y0, 0), V3(b, y0, 0), V3(b, y1, 0), V3(a, y1, 0), b - a, y1 - y0);
    mesh.pop();
  } else if (!iron) {
    // a tiled roof on the stone lintel, a pearl on its ridge
    const rise = Math.max(0.8, o.top - high - lh - 0.2);
    g.at(mid, high + lh + 0.16, 0);
    roofTier(g, lw / 2 + 0.5, pw * 0.65 + 0.7, lw / 2 * 0.86, rise, 0.5, C.jade, C.gold);
    g.hex(C.gold).surf(S.gold).sphere(0.22, 0, rise + 0.3, 0, 8, 6);
    g.pop();
  }
  g.pop();
  chunk.addGeo(g);
  if (mesh.vertexCount) chunk.addGeo(mesh, undefined, 0, [1, 1, 1], 'mesh', true);
  const put = (lx: number, ly: number): THREE.Matrix4 => xform(x + Math.cos(yaw) * lx, y + ly, z - Math.sin(yaw) * lx, yaw);
  if (o.sign) {
    // between the lintels where there are two; standing on an iron one; on the face of a stone one
    const two = o.beams.length > 1, over = !two && iron && o.top - low - lh > 0.6;
    const room = two ? high - low - lh : over ? o.top - low - lh : lh * 0.86, by = two ? (low + lh + high) / 2 : over ? low + lh + room / 2 : low + lh / 2;
    const r = look.atlas.rect(o.sign), bh = Math.min(room * 0.84, (span * 0.66) / r.aspect);
    look.sign(chunk, o.sign, put(mid, by), bh, { lamp: false, depth: pw * (two ? 0.34 : over ? 0.3 : 1.1) + 0.12 });
  }
  for (let i = 0, n = o.lanterns ?? Math.max(2, Math.round(span / 3.6)); i < n; i++) chunk.add('lantern', put(lo + (span * (i + 0.5)) / n, low), (i * 0.37 + 0.11) % 1);
}

/** A pier of the railway: a stone foot, a cinnabar iron column with gilt collars, a head that spreads under the beam. */
export function railPier(chunk: KitChunk, x: number, y: number, z: number, yaw: number, s: readonly [number, number, number], head: number): void {
  const g = new Geo(), w = s[0], h = s[1];
  g.at(x, y, z, yaw);
  g.hex(C.stone).surf(S.stone).box(w * 1.4, 0.5, w * 1.4, 0, 0.25, 0, NY).box(w * 1.16, 0.3, w * 1.16, 0, 0.65, 0, NY);
  g.hex(C.cinnabar).surf(S.lacquer).cyl(w * 0.48, w * 0.42, h - 1.75, 8, 0, 0.8, 0, 'y', false);
  g.hex(C.gold).surf(S.gold).cyl(w * 0.54, w * 0.54, 0.12, 8, 0, 0.86, 0, 'y', false).cyl(w * 0.5, w * 0.5, 0.1, 8, 0, h - 1.2, 0, 'y', false);
  // the head: a cap on the column, the cross beam, a bracket under each arm, a gilt boss on each end
  g.hex(C.cinnabarDeep).surf(S.lacquer).box(w * 1.1, 0.3, w * 1.1, 0, h - 0.8, 0).box(head, 0.5, w * 1.25, 0, h - 0.3, 0);
  g.hex(C.jadeDeep).surf(S.paintedMetal);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.tube([V3(sx * w * 0.4, h - 1.5, sz * w * 0.3), V3(sx * w * 0.75, h - 1.0, sz * w * 0.3), V3(sx * (head / 2 - 0.12), h - 0.56, sz * w * 0.3)], 0.07, 5);
  g.hex(C.gold).surf(S.gold);
  for (const sx of [-1, 1]) g.cyl(0.16, 0.16, 0.08, 8, sx * (head / 2) - 0.04, h - 0.3, 0, 'x', true);
  g.pop();
  chunk.addGeo(g);
}

/** The railway's beam, along z from its mark: a pale girder on a flange, a rib every six metres, a cinnabar band, the rail on top. */
export function railBeam(chunk: KitChunk, x: number, y: number, z: number, yaw: number, wide: number, lo: number, hi: number, len: number): void {
  const g = new Geo(), tall = hi - lo, n = Math.max(1, Math.round(len / 6));
  g.at(x, y, z, yaw);
  g.hex(C.girder).surf(S.concrete).box(wide, tall, len, 0, lo + tall / 2, 0);
  g.box(wide * 1.22, 0.2, len, 0, lo + 0.1, 0).box(wide * 1.3, 0.16, len, 0, hi - 0.08, 0);
  for (let i = 0; i <= n; i++) g.box(wide * 1.16, tall - 0.3, 0.3, 0, lo + tall / 2, -len / 2 + (i * len) / n);
  g.hex(C.cinnabar).surf(S.lacquer).box(wide * 1.03, tall * 0.16, len, 0, lo + tall * 0.66, 0);
  g.hex(C.iron).surf(S.bareMetal).box(0.34, 0.16, len, 0, hi + 0.08, 0);
  g.pop();
  chunk.addGeo(g);
}

/** A bench, its length along x and its back to -z: timber slats on two iron ends painted jade. */
export function bench(chunk: KitChunk, x: number, y: number, z: number, yaw: number, len: number): void {
  const g = new Geo();
  g.at(x, y, z, yaw);
  g.hex(C.jadeDeep).surf(S.paintedMetal);
  for (const sx of [-1, 1]) {
    const ex = sx * (len / 2 - 0.18);
    g.box(0.07, 0.44, 0.07, ex, 0.22, 0.24).box(0.07, 0.92, 0.07, ex, 0.46, -0.26).box(0.07, 0.07, 0.6, ex, 0.4, 0).box(0.07, 0.05, 0.5, ex, 0.62, 0.02);
  }
  g.hex(C.timberPale).surf(S.timber);
  for (let i = 0; i < 4; i++) g.box(len, 0.04, 0.11, 0, 0.46, -0.2 + i * 0.14);
  for (let i = 0; i < 3; i++) g.box(len, 0.1, 0.035, 0, 0.6 + i * 0.14, -0.27 - i * 0.012);
  g.pop();
  chunk.addGeo(g);
}

/** A booth, its window to +z: painted boards to the waist, glass over a counter, a tiled roof, its word on the eave. */
export function booth(look: Look, chunk: KitChunk, x: number, y: number, z: number, yaw: number, s: readonly [number, number, number], sign: string): void {
  const g = new Geo(), w = s[0], d = s[2], h = Math.min(s[1], 2.7), hw = w / 2, hd = d / 2;
  g.at(x, y, z, yaw);
  g.hex(C.stone).surf(S.stone).box(w + 0.3, 0.16, d + 0.3, 0, 0.08, 0, NY);
  g.hex(C.jade).surf(S.timber).box(w, 1.0, d, 0, 0.66, 0, NY);
  g.hex(C.jadeDeep).surf(S.timber);
  for (let i = 0, n = Math.round(w / 0.5); i <= n; i++) g.box(0.05, 0.9, 0.03, -hw + (i * w) / n, 0.66, hd + 0.015);
  // glass on three sides between corner posts, a counter under the window
  g.hex(C.glass).surf(S.tile).box(w - 0.12, h - 1.16, d - 0.12, 0, 1.16 + (h - 1.16) / 2, 0, NY);
  g.hex(C.cinnabar).surf(S.lacquer);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.14, h - 0.16, 0.14, sx * (hw - 0.07), 0.16 + (h - 0.16) / 2, sz * (hd - 0.07), NY);
  for (let i = 1, n = Math.round(w / 1.0); i < n; i++) g.box(0.06, h - 1.16, 0.06, -hw + (i * w) / n, 1.16 + (h - 1.16) / 2, hd - 0.03);
  g.hex(C.timberPale).surf(S.timber).box(w * 0.7, 0.05, 0.34, 0, 1.18, hd + 0.12);
  g.hex(C.cinnabarDeep).surf(S.lacquer).box(w + 0.2, 0.2, d + 0.2, 0, h - 0.1, 0);
  g.at(0, h, 0);
  roofTier(g, hw + 0.55, hd + 0.55, hw * 0.5, 0.75, 0.3, C.jade, C.gold);
  g.pop();
  g.pop();
  chunk.addGeo(g);
  const r = look.atlas.rect(sign), bh = Math.min(0.4, (w * 0.5) / r.aspect);
  look.sign(chunk, sign, xform(x + Math.sin(yaw) * (hd + 0.12), y + h - 0.36, z + Math.cos(yaw) * (hd + 0.12), yaw), bh, { lamp: false, depth: 0.06 });
}
