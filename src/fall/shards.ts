// What a house is pressed to when there is no room for more bodies is one flat block, on a phone up to 26 by 21 m. Nobody may see that: it is drawn
// as a layer of broken slabs that lie crooked inside it. Nothing here moves or hits anything.
import * as THREE from 'three/webgpu';

export interface Shard { x: number; y: number; z: number; hx: number; hy: number; hz: number; q: { x: number; y: number; z: number; w: number } }
/** longer than this and it is drawn in pieces, and no piece is longer (m) */ export const LONG = 6;
const MOST = 60, GAP = .06, THICK = 1.1;

/** the same pieces each time for the same `seed` */
export function shards(b: Shard, seed: number): Shard[] {
  const h = [b.hx, b.hy, b.hz], thin = h.indexOf(Math.min(...h)), [s, t] = [0, 1, 2].filter((k) => k !== thin); if (2 * Math.min(h[s], h[t]) <= LONG / 2 || 2 * Math.max(h[s], h[t]) <= LONG) return [b];
  let n = seed * 7919 + 17 >>> 0; const dice = (): number => { n = Math.imul(n ^ n >>> 15, 2246822519) + 0x9e3779b9 >>> 0; const v = Math.imul(n ^ n >>> 13, 3266489917) >>> 0; return ((v ^ v >>> 16) >>> 0) / 4294967296; };
  const layers = 2 * h[thin] > THICK ? 2 : 1, deep = h[thin] / layers, long = Math.max(LONG, Math.sqrt(4 * h[s] * h[t] * layers / MOST) * 2), out: Shard[] = [], own = new THREE.Quaternion(b.q.x, b.q.y, b.q.z, b.q.w), lean = new THREE.Quaternion(), at = new THREE.Vector3(), axis = new THREE.Vector3();
  for (let l = 0; l < layers; l++) {
    const todo = [[-h[s], h[s], -h[t], h[t]]]; while (todo.length) {
      const [s0, s1, t0, t1] = todo.pop()!, a = s1 - s0, c = t1 - t0, over = Math.max(a, c); if (over > long * (.55 + .45 * dice())) { const f = .35 + .3 * dice(); if (a >= c) todo.push([s0, s0 + a * f, t0, t1], [s0 + a * f, s1, t0, t1]); else todo.push([s0, s1, t0, t0 + c * f], [s0, s1, t0 + c * f, t1]); continue; }
      // (thinner than its layer, and tipped just so far that its edges stay in it)
      const half = [0, 0, 0]; half[s] = Math.max(.05, a / 2 - GAP); half[t] = Math.max(.05, c / 2 - GAP); half[thin] = deep * (.4 + .35 * dice()); const round = dice() < .5 ? s : t, arm = half[round === s ? t : s], tip = Math.asin(Math.min(.35, (deep - half[thin]) / (arm + half[thin]))) * (2 * dice() - 1);
      half[round === s ? t : s] = Math.max(.05, arm - half[thin] * Math.abs(Math.sin(tip))); axis.set(0, 0, 0).setComponent(round, 1); lean.setFromAxisAngle(axis, tip); at.set(0, 0, 0).setComponent(s, (s0 + s1) / 2).setComponent(t, (t0 + t1) / 2).setComponent(thin, layers === 1 ? 0 : (2 * l - 1) * deep).applyQuaternion(own); lean.premultiply(own);
      out.push({ x: b.x + at.x, y: b.y + at.y, z: b.z + at.z, hx: half[0], hy: half[1], hz: half[2], q: { x: lean.x, y: lean.y, z: lean.z, w: lean.w } });
    }
  }
  return out;
}
