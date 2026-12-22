// Her first cut when she means it: his sleeve is open over the arm that has no sword, and there is blood on her blade.
import * as THREE from 'three/webgpu';
import { SWORD } from '../hero/garments';
import type { Hero } from '../hero/hero';

/** blood on steel and on cloth, the cut arm in the slit, and the pale lining at its torn edge */
const BLOOD = [0.2, 0.006, 0.008] as const, SOAKED = [0.1, 0.004, 0.006] as const, ARM = [0.16, 0.012, 0.01] as const, LINING = [0.5, 0.43, 0.35] as const;
/** the slit: how far down the upper arm (a share of it), how long round it and how far it gapes (m), how slanted (rad), how far off the arm the sleeve hangs there with its folds (m), and how far down the cloth is soaked (m) */
const CUT = { down: 0.6, long: 0.1, gape: 0.026, slant: 0.38, sleeve: 0.036, soaked: 0.085 } as const;
/** the streak on the blade: from here to there along it (shares), and how much of its width it takes */
const STREAK = { from: 0.52, to: 0.97, wide: 0.72 } as const;

/** a sheet of `n` by 4 quads; `at` gives the place for (0..1, 0..1) */
function sheet(n: number, at: (u: number, v: number) => readonly [number, number, number]): THREE.BufferGeometry {
  const m = 4, pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) pos.push(...at(i / n, j / m));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** an edge that no ruler drew, -1 to 1 */
const rough = (x: number, k: number): number => 0.55 * Math.sin(x * 23 + k) + 0.3 * Math.sin(x * 57 + 2 * k) + 0.15 * Math.sin(x * 131 + 3 * k);

export class Opened {
  private readonly all: THREE.Mesh[] = [];
  constructor(hers: Hero, his?: Hero) {
    const of = (c: readonly [number, number, number], roughness: number) => new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness, side: THREE.DoubleSide });
    // on both flats of the blade (its edges are along z): it lies close on the steel, runs thin toward the hilt, and a few drops stand off from it
    const s = hers.body.s, y0 = SWORD.guard * s, L = SWORD.blade * s, wet = of(BLOOD, 0.16);
    const steel = (t: number) => ({ half: (t < 0.82 ? 0.0175 - 0.0037 * t : 0.0145 * (1 - ((t - 0.82) / 0.18) ** 1.6)) * s, thick: (0.0036 - 0.0024 * t) * s });
    for (const side of [1, -1]) {
      const k = side > 0 ? 1.3 : 4.1;
      this.add(new THREE.Mesh(sheet(48, (u, v) => {
        const t = STREAK.from + (STREAK.to - STREAK.from) * u, { half, thick } = steel(t), fill = STREAK.wide * Math.min(1, 0.1 + 1.5 * u * u) * Math.min(1, (1 - u) * 9), mid = 0.24 * (1 - u) * side, w = fill * (0.82 + 0.18 * rough(u, k + (v < 0.5 ? 0 : 2)));
        const z = (mid + (v * 2 - 1) * w) * half * 0.98, over = Math.max(0, Math.abs(z) / half - 0.72) / 0.28;
        return [side * (thick * (1 - over) + 0.0004), y0 + L * t, z];
      }), wet), hers.sockets.gripR, new THREE.Vector3());
      for (const [t, z, r] of [[0.47, 0.3, 0.0022], [0.435, 0.12, 0.0015], [0.5, -0.4, 0.0017]] as const) {
        const { half, thick } = steel(t), drop = new THREE.Mesh(new THREE.SphereGeometry(r * s, 10, 6), wet); drop.scale.set(0.3, 1.7, 1); this.add(drop, hers.sockets.gripR, new THREE.Vector3(side * thick, y0 + L * t, z * side * half));
      }
    }
    if (!his) return;
    const { rig, body } = his, { id, restPos, restQ } = rig, k = body.s, back = restQ[id.armL].clone().invert(), way = restPos[id.foreL].clone().sub(restPos[id.armL]), long = way.length();
    // (the side that is away from him, and a little to the front: there his own body never hides it)
    const down = way.clone().normalize(), out = new THREE.Vector3(1, 0.2, 0.55); out.addScaledVector(down, -out.dot(down)).normalize();
    const round = new THREE.Vector3().crossVectors(down, out), r = body.limbRadius('arm', CUT.down) + CUT.sleeve * k, tilt = [Math.cos(CUT.slant), Math.sin(CUT.slant)] as const;
    /** a place on the sleeve: so far round (m), so far down (m), so far off the cloth (m) */
    const on = (x: number, y: number, off: number): [number, number, number] => {
      const a = x / r, p = down.clone().multiplyScalar(long * CUT.down + y).addScaledVector(out, Math.cos(a) * (r + off)).addScaledVector(round, Math.sin(a) * (r + off)).applyQuaternion(back); return [p.x, p.y, p.z];
    };
    const slit = (more: number, off: number, torn: number) => sheet(28, (u, v) => {
      const x = (u - 0.5) * (CUT.long + more * 2) * k, open = Math.sin(Math.PI * u) ** 0.7 * (CUT.gape / 2 + more) * k + 0.0004, y = (v * 2 - 1) * open * (1 + torn * rough(u, v < 0.5 ? 1 : 5));
      return on(x * tilt[0] - y * tilt[1], x * tilt[1] + y * tilt[0], off * k);
    });
    // what has run down the cloth from the lower end of it; the lining at the edge; and the arm in it
    const soaked = sheet(24, (u, v) => { const x = (u - 0.42) * CUT.long * 1.1 * k, y0 = x * tilt[1] / tilt[0], runs = CUT.soaked * k * Math.max(0.12, Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)) * (0.62 + 0.38 * rough(u, 2.4))); return on(x, y0 - 0.012 * k + v * (runs + 0.012 * k), 0); });
    for (const m of [new THREE.Mesh(soaked, of(SOAKED, 0.38)), new THREE.Mesh(slit(0.0045, 0.0012, 0.22), of(LINING, 0.95)), new THREE.Mesh(slit(0, 0.0022, 0.1), of(ARM, 0.3))]) this.add(m, his.bones[id.armL], new THREE.Vector3());
  }
  private add(m: THREE.Mesh, to: THREE.Object3D, at: THREE.Vector3): void { m.position.copy(at); to.add(m); this.all.push(m); }
  close(): void { for (const m of this.all) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.all.length = 0; }
}
