// Magpie, as he is seen: black and white, when nobody else wears the two together; two long tails that stream behind him, and
// always something square under one arm. He has to be known at 30 m, because he is met three times.
import * as THREE from 'three/webgpu';
import { create, type Hero } from '../hero/hero';
import type { Outfit } from '../hero/garments';
import { clamp } from '../core/rng';
import type { Game } from './game';

const BLACK = [0.006, 0.006, 0.009] as const, WHITE = [0.86, 0.87, 0.84] as const, rgb = (c: readonly [number, number, number]): [number, number, number] => [...c];
const OUTFIT: Outfit = {
  coat: { col: rgb(BLACK), trim: rgb(WHITE), hem: 0.3, flare: 0.04, sleeve: 1.16, sleeves: rgb(WHITE), sash: rgb(WHITE), belt: null },
  trousers: rgb(BLACK), boots: { col: rgb(BLACK), top: 1.3, sole: 0.02 }, bracers: rgb(WHITE),
  scarf: { col: rgb(BLACK), tail: 0 }, hat: null, sword: false, hook: false, hair: { col: [0.008, 0.008, 0.01], style: 'bun' },
};
/** pieces of a tail, and how long each is (m): a metre and a half in all */
const N = 9, PIECE = 0.17, WIDE = 0.17;

class Tail {
  readonly mesh: THREE.Mesh;
  private readonly at: THREE.Vector3[] = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  private readonly pos = new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3);
  private readonly was = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  constructor(private readonly side: number, skin: THREE.Material) {
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    g.setAttribute('position', this.pos); g.setIndex(idx);
    // (white at the ends, as a magpie's are)
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * 6).map((_, i) => (Math.floor(i / 6) > N - 2 ? 0.8 : 0.008)), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    this.mesh = new THREE.Mesh(g, skin);
    this.mesh.frustumCulled = false;
  }
  /** it hangs when he stands and streams when he runs */
  draw(dt: number, root: THREE.Vector3, facing: number, speed: number, rise: number, t: number): void {
    const { at, side, pos } = this, s = Math.sin(facing), c = Math.cos(facing), blown = clamp(speed / 6, 0, 1), k = 1 - Math.exp(-14 * dt);
    // they go along with him, and wave on the way: what would only be dragged behind is drawn as straight as a ruler
    const { was, to } = this, far = was.distanceTo(root) > 2;
    for (const p of at) p.add(to.subVectors(root, was).multiplyScalar(far ? 1 : 0.86));
    was.copy(root);
    at[0].set(root.x - s * 0.13 + c * side * 0.1, root.y, root.z - c * 0.13 - s * side * 0.1);
    for (let i = 1; i <= N; i++) {
      const f = i / N, wave = Math.sin(t * 12 - i * 0.95 + side) * 0.62 * blown * (0.35 + 0.65 * f), down = 1 - 0.82 * blown + 0.25 * f * blown;
      const x = -s * blown + c * (wave + side * 0.12 * blown), y = -down + Math.sin(t * 9 - i * 1.15 - side) * 0.5 * blown - rise * 0.12, z = -c * blown - s * (wave + side * 0.12 * blown), l = PIECE / (Math.hypot(x, y, z) || 1), p = at[i - 1];
      at[i].lerp(to.set(p.x + x * l, p.y + y * l, p.z + z * l), far ? 1 : k);
      // (cloth does not stretch, however fast he goes)
      at[i].sub(p).setLength(PIECE).add(p);
    }
    for (let i = 0; i <= N; i++) { const w = (WIDE / 2) * (0.7 + 0.6 * (i / N)), p = at[i]; pos.setXYZ(i * 2, p.x - c * w, p.y, p.z + s * w); pos.setXYZ(i * 2 + 1, p.x + c * w, p.y, p.z - s * w); }
    pos.needsUpdate = true;
  }
}

