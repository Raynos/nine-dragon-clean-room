// A body's cheaper form for far away: the same corners, joined by fewer triangles. The coarse list lies behind the fine one
// in the same index, so a man costs no second body and no further draw: each picture says which of the two is drawn.
import * as THREE from 'three/webgpu';
import type { Hero } from './hero';

export const FAR = { /** m from the lens, through a lens of 60 degrees: beyond `at` coarse, nearer than `back` fine again */ at: 12, back: 11, /** m: corners closer together than this become one. A head keeps more, for its eyes and mouth */ cell: 0.034, head: 0.016 };
const WIDE = Math.tan(Math.PI / 6);

/** the triangles that are left when all corners in one little cube that look the same way and move with the same bone are one */
export function coarse(g: THREE.BufferGeometry, cell: number, painted: boolean): Uint32Array {
  const { position, normal, uv, color, skinIndex, skinWeight, mat } = g.attributes, idx = g.index!.array;
  const P = position.array, N = normal.array, U = uv.array, C = color.array, si = skinIndex.array, sw = skinWeight.array, M = mat?.array;
  const n = position.count, first = new Map<string, number>(), off = new Float32Array(n), keys: string[] = [];
  for (let v = 0; v < n; v++) {
    let bone = 0; for (let k = 1; k < 4; k++) if (sw[v * 4 + k] > sw[v * 4 + bone]) bone = k;
    // (which way it looks: one of six. And of the same stuff: from the same part of his painted face, or as light and as dark)
    const x = N[v * 3], y = N[v * 3 + 1], z = N[v * 3 + 2], ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), way = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    let key = `${si[v * 4 + bone]},${M ? M[v] : 0},${way},` + (painted ? `${Math.floor(U[v * 2] * 6)},${Math.floor(U[v * 2 + 1] * 6)}` : `${Math.round(Math.sqrt(C[v * 4]) * 3)},${Math.round(Math.sqrt(C[v * 4 + 2]) * 3)}`), d = 0;
    for (let k = 0; k < 3; k++) { const c = P[v * 3 + k] / cell, f = Math.floor(c); key += `,${f}`; d += (c - f - 0.5) ** 2; }
    off[v] = d; keys.push(key); const was = first.get(key); if (was === undefined || d < off[was]) first.set(key, v);
  }
  const to = Uint32Array.from(keys, (k) => first.get(k)!), out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) { const a = to[idx[i]], b = to[idx[i + 1]], c = to[idx[i + 2]]; if (a !== b && b !== c && c !== a) out.push(a, b, c); }
  return Uint32Array.from(out);
}

/** gives a finished body its far form, and says how many triangles that one draws. Not for a body whose pieces come off (mask, costume): their places in the index are counted */
export function farForm(body: Hero): number {
  let far = 0;
  for (const mesh of body.meshes as THREE.Mesh[]) {
    const g = mesh.geometry, fine = g.index?.count ?? 0;
    if (!g.attributes.skinIndex || body.mask || body.costume.length) { far += fine / 3; continue; }
    const face = mesh.name === 'head' || mesh.name === 'eyeShade', less = coarse(g, face ? FAR.head : FAR.cell, face), all = new Uint32Array(fine + less.length);
    all.set(g.index!.array); all.set(less, fine); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, fine);
    far += less.length / 3;
    let away = false; const was = mesh.onBeforeRender; // (sight.ts counts there)
    mesh.onBeforeRender = (...a): void => {
      was.apply(mesh, a); const camera = a[2];
      // (the sun's own picture is taken from nowhere: it shows what the player's lens showed last)
      const lens = camera as THREE.PerspectiveCamera; if (!lens.isPerspectiveCamera) return;
      const e = lens.matrixWorld.elements, p = body.group.matrixWorld.elements, d = Math.hypot(e[12] - p[12], e[13] - p[13] - 1, e[14] - p[14]) * Math.tan(lens.fov * Math.PI / 360) / WIDE;
      const now = d > (away ? FAR.back : FAR.at); if (now === away) return;
      away = now; if (now) g.setDrawRange(fine, less.length); else g.setDrawRange(0, fine);
    };
  }
  return far;
}
