// A sword takes a slice out of his straw hat (mission 1, C3), and he wears it like that from then on.
//
//   const slice = cutBrim(hero);     // his own hat has the wedge missing; the slice hangs where it was, to be added and moved
//   scene.add(slice); ...            // in a film: it spins past his eyes and settles by Ho's knee
//   cutBrim(hero);                   // afterwards: only the hat (the slice is simply not added)
//   mendBrim(hero);                  // the hat whole again: before C3, when the mission is played anew
//
// Nothing is built anew: the points of his hat inside the wedge are drawn in to the edge of the cut, in the mesh he has.
import * as THREE from 'three/webgpu';
import type { Hero } from './hero';

/** the middle of the wedge (radians from straight ahead, towards his left eye), half its width, and how near the crown it comes */
export const CUT = { at: 0.62, half: 0.24, deep: 0.36 } as const;
/** the hat's own shape, as garments.ts (hat) draws it, in units of his head */
const APEX = 0.07, AHEAD = 0.004;
/** how much of the brim is left at this turn: 1 is all of it */
export const left = (a: number): number => { const d = Math.abs(a - CUT.at) / CUT.half; return d >= 1 ? 1 : CUT.deep + (1 - CUT.deep) * d + 0.018 * Math.sin(a * 90) * (1 - d); };

interface Whole { pos: Float32Array; col: Float32Array }
const whole = new WeakMap<Hero, Whole>();
interface Frame { R: number; H: number; top: number; hk: number; pivot: THREE.Vector3; tilt: THREE.Quaternion }
function frame(hero: Hero): Frame | null {
  const h = hero.brim; if (!h) return null;
  const m = hero.rig.m, hk = m.hk, R = h.radius * hk, H = h.height * hk, top = m.H + m.sole + APEX * hk;
  return { R, H, top, hk, pivot: new THREE.Vector3(0, top - H * (0.09 * hk / R) ** 0.92, -0.01 * hk), tilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(h.tilt ?? 0)) };
}
const under = (f: Frame, r: number): number => f.top - f.H * (r / f.R) ** 0.92;
function range(hero: Hero): { geo: THREE.BufferGeometry; first: number; end: number } | null {
  const c = hero.costume.find((p) => p.part === 'hat'), mesh = c && (hero.meshes.find((x) => x.name === c.mesh) as THREE.Mesh | undefined);
  return c && mesh ? { geo: mesh.geometry, first: c.first, end: c.end } : null;
}

/** the wedge out of his hat; what it gives back is the slice, standing where it was cut (null: he wears no hat) */
export function cutBrim(hero: Hero): THREE.Mesh | null {
  const f = frame(hero), at = range(hero); if (!f || !at) return null;
  if (!whole.has(hero)) {
    const pos = at.geo.attributes.position as THREE.BufferAttribute, col = at.geo.attributes.color as THREE.BufferAttribute, back = f.tilt.clone().invert(), p = new THREE.Vector3();
    whole.set(hero, { pos: (pos.array as Float32Array).slice(at.first * 3, at.end * 3), col: (col.array as Float32Array).slice(at.first * 4, at.end * 4) });
    for (let v = at.first; v < at.end; v++) {
      p.fromBufferAttribute(pos, v).sub(f.pivot).applyQuaternion(back).add(f.pivot);
      const z = p.z - AHEAD, r = Math.hypot(p.x, z); let a = Math.atan2(p.x, z);
      // (the chin cord hangs lower, and goes on hanging)
      const off = p.y - under(f, r); if (r < f.R * 0.3 || Math.abs(off) > 0.022 * f.hk) continue;
      // the corners of the cut are sharp: the spokes nearest to them move there
      for (const k of [-1, 0, 1]) { const to = CUT.at + k * CUT.half; if (Math.abs(a - to) < 0.057) { a = to; break; } }
      const most = left(a) * f.R; if (r <= most && a === Math.atan2(p.x, z)) continue;
      const now = Math.min(r, most); p.set(Math.sin(a) * now, under(f, now) + off, Math.cos(a) * now + AHEAD).sub(f.pivot).applyQuaternion(f.tilt).add(f.pivot);
      pos.setXYZ(v, p.x, p.y, p.z);
      // (cut straw is paler than weathered straw)
      if (r > most) col.setXYZW(v, Math.min(1, col.getX(v) * 1.6 + 0.05), Math.min(1, col.getY(v) * 1.6 + 0.04), Math.min(1, col.getZ(v) * 1.5 + 0.02), col.getW(v));
    }
    pos.needsUpdate = col.needsUpdate = true;
  }
  return slice(hero, f);
}
export function mendBrim(hero: Hero): void {
  const w = whole.get(hero), at = range(hero); if (!w || !at) return;
  const pos = at.geo.attributes.position as THREE.BufferAttribute, col = at.geo.attributes.color as THREE.BufferAttribute;
  (pos.array as Float32Array).set(w.pos, at.first * 3); (col.array as Float32Array).set(w.col, at.first * 4); pos.needsUpdate = col.needsUpdate = true; whole.delete(hero);
}
export const isCut = (hero: Hero): boolean => whole.has(hero);

let straw: THREE.MeshStandardNodeMaterial | null = null;
/** the piece itself, about its own middle, so that it turns in the air as a chip does */
function slice(hero: Hero, f: Frame): THREE.Mesh {
  const N = 12, M = 6, pos: number[] = [], col: number[] = [], idx: number[] = [], c = hero.brim!.col, p = new THREE.Vector3(), mid = new THREE.Vector3();
  for (const side of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = CUT.at + CUT.half * ((i / N) * 2 - 1), from = left(a), r = f.R * (from + (1.012 - from) * (j / M));
    p.set(Math.sin(a) * r, under(f, r) - side * 0.007 * f.hk, Math.cos(a) * r + AHEAD).sub(f.pivot).applyQuaternion(f.tilt).add(f.pivot); pos.push(p.x, p.y, p.z); mid.add(p);
    const k = (side ? 0.55 : 1) * (0.8 + 0.2 * Math.sin(r * 310) * Math.sin(a * 23 + r * 40)) * (j === M ? 0.6 : j === 0 ? 1.5 : 1); col.push(c[0] * k, c[1] * k, c[2] * k * 0.95);
  }
  const W = M + 1, at = (s: number, i: number, j: number): number => s * (N + 1) * W + i * W + j, quad = (a: number, b: number, d: number, e: number): void => { idx.push(a, b, d, a, d, e); };
  for (let i = 0; i < N; i++) { for (let j = 0; j < M; j++) { quad(at(0, i, j), at(0, i, j + 1), at(0, i + 1, j + 1), at(0, i + 1, j)); quad(at(1, i, j), at(1, i + 1, j), at(1, i + 1, j + 1), at(1, i, j + 1)); } for (const j of [0, M]) quad(at(0, i, j), at(0, i + 1, j), at(1, i + 1, j), at(1, i, j)); }
  mid.divideScalar(pos.length / 3); for (let i = 0; i < pos.length; i += 3) { pos[i] -= mid.x; pos[i + 1] -= mid.y; pos[i + 2] -= mid.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  straw ??= new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, straw); mesh.name = 'slice of straw'; mesh.castShadow = mesh.receiveShadow = true;
  // where his head is now
  const id = hero.rig.id.head, bone = hero.bones[id]; bone.updateWorldMatrix(true, false);
  const m = new THREE.Matrix4().compose(hero.rig.restPos[id], hero.rig.restQ[id], new THREE.Vector3(1, 1, 1)).invert().premultiply(bone.matrixWorld);
  m.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.position.copy(mid).applyMatrix4(m);
  return mesh;
}
