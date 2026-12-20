// The city past the hand-built places: the plan's plain blocks (places/massing.ts hands them over as data) as one
// mesh in the look's shell material. So a far tower is painted, has windows, takes the sun and the far shadow and
// throws one, and costs one draw.
import * as THREE from 'three/webgpu';
import { TONES } from '../world/mesh';
import { rng } from './rng';

type V3 = readonly [number, number, number];
/** a wall, floor, roof or deck: a box, turned by `basis` when it lies along a link */
export interface FarWall { at: V3; size: V3; tint: number; basis?: readonly [V3, V3, V3] }
/** a piece of a landmark's outline: a box or a drum (a drum stands along y unless `axis` says x or z) */
export interface FarMark { at: V3; size: V3; hex: number; drum?: boolean; axis?: 'x' | 'z' }

const FACES: readonly [n: V3, u: V3, v: V3][] = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];

/** in `tint`'s fourth byte, on top of the tone: this wall's three colour bytes are measures and not a colour */
export const FAR_CODED = 64;
/** metres to a step of those measures */
export const FAR_STEP = 2;

/** how far the plain city keeps behind the plane it was planned on: what is built by hand stands on that plane, and two
 *  faces in one plane flicker, each winning the pixel by turns (0.08 m holds to some 300 m with the lens's near end at 0.1) */
export const BEHIND = 0.08, STEP_BEHIND = 0.05;
const thinOf = (w: FarWall): number => w.size.indexOf(Math.min(...w.size));
/** For each block, how much thinner it is drawn on both its broad sides: BEHIND, and a step more for each other block that
 *  has a broad side in the same plane and lies over it. Only the thin way, so that pieces of one deck still meet. */
export function setBack(walls: readonly FarWall[]): number[] {
  const back: number[] = [], planes = new Map<string, number[]>();
  walls.forEach((w, i) => {
    const k = thinOf(w), taken = new Set<number>(), keys = [-1, 1].map((e) => `${k}|${Math.round((w.at[k] + (e * w.size[k]) / 2) * 50)}`);
    if (!w.basis) for (const key of keys) {
      for (const j of planes.get(key) ?? []) if ([0, 1, 2].every((a) => a === k || Math.abs(w.at[a] - walls[j].at[a]) < (w.size[a] + walls[j].size[a]) / 2 - 0.05)) taken.add(back[j]);
      const l = planes.get(key); if (l) l.push(i); else planes.set(key, [i]);
    }
    let n = 0; while (taken.has(n)) n++;
    back.push(n);
  });
  return back.map((n, i) => Math.min(BEHIND + n * STEP_BEHIND, walls[i].size[thinOf(walls[i])] * 0.4));
}

