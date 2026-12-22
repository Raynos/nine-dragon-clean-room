// People who only stand there: at a window, on a balcony. The crowd's own bodies, posed once and frozen, one draw for all of a kind; nothing to do per picture.
//
//   const people = await stillPeople([{ kind: 'aunt', does: 'sill', at: [2, 6.4, 0], facing: 0, seed: 3 }, ...]);
//   things: [people.group, ...]               // awaited while the place is built, never later: their shaders are then made behind the black
//   people.stop();
//
// `at`: at a window the middle of the sill's upper edge, in the wall's face, and nothing of them is more than BACK behind it; else the ground under their feet,
// a rail 1.02 m high being RAIL ahead of it. `facing`: 0 looks along +z. `seed`: the colours they wear.
import * as THREE from 'three/webgpu';
import { Body, Bones, skinOf } from '../crowd/body';
import type { Cast } from '../crowd/cut';
import { cast } from '../crowd/making';
import { nightDye } from '../crowd/wardrobe';
import { MAT } from '../hero/geo';
import { roster, type Resident } from './residents';

export const KINDS = ['aunt', 'granny', 'uncle', 'girl', 'mother', 'porter'] as const satisfies readonly Resident[];
export type Kind = (typeof KINDS)[number];
export interface Still { kind: Kind; does: 'sill' | 'cup' | 'rail'; at: readonly [x: number, y: number, z: number]; facing: number; seed: number }
export interface Stills { readonly group: THREE.Group; /** of all of them */ readonly triangles: number; stop(): void }
/** m: how high a sill is for whoever leans on it, how far behind the wall's face they reach, how far ahead of them a rail is */
export const SILL = 0.95, BACK = 0.1, RAIL = 0.28;
/** so many times they are drawn whether he sees them or not */
export const FIRST = 120;

interface Sheets { pos: number[]; nrm: number[]; uv: number[]; uv1: number[]; col: number[]; mat: number[]; idx: number[] }
/** a white cup of tea in that hand, in the person's own space */
function cup(to: Sheets, x: number, y: number, z: number, put: (x: number, y: number, z: number) => readonly [number, number, number], spin: (x: number, y: number, z: number) => readonly [number, number, number]): void {
  const n = 10, from = to.pos.length / 3, one = (a: number, r: number, h: number, up: number, dark: number): void => {
    to.pos.push(...put(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r)); to.nrm.push(...spin(up ? 0 : Math.sin(a), up, up ? 0 : Math.cos(a))); to.uv.push(0, 0); to.uv1.push(0, 0); to.mat.push(MAT.sole); to.col.push(0.7 * dark, 0.68 * dark, 0.62 * dark, 1);
  };
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; one(a, 0.028, -0.035, 0, 1); one(a, 0.036, 0.035, 0, 1); one(a, 0.034, 0.028, 1, 0.12); }
  one(0, 0, 0.028, 1, 0.12); const mid = from + (n + 1) * 3;
  for (let i = 0; i < n; i++) { const p = from + i * 3; to.idx.push(p, p + 3, p + 4, p, p + 4, p + 1, p + 2, p + 5, mid); }
}