export class MomentView {
  private readonly body: Hero;
  private readonly tails: Tail[];
  private readonly parcel = new THREE.Group();
  private readonly all = new THREE.Group();
  private t = 0;
  private was = 0;
  constructor(scene: THREE.Scene, private readonly g: Game, phone: boolean, floor: (x: number, z: number, y: number) => number) {
    this.body = create({ height: 1.8, build: -0.7, muscle: -0.1, sex: 0, age: 23, legRatio: 0.5 }, 88, phone ? 'npcPhone' : 'npc', { outfit: OUTFIT });
    this.body.ground = (x, z) => floor(x, z, this.was);
    const cloth = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), paper = new THREE.MeshStandardNodeMaterial({ color: 0xc08a4c, roughness: 0.85 }), string = new THREE.MeshStandardNodeMaterial({ color: 0xc8261c, roughness: 0.7 });
    this.tails = [-1, 1].map((s) => new Tail(s, cloth));
    const box = (w: number, h: number, d: number, m: THREE.Material): void => { this.parcel.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); };
    box(0.2, 0.28, 0.4, paper); box(0.21, 0.29, 0.03, string); box(0.21, 0.03, 0.41, string);
    this.all.add(this.body.group, ...this.tails.map((x) => x.mesh));
    scene.add(this.all, this.parcel);
  }
  private bone(n: string): THREE.Bone { return this.body.bones[this.body.rig.id[n]]; }
  /** turn a bone so that the next one lies that way from it: [left, up, forward] of him */
  private aim(bone: string, next: string, [l, u, f]: readonly [number, number, number], s: number, c: number): void {
    const b = this.bone(bone), from = b.getWorldPosition(new THREE.Vector3()), now = this.bone(next).getWorldPosition(new THREE.Vector3()).sub(from).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(now, new THREE.Vector3(c * l + s * f, u, -s * l + c * f).normalize()).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
    b.quaternion.copy(b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
    b.updateMatrixWorld(true);
  }
  draw(dt: number, hero: { pos: THREE.Vector3Like; facing: number }): void {
    const { g, body, parcel } = this, him = g.moments.cast.find((a) => a.who === 'magpie'), hers = g.moments.carrying, porter = g.moments.cast.find((a) => a.who === 'porter' && a.holds);
    this.t += dt;
    this.all.visible = !!him;
    parcel.visible = hers || !!him?.holds || !!porter;
    // (in both his arms: town/jobs.ts holds them out for it)
    if (porter) { const { pos: p, facing } = porter, s = Math.sin(facing), c = Math.cos(facing); parcel.position.set(p.x + s * 0.38, p.y + 1.08, p.z + c * 0.38); parcel.rotation.y = facing + Math.PI / 2; }
    if (him) {
      const { pos: p, facing, pace } = him, s = Math.sin(facing), c = Math.cos(facing), rise = dt > 0 ? clamp((p.y - this.was) / dt, -12, 12) : 0;
      this.was = p.y;
      body.update(dt, { pos: p, facing, vel: { x: s * pace, y: him.grounded ? 0 : rise, z: c * pace }, grounded: him.grounded, mode: 'move', armed: false, lookAt: him.look, gaze: him.look, talk: 0 });
      for (const x of this.tails) x.draw(dt, new THREE.Vector3(p.x, p.y + 1.02, p.z), facing, pace, rise, this.t);
      if (him.holds) {
        // the left arm goes round it: the upper arm out over its side, the forearm along underneath
        this.aim('armL', 'foreL', [0.62, -1, -0.1], s, c); this.aim('foreL', 'handL', [-0.3, -0.12, 1], s, c);
        const e = this.bone('foreL').getWorldPosition(new THREE.Vector3());
        parcel.position.set(e.x - c * 0.1 + s * 0.1, e.y + 0.1, e.z + s * 0.1 + c * 0.1); parcel.rotation.y = facing;
      }
    }
    if (hers) { const s = Math.sin(hero.facing), c = Math.cos(hero.facing); parcel.position.set(hero.pos.x + s * 0.42, hero.pos.y + 1.05, hero.pos.z + c * 0.42); parcel.rotation.y = hero.facing + Math.PI / 2; }
  }
}
