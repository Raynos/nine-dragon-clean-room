// The city past the hand-built places: the plan's plain blocks (places/massing.ts hands them over as data) as one
// mesh in the look's shell material. So a far tower is painted, has windows, takes the sun and the far shadow and
// throws one, and costs one draw.
import * as THREE from 'three/webgpu';
import { TONES } from '../world/mesh';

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
  const box = (at: V3, size: V3, r: number, g: number, bl: number, t: number): void => {
    for (const [n0, u, v] of FACES) {
      const base = pos.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) corner(at, n0, ((n0[0] + u[0] * su + v[0] * sv) * size[0]) / 2, ((n0[1] + u[1] * su + v[1] * sv) * size[1]) / 2, ((n0[2] + u[2] * su + v[2] * sv) * size[2]) / 2, r, g, bl, t);
      if (mirrored) idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };
  // (a basis that is a mirror image turns every face inside out: wind those the other way)
  let mirrored = false;
  const axes = (basis?: readonly [V3, V3, V3]): void => { if (basis) { X.set(...basis[0]); Y.set(...basis[1]); Z.set(...basis[2]); } else { X.set(1, 0, 0); Y.set(0, 1, 0); Z.set(0, 0, 1); } mirrored = p.crossVectors(Y, Z).dot(X) < 0; };
  const byte = (c: number): number => Math.round(Math.min(1, Math.max(0, c)) * 255);
  for (const w of walls) {
    axes(w.basis);
    // a tall face is a tower's wall: the material paints it and gives it windows. Anything else is deck: pale warm stone
    // by day (the material shows a deck's top at about half its tint)
    const wall = !w.basis && w.size[1] > 4.5;
    col.set(w.tint);
    if (wall) box(w.at, w.size, byte(col.r * 1.6), byte(col.g * 1.6), byte(col.b * 1.6), tone('wall'));
    else if (w.basis) box(w.at, w.size, byte(col.r * 2.2), byte(col.g * 2.2), byte(col.b * 2.2), tone('link'));
    else box(w.at, w.size, 209, 196, 178, tone('deck'));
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