export async function stillPeople(places: readonly Still[]): Promise<Stills> {
  const group = new THREE.Group(), kinds = KINDS.filter((k) => places.some((p) => p.kind === k)), all = roster(kinds), bodies: { c: Cast; at: number }[] = [];
  await cast(all, (c, at) => { bodies.push({ c, at }); });
  if (!bodies.length) return { group, triangles: 0, stop: () => {} };
  // (a row for whoever is being posed, and one in which every bone lies as it was cut: what is frozen is drawn with that)
  const bones = new Bones(Math.max(...bodies.map((b) => new Set(b.c.body.bones).size)) + 80, 2), still = new THREE.Quaternion();
  for (let i = 0; i < bones.wide; i++) bones.set(1, i, still, 0, 0, 0);
  bones.anew(1); bones.picture.needsUpdate = true;
  const drop: (() => void)[] = []; let material: THREE.Material | null = null, triangles = 0;
  for (const { c, at } of bodies) {
    const face = new THREE.Texture(c.face as unknown as HTMLImageElement); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4; face.generateMipmaps = true; face.needsUpdate = !!c.face;
    // (who stands before the lens is thinned out by where their object is, and that is nowhere here: they are never in his way)
    if (!material) { material = skinOf(bones, face, 'night'); (material as THREE.MeshStandardNodeMaterial).maskNode = null; }
    const body = new Body(all[at], c, bones, 0, face, material), { body: cut } = c, hip = body.rig.m.hipsY - 0.06, to: Sheets = { pos: [], nrm: [], uv: [], uv1: [], col: [], mat: [], idx: [] };
    for (const [n, p] of places.entries()) {
      if (p.kind !== kinds[at]) continue;
      const window = p.does === 'sill', sin = Math.sin(p.facing), cos = Math.cos(p.facing);
      body.give(`still ${n}`, null, nightDye(p.seed)); body.pose = p.does;
      // (each at another moment of it: another look aside, another turn of the head)
      body.st.facing = 0; body.update(0.05 + ((p.seed * 0.618) % 1) * 6, null); for (let i = 0; i < 3; i++) body.update(0.1, null);
      const M = bones.data, base = to.pos.length / 3, used = new Map<number, number>(), col = body.colours;
      const put = (x: number, y: number, z: number): [number, number, number] => { const Z = window ? Math.max(z, -BACK) : z; return [p.at[0] + x * cos + Z * sin, p.at[1] + y - (window ? SILL : 0), p.at[2] - x * sin + Z * cos]; };
      const spin = (x: number, y: number, z: number): [number, number, number] => [x * cos + z * sin, y, -x * sin + z * cos];
      const one = (v: number): number => {
        const had = used.get(v); if (had !== undefined) return had;
        const q = [0, 0, 0], u = [0, 0, 0];
        for (let k = 0; k < 4; k++) { const w = cut.weights[v * 4 + k]; if (!w) continue; const o = cut.bones[v * 4 + k] * 12; for (let r = 0; r < 3; r++) { const m = o + r * 4; q[r] += w * (M[m] * cut.pos[v * 3] + M[m + 1] * cut.pos[v * 3 + 1] + M[m + 2] * cut.pos[v * 3 + 2] + M[m + 3]); u[r] += w * (M[m] * cut.nrm[v * 3] + M[m + 1] * cut.nrm[v * 3 + 1] + M[m + 2] * cut.nrm[v * 3 + 2]); } }
        const long = Math.hypot(u[0], u[1], u[2]) || 1, i = base + used.size; used.set(v, i);
        to.pos.push(...put(q[0], q[1], q[2])); to.nrm.push(...spin(u[0] / long, u[1] / long, u[2] / long)); to.uv.push(cut.uv[v * 2], cut.uv[v * 2 + 1]); to.uv1.push(cut.uv1[v * 2], cut.uv1[v * 2 + 1]); to.mat.push(cut.mat[v]); to.col.push(col[v * 4], col[v * 4 + 1], col[v * 4 + 2], col[v * 4 + 3]); return i;
      };
      // (at a window what is under the hips is never seen: the wall is before it)
      for (let i = 0; i < cut.far.length; i += 3) { const [a, b, d] = [cut.far[i], cut.far[i + 1], cut.far[i + 2]]; if (window && Math.max(cut.pos[a * 3 + 1], cut.pos[b * 3 + 1], cut.pos[d * 3 + 1]) < hip) continue; to.idx.push(one(a), one(b), one(d)); }
      if (p.does === 'cup') { const h = body.doll.wp[body.rig.id.handR]; cup(to, h.x + 0.01, h.y + 0.06, h.z + 0.07, put, spin); }
    }
    const g = new THREE.BufferGeometry(), count = to.mat.length, f = (name: string, a: number[], n: number): void => { g.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); };
    f('position', to.pos, 3); f('normal', to.nrm, 3); f('uv', to.uv, 2); f('uv1', to.uv1, 2); f('color', to.col, 4); f('mat', to.mat, 1);
    g.setAttribute('aBones', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4)); g.setAttribute('aWeights', new THREE.Float32BufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4));
    g.setIndex(to.idx); g.computeBoundingSphere(); triangles += to.idx.length / 3;
    const mesh = new THREE.Mesh(g, material); mesh.name = `still ${kinds[at]}`; mesh.userData.mine = { ...body.group.children[0].userData.mine, row: 1 }; mesh.receiveShadow = mesh.castShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh);
    // (a shader is asked for by what is in the picture, and whoever has none yet is left out of it. So at first they are drawn wherever he looks: that is
    // behind the black, if they are among the place's things from the start. After that only when he sees them)
    let drawn = 0; mesh.frustumCulled = false; mesh.onBeforeRender = () => { if (++drawn >= FIRST) { mesh.frustumCulled = true; mesh.onBeforeRender = () => {}; } };
    drop.push(() => { g.dispose(); face.dispose(); });
  }
  return { group, triangles, stop() { group.removeFromParent(); for (const d of drop) d(); material?.dispose(); bones.picture.dispose(); } };
}
