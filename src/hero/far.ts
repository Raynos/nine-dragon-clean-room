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
  const n = position.count, first = new Map<number, number>(), off = new Float32Array(n), keys = new Float64Array(n), stuffs = new Map<number, number>();
  for (let v = 0; v < n; v++) {
    const v3 = v * 3, v4 = v * 4; let bone = 0; for (let k = 1; k < 4; k++) if (sw[v4 + k] > sw[v4 + bone]) bone = k;
    // (which way it looks: one of six. And of the same stuff: from the same part of his painted face, or as light and as dark)
    const x = N[v3], y = N[v3 + 1], z = N[v3 + 2], ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), way = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const one = painted ? Math.floor(U[v * 2] * 6) : Math.round(Math.sqrt(C[v4]) * 3), two = painted ? Math.floor(U[v * 2 + 1] * 6) : Math.round(Math.sqrt(C[v4 + 2]) * 3);
    // (one number says all of it, and no text: a body has some 20,000 corners. The stuff, whose numbers run far on a face, is counted through as it comes. Room for 256 bones and 512 cubes each way)
    const all = ((M ? M[v] : 0) * 65536 + one + 32768) * 65536 + two + 32768; let stuff = stuffs.get(all); if (stuff === undefined) stuffs.set(all, stuff = stuffs.size);
    let key = (stuff * 256 + si[v4 + bone]) * 6 + way, d = 0;
    for (let k = 0; k < 3; k++) { const c = P[v3 + k] / cell, f = Math.floor(c); key = key * 512 + (f & 511); d += (c - f - 0.5) ** 2; }
    off[v] = d; keys[v] = key; const was = first.get(key); if (was === undefined || d < off[was]) first.set(key, v);
  }
  const to = new Uint32Array(n), out: number[] = []; for (let v = 0; v < n; v++) to[v] = first.get(keys[v])!;
  for (let i = 0; i < idx.length; i += 3) { const a = to[idx[i]], b = to[idx[i + 1]], c = to[idx[i + 2]]; if (a !== b && b !== c && c !== a) out.push(a, b, c); }
  return Uint32Array.from(out);
}

/** gives a finished body its far form, and says how many triangles that one draws. Not for a body whose pieces come off (mask, costume): their places in the index are counted */
export function farForm(body: Hero): number {
  let far = 0;
  for (const mesh of body.meshes as THREE.Mesh[]) {
    const g = mesh.geometry, fine = g.index?.count ?? 0;
    if (!g.attributes.skinIndex || body.mask || body.costume.length) { far += fine / 3; continue; }
    const face = mesh.name === 'head' || mesh.name === 'eyeShade', less = coarse(g, face ? FAR.head : FAR.cell, face);
    // Both lists address the very same vertices. Leave 0xffff for primitive restart.
    const Index = g.attributes.position.count <= 65535 ? Uint16Array : Uint32Array;
    const all = new Index(fine + less.length);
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