/** One mesh of every block. `material` is the shell material (shell.ts): it reads `tint`, whose fourth byte is the tone. */
export function farCity(walls: readonly FarWall[], marks: readonly FarMark[], material: THREE.Material): THREE.Mesh {
  const pos: number[] = [], nor: number[] = [], tint: number[] = [], idx: number[] = [];
  const col = new THREE.Color(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  const tone = (t: (typeof TONES)[number]): number => TONES.indexOf(t);
  const corner = (at: V3, n0: V3, a: number, b: number, c: number, r: number, g: number, bl: number, t: number): void => {
    p.set(at[0], at[1], at[2]).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, c);
    n.set(0, 0, 0).addScaledVector(X, n0[0]).addScaledVector(Y, n0[1]).addScaledVector(Z, n0[2]);
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); tint.push(r, g, bl, t);
  };
  // A coded box is a tower's wall. Each of its sides says, at every corner, how far under its own top it is and how
  // far from its two ends (in steps of FAR_STEP m), so that the material can give a wall a crown, whole bays from end
  // to end and a pier at each corner, which the world's place alone cannot.
  const box = (at: V3, size: V3, r: number, g: number, bl: number, t: number, coded = false, skip = -1): void => {
    FACES.forEach(([n0, u, v], fi) => {
      if (fi === skip) return;
      const base = pos.length / 3, lu = Math.abs(u[0]) * size[0] + Math.abs(u[2]) * size[2], side = n0[1] === 0;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        if (coded) {
          const along = ((su + 1) / 2) * lu;
          r = Math.min(255, Math.round((side ? ((1 - sv) / 2) * size[1] : n0[1] > 0 ? 0 : size[1]) / FAR_STEP));
          g = Math.min(255, Math.round(along / FAR_STEP)); bl = Math.min(255, Math.round((lu - along) / FAR_STEP));
        }
        corner(at, n0, ((n0[0] + u[0] * su + v[0] * sv) * size[0]) / 2, ((n0[1] + u[1] * su + v[1] * sv) * size[1]) / 2, ((n0[2] + u[2] * su + v[2] * sv) * size[2]) / 2, r, g, bl, t);
      }
      if (mirrored) idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  };
  // an upright drum of `sides` (a tank, a tree's crown): its side and its top
  const prism = (x: number, y: number, z: number, rad: number, h: number, sides: number, hex: number, top = 1): void => {
    col.set(hex);
    const r = byte(col.r), g = byte(col.g), b = byte(col.b), t = tone('piece');
    const put = (px: number, py: number, pz: number, nx: number, ny: number, nz: number): void => { pos.push(px, py, pz); nor.push(nx, ny, nz); tint.push(r, g, b, t); };
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), base = pos.length / 3;
      put(x + c0 * rad, y, z + s0 * rad, c0, 0, s0); put(x + c1 * rad, y, z + s1 * rad, c1, 0, s1);
      put(x + c1 * rad * top, y + h, z + s1 * rad * top, c1, 0, s1); put(x + c0 * rad * top, y + h, z + s0 * rad * top, c0, 0, s0);
      put(x, y + h, z, 0, 1, 0); put(x + c0 * rad * top, y + h, z + s0 * rad * top, 0, 1, 0); put(x + c1 * rad * top, y + h, z + s1 * rad * top, 0, 1, 0);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2, base + 4, base + 6, base + 5);
    }
  };
  // What stands on a tower's roof, so that no tower ends in a flat line: a storey or two set back from the edge, and
  // on that or beside it a water tank, a stair's hut, a bed of green and a tree or two. All of it by the roof's own
  // place, so it is the same on every visit. (A deck low in the city is a street and has none of this.)
  const GREENS = [0x3f7a34, 0x4f8f3a, 0x2f6a3a, 0x6a9a3e], TANKS = [0x3f6f9f, 0x8f9aa0, 0x9a5a34, 0x2f6a7a], HUTS = [0xcdbf9e, 0xb9a77f, 0xa9b7b0, 0xc98f6a];
  const roof = (w: FarWall): void => {
    const top = w.at[1] + w.size[1] / 2, sx = w.size[0], sz = w.size[2];
    if (top < 270 || Math.min(sx, sz) < 7 || sx * sz > 2600) return;
    const r = rng(Math.round(w.at[0] * 7.3 + w.at[2] * 13.7 + top * 3.1) >>> 0);
    let x0 = w.at[0] - sx / 2 + 1.2, x1 = w.at[0] + sx / 2 - 1.2, z0 = w.at[2] - sz / 2 + 1.2, z1 = w.at[2] + sz / 2 - 1.2, y = top;
    // the set-back storeys: one step, or two on a broad roof
    const steps = r() < 0.72 ? (Math.min(sx, sz) > 16 && r() < 0.6 ? 2 : 1) : 0;
    for (let k = 0; k < steps; k++) {
      const fx = r.range(0.5, 0.74), fz = r.range(0.5, 0.74), wx = (x1 - x0) * fx, wz = (z1 - z0) * fz, h = 3.5 * (r() < 0.45 ? 2 : 1);
      const cx = x0 + wx / 2 + (x1 - x0 - wx) * r(), cz = z0 + wz / 2 + (z1 - z0 - wz) * r();
      // (what is left of the roof beside it keeps the furniture)
      box([cx, y + h / 2, cz], [wx, h, wz], 0, 0, 0, tone('wall') + FAR_CODED, true, 3);
      if (k === steps - 1) { x0 = cx - wx / 2 + 0.6; x1 = cx + wx / 2 - 0.6; z0 = cz - wz / 2 + 0.6; z1 = cz + wz / 2 - 0.6; y += h; }
      else { x0 = cx - wx / 2 + 0.8; x1 = cx + wx / 2 - 0.8; z0 = cz - wz / 2 + 0.8; z1 = cz + wz / 2 - 0.8; y += h; }
    }
    const lx = x1 - x0, lz = z1 - z0;
    if (lx < 3 || lz < 3) return;
    const spot = (m: number): [number, number] => [x0 + m + (lx - 2 * m) * r(), z0 + m + (lz - 2 * m) * r()];
    if (r() < 0.75) { const [tx, tz] = spot(1.3), rad = r.range(0.9, 1.3); prism(tx, y + 0.9, tz, rad, r.range(1.6, 2.3), 8, r.pick(TANKS)); col.set(0x5a5650); box([tx, y + 0.45, tz], [rad * 1.5, 0.9, rad * 1.5], byte(col.r), byte(col.g), byte(col.b), tone('piece'), false, 3); }
    if (r() < 0.5) { const [hx, hz] = spot(1.6); col.set(r.pick(HUTS)); box([hx, y + 1.3, hz], [r.range(2.2, 3), 2.6, r.range(2.2, 3)], byte(col.r), byte(col.g), byte(col.b), tone('piece'), false, 3); }
    if (r() < 0.7) {
      // a bed of green along one edge, and trees in it
      const alongX = r() < 0.5, deep = Math.min(alongX ? lz : lx, r.range(1.6, 3.2)), g0 = r.pick(GREENS);
      const bx = alongX ? (x0 + x1) / 2 : r() < 0.5 ? x0 + deep / 2 : x1 - deep / 2, bz = alongX ? (r() < 0.5 ? z0 + deep / 2 : z1 - deep / 2) : (z0 + z1) / 2;
      col.set(g0);
      box([bx, y + 0.35, bz], [alongX ? lx : deep, 0.7, alongX ? deep : lz], byte(col.r), byte(col.g), byte(col.b), tone('piece'), false, 3);
      const trees = Math.min(3, Math.max(1, Math.round((alongX ? lx : lz) / 5)));
      for (let i = 0; i < trees; i++) {
        const f = (i + 0.5 + r.range(-0.25, 0.25)) / trees, tx = alongX ? x0 + lx * f : bx, tz = alongX ? bz : z0 + lz * f, rad = r.range(1.2, 1.9);
        prism(tx, y + 0.7, tz, 0.16, 1.3, 4, 0x4a3a2a);
        prism(tx, y + 1.8, tz, rad, rad * r.range(1.0, 1.4), 6, r.pick(GREENS), 0.55);
      }
    }
  };
  // (a basis that is a mirror image turns every face inside out: wind those the other way)
  let mirrored = false;
  const axes = (basis?: readonly [V3, V3, V3]): void => { if (basis) { X.set(...basis[0]); Y.set(...basis[1]); Z.set(...basis[2]); } else { X.set(1, 0, 0); Y.set(0, 1, 0); Z.set(0, 0, 1); } mirrored = p.crossVectors(Y, Z).dot(X) < 0; };
  const byte = (c: number): number => Math.round(Math.min(1, Math.max(0, c)) * 255);
  const back = setBack(walls);
  for (const [i, planned] of walls.entries()) {
    const thin = thinOf(planned), w: FarWall = { ...planned, size: planned.size.map((c, a) => (a === thin ? c - 2 * back[i] : c)) as unknown as V3 };
    axes(w.basis);
    // a tall face is a tower's wall: the material paints it and gives it windows. Anything else is deck: pale warm stone
    // by day (the material shows a deck's top at about half its tint)
    const wall = !w.basis && w.size[1] > 4.5;
    col.set(w.tint);
    if (wall) box(w.at, w.size, 0, 0, 0, tone('wall') + FAR_CODED, true);
    else if (w.basis) box(w.at, w.size, byte(col.r * 2.2), byte(col.g * 2.2), byte(col.b * 2.2), tone('link'));
    else {
      box(w.at, w.size, 209, 196, 178, tone('deck'));
      roof(w);
    }
  }
  axes();
  for (const k of marks) {
    col.set(k.hex);
    const r = byte(col.r), g = byte(col.g), b = byte(col.b), t = tone('piece');
    if (!k.drum) { box(k.at, k.size, r, g, b, t); continue; }
    // a drum: sixteen sides, across by `size` x and z, thick by y, laid along the axis it names
    const lay = (a: number, h: number, c: number): [number, number, number] => (k.axis === 'x' ? [h, a, c] : k.axis === 'z' ? [a, c, h] : [a, h, c]);
    const N = 16, ring = (i: number): [number, number] => [Math.cos((i / N) * Math.PI * 2) * 0.5, Math.sin((i / N) * Math.PI * 2) * 0.5];
    const put = (q: [number, number, number], m: [number, number, number]): void => { pos.push(k.at[0] + q[0], k.at[1] + q[1], k.at[2] + q[2]); const l = Math.hypot(...m) || 1; nor.push(m[0] / l, m[1] / l, m[2] / l); tint.push(r, g, b, t); };
    for (let i = 0; i < N; i++) {
      const [a0, c0] = ring(i), [a1, c1] = ring(i + 1), base = pos.length / 3, h = k.size[1] / 2;
      put(lay(a0 * k.size[0], -h, c0 * k.size[2]), lay(a0, 0, c0)); put(lay(a1 * k.size[0], -h, c1 * k.size[2]), lay(a1, 0, c1));
      put(lay(a1 * k.size[0], h, c1 * k.size[2]), lay(a1, 0, c1)); put(lay(a0 * k.size[0], h, c0 * k.size[2]), lay(a0, 0, c0));
      if (k.axis) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      for (const s of [1, -1]) {
        const cap = pos.length / 3;
        put(lay(0, s * h, 0), lay(0, s, 0)); put(lay(a0 * k.size[0], s * h, c0 * k.size[2]), lay(0, s, 0)); put(lay(a1 * k.size[0], s * h, c1 * k.size[2]), lay(0, s, 0));
        if (s > 0 !== !!k.axis) idx.push(cap, cap + 2, cap + 1); else idx.push(cap, cap + 1, cap + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('tint', new THREE.Uint8BufferAttribute(tint, 4, true));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'far-city';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
