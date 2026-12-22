// The first two elites as bodies, each with the one piece that comes off or opens in his fight as a thing of its own.
// The Toll Collector: the gang's biggest man but one, a long ox-red coat with the sleeves off, his left arm in riveted plate from
// the shoulder to the knuckles. The Stair Marshal: the company's, in a sergeant's long coat with gold bands, helmet, a long knife,
// and a shield wider than the men's.
import * as THREE from 'three/webgpu';
import { SERGEANT } from '../clips/crew';
import { shield } from '../clips/gear';
import { carriedShield } from '../clips/things';
import { FULL, headAt, type RGB } from '../../hero/garments';
import { GANG, type GangRole } from '../../hero/gang';
import { Geo, MAT, type Skin } from '../../hero/geo';
import { pad, type On } from '../../hero/guard';
import type { Hero } from '../../hero/hero';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const pole = GANG.red_pole[0];
export const COLLECTOR: GangRole = {
  seed: 1401, params: { sex: 0, age: 43, neck: 0.014, height: 1.93, build: 0.85, muscle: 1, skin: 0.5, legRatio: -0.1, face: { jawWidth: 0.95, chin: 0.4, cheek: 0.2, brow: 0.85, browTilt: 0.6, noseWidth: 0.6, fat: 0.2 } },
  outfit: { ...pole.outfit, chrome: null, coat: { ...pole.outfit.coat, col: hex(0x7d2519), hem: 0.42, flare: 0.1 }, wraps: hex(0xb7a88c), hair: { col: [0.014, 0.012, 0.012], style: 'bun' }, held: 'fists' },
};
export const MARSHAL: GangRole = {
  seed: 1402, params: { ...SERGEANT.params, age: 45, height: 1.9, build: 0.5, face: { jawWidth: 0.7, chin: 0.5, cheek: 0.4, brow: 0.7, browTilt: 0.7, fat: -0.1, noseLen: 0.4 } },
  outfit: { ...SERGEANT.outfit, cap: null, guard: { ...SERGEANT.outfit.guard!, bare: false, up: true, pouches: 2, scuffed: 1.2 }, held: 'vibro' },
};

const IRON = hex(0x6f6a5f), RUBBED = hex(0xc9b27a), BRASS = hex(0xb58a38), HIDE = hex(0x33231a);
/** The Collector's plated arm: one mesh on his own bones, `name` 'plate'. Hide it when it falls; the arm under it is bare */
export function collectorPlate(body: Hero): THREE.SkinnedMesh {
  const B = body.body, s = B.s, g = new Geo(), sd = 'L' as const;
  /** round the arm: `out` 0 is its outer side */
  const on = (t0: number, off: number, about = 0): On => (x, y, lift, o) => {
    const t = Math.max(-0.05, t0 - y / (t0 < 1 ? B.rig.m.upper : B.rig.m.fore)), r = B.limbRing('arm', sd, t, 0.006 * s), k = t < FULL ? headAt(t) : 1; r.rx *= k; r.rz *= k;
    return g.ringPoint(r, Math.PI / 2 + about + x / (r.rx + 0.014 * s) * Math.min(1.4, 1 / Math.max(0.65, k)), off * s + lift, o);
  };
  const lames = (t0: number, t1: number, n: number, wide: number, tall: number, off: number): void => {
    for (let i = 0; i < n; i++) {
      const t = t0 + (t1 - t0) * (i / Math.max(1, n - 1)), skin = (_p: THREE.Vector3, o: Skin): void => { B.limbSkin('arm', sd, Math.max(0, t), o); };
      pad(g, on(t, off - i * 0.0012), { w: wide * s, h: tall * s, n: 5, thick: 0.007 * s, crown: 0.004 * s, mat: MAT.metal, col: IRON, edge: RUBBED, skin, seg: 18 });
      for (const x of [-0.8, 0, 0.8]) { const at = on(t, off + 0.006 - i * 0.0012); pad(g, (u, v, l, o) => at(x * wide * s * 0.86 + u, tall * s * 0.55 + v, l, o), { w: 0.006 * s, h: 0.006 * s, n: 2, thick: 0.004 * s, mat: MAT.metal, col: BRASS, skin, seg: 6 }); }
    }
  };
  // straps on the inner side first, then the shoulder, the upper arm, the elbow's cup, the forearm, the back of the hand
  for (const [t, off] of [[0.42, 0.003], [0.72, 0.003], [1.3, 0.003], [1.72, 0.003]]) pad(g, on(t, off, Math.PI), { w: 0.062 * s, h: 0.013 * s, n: 5, thick: 0.004 * s, mat: MAT.leather, col: HIDE, skin: (_p, o) => { B.limbSkin('arm', sd, t, o); }, seg: 10 });
  lames(0.03, 0.27, 3, 0.082, 0.05, 0.02); lames(0.46, 0.76, 3, 0.072, 0.042, 0.012);
  pad(g, on(1.0, 0.02), { w: 0.058 * s, h: 0.056 * s, n: 2.6, thick: 0.01 * s, crown: 0.02 * s, mat: MAT.metal, col: IRON, edge: RUBBED, skin: (_p, o) => { B.limbSkin('arm', sd, 1, o); }, seg: 18 });
  lames(1.26, 1.82, 5, 0.066, 0.036, 0.013);
  const all = body.meshes as THREE.Mesh[], like = all.find((m) => m.name === 'gear') ?? all[0];
  return body.addSkinned(g, like.material as THREE.Material, 'plate');
}
/** The Marshal's shield, `name` 'shield', on his left arm; call `follow` once his bones are placed, or move it yourself. A third wider and taller than the men's */
export function marshalShield(body: Hero): { shield: THREE.Mesh; follow: () => void } {
  const mesh = shield(body.body.s * 1.22); return { shield: mesh, follow: carriedShield(body, mesh) };
}
