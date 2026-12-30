// The city's own signs, in place of its plain boxes: near by a tray with its tubes and arms, farther off its boards alone, as far as he sees them (src/things/signs.ts). Two objects, two calls.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { CellId } from '../../../core/space';
import { RINGS, ringThings } from '../../../things/ring';
import { letterSheet, saysAt, SignData, signForm, signSkin } from '../../../things/signs';
import { paints, type Painter, type Part, type Site } from '../painted';

/** m from the eye: the near form, the far one. A phone sees each this much sooner end */
const NEAR = 28, FAR = 320, PHONE = 0.6, /** m he goes until they are chosen anew */ STEP = 1.5, MOST = 4800, MOST_NEAR = 400;
/** the share of their strength with which lamps burn in the evening (pages/city/hours.ts) */ const BURNS = 0.75;

/** what stands in a cell: its signs' places in the list, and the ball they are in */ interface Told { parts: readonly Part[]; is: Int32Array; x: number; y: number; z: number; r: number }

export class Signs implements Painter {
  private readonly data = new SignData(MOST); private readonly near2: THREE.Mesh; private readonly far2: THREE.Mesh; private readonly lists: readonly [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  private readonly at = new Map<number, number>(); private readonly places = new Float32Array(MOST * 3); private readonly cells = new Map<CellId, Told>(); private readonly was = new THREE.Vector3(1e9, 0, 0); private stale = true;
  constructor(private readonly site: Pick<Site, 'scene' | 'phone'>, skin: (data: THREE.DataTexture) => THREE.Material) {
    const material = skin(this.data.map), make = (near: boolean, most: number): [THREE.Mesh, THREE.InstancedBufferAttribute] => { const g = signForm(near), a = new THREE.InstancedBufferAttribute(new Float32Array(most), 1); g.setAttribute('aNo', a); g.instanceCount = 0; const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = near ? 'signs near by' : 'signs of the city'; m.castShadow = near; m.receiveShadow = true; site.scene.add(m); return [m, a]; };
    const [n, a] = make(true, MOST_NEAR), [f, b] = make(false, MOST); this.near2 = n; this.far2 = f; this.lists = [a, b];
  }
  stands(id: CellId, parts: readonly Part[]): void {
    const had = this.cells.get(id)?.parts; if (had && had.length === parts.length && parts.every((p, i) => p.no === had[i]!.no)) return; this.stale = true;
    const is = new Int32Array(parts.length), m = [0, 0, 0], q = this.places; parts.forEach((p, k) => { let i = this.at.get(p.no); if (i === undefined) { i = this.at.size; if (i >= MOST) throw new Error('more signs than there is room for'); this.at.set(p.no, i); q.set([p.x, p.y, p.z], i * 3); this.data.puts(i, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, l: p.l, h: p.h, w: p.w, dye: new THREE.Color(p.tint), says: saysAt(p.no, p.l, p.h) }); } is[k] = i; m[0]! += p.x / parts.length; m[1]! += p.y / parts.length; m[2]! += p.z / parts.length; });
    this.cells.set(id, { parts, is, x: m[0]!, y: m[1]!, z: m[2]!, r: parts.reduce((r, p) => Math.max(r, Math.hypot(p.x - m[0]!, p.y - m[1]!, p.z - m[2]!)), 0) });
  }
  near(): void { /* they are seen from afar as well */ }
  draw(eye: THREE.Vector3): void {
    if (!this.stale && eye.distanceToSquared(this.was) < STEP * STEP) return; this.was.copy(eye); this.stale = false; const k = this.site.phone ? PHONE : 1, a = (NEAR * k) ** 2, b = (FAR * k) ** 2, [near, far] = this.lists, p = this.places; let n = 0, f = 0;
    for (const c of this.cells.values()) if (Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) < FAR * k + c.r) for (const i of c.is) { const d = (p[i * 3]! - eye.x) ** 2 + (p[i * 3 + 1]! - eye.y) ** 2 + (p[i * 3 + 2]! - eye.z) ** 2; if (d < a && n < MOST_NEAR) near.array[n++] = i; else if (d < b) far.array[f++] = i; }
    for (const [m, list, many] of [[this.near2, near, n], [this.far2, far, f]] as const) { (m.geometry as THREE.InstancedBufferGeometry).instanceCount = many; m.visible = many > 0; list.clearUpdateRanges(); list.addUpdateRange(0, many); list.needsUpdate = true; }
  }
  /** for whoever measures */
  get stats(): { calls: number; triangles: number; signs: number; near: number; far: number } { const t = (m: THREE.Mesh): number => (m.geometry as THREE.InstancedBufferGeometry).instanceCount, one = (m: THREE.Mesh): number => m.geometry.index!.count / 3, n = t(this.near2), f = t(this.far2); return { calls: +(n > 0) + +(f > 0), triangles: n * one(this.near2) + f * one(this.far2), signs: this.at.size, near: n, far: f }; }
  end(): void { for (const m of [this.near2, this.far2]) { m.removeFromParent(); m.geometry.dispose(); } (this.near2.material as THREE.Material).dispose(); this.data.map.dispose(); }
}
export default paints({
  kinds: ['sign'],
  opens: (site) => {
    const letters = letterSheet(), signs = new Signs(site, data => {
      const material = signSkin(data, letters, site.wear.dirt.noise, uniform(BURNS));
      material.addEventListener('dispose', () => letters.dispose());
      return material;
    });
    signs.stands(RINGS, ringThings().filter((p) => p.kind === 'sign'));
    return signs;
  },
});
