// What the moments on the way bring with them (game/cart-run.ts, game/lion-run.ts): a stove on a handcart, and a lion that dances
// under a cabbage on a pole, its drum, its leaves and its crackers.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import { Lion } from '../town/lion';
import { furniture, tint } from '../town/props';
import { cabbage } from './moment-view';
import type { Game } from './game';
import { MOMENTS } from './moments';
import { EATEN, type LionDance } from './lion-run';

const WOOD = 0x8a5a34, PALE = 0xb98a54, IRON = 0x2a2b2f, RUST = 0x6b3a26, RED = 0xc42d22, CLOTH = 0x3f7fa8, SHEET = 0xe9dfc8, BAMBOO = 0xb79a4a, GOLD = 0xf2b531;
const R = 0.42;
const join = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (!['position', 'normal', 'color'].includes(n)) f.deleteAttribute(n); return f; }))!;
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number, rx = 0): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const tube = (r: number, h: number, x: number, y: number, z: number, c: number, n = 8): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z), c);

/** nose along +z, the wheels' axle over the origin: two beds rolled up, one stove */
const cart = (): THREE.BufferGeometry => join([
  box(0.86, 0.07, 1.5, 0, 0.6, 0.05, WOOD), ...[-1, 1].flatMap((s) => [box(0.06, 0.08, 2.5, s * 0.36, 0.55, -0.25, PALE), box(0.05, 0.16, 1.5, s * 0.42, 0.7, 0.05, PALE), tube(0.035, 0.22, s * 0.36, 0.6, -1.45, RED, 6)]),
  box(0.05, 0.5, 0.05, 0, 0.3, -0.7, PALE), tint(new THREE.CylinderGeometry(0.03, 0.03, 1.02, 6).rotateZ(Math.PI / 2).translate(0, R, 0), IRON),
  // the stove: a belly, a lid, a door with the fire behind it, four feet and its pipe
  tint(new THREE.CylinderGeometry(0.31, 0.35, 0.62, 14).translate(0, 1.0, 0.36), IRON), tint(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14).translate(0, 1.33, 0.36), RUST), tint(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14).translate(0, 0.7, 0.36), RUST),
  tube(0.075, 0.62, 0.13, 1.66, 0.28, IRON), tint(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 8).rotateX(Math.PI / 2).translate(0.13, 1.96, 0.2), IRON), box(0.26, 0.2, 0.05, 0, 0.94, 0.7, RUST), ...[-1, 0, 1].map((k) => box(0.05, 0.13, 0.02, k * 0.075, 0.94, 0.73, 0xff8a2a)),
  // two beds
  ...[[0.22, CLOTH], [0.54, RED]].flatMap(([y, c], i) => [tint(new THREE.CylinderGeometry(0.17, 0.17, 0.8, 12).rotateZ(Math.PI / 2).translate(0, 0.6 + y, -0.3 - 0.1 * i), c), ...[-0.2, 0.2].map((x) => tint(new THREE.CylinderGeometry(0.178, 0.178, 0.04, 12).rotateZ(Math.PI / 2).translate(x, 0.6 + y, -0.3 - 0.1 * i), SHEET))]),
]);
const wheel = (): THREE.BufferGeometry => join([
  tint(new THREE.TorusGeometry(R - 0.04, 0.045, 6, 18).rotateY(Math.PI / 2), IRON), tint(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 8).rotateZ(Math.PI / 2), RED),
  ...[0, 1, 2].map((k) => tint(new THREE.BoxGeometry(0.04, R * 1.9, 0.05).rotateX((k / 3) * Math.PI), PALE)),
]);

/** leaves, and bits of red paper: how many of each, and how long they are in the air (s) */
const LEAVES = 46, PAPER = 90, AIR = 3.2;
const UP = new THREE.Vector3(0, 1, 0);

export class WayView {
  private readonly cart: THREE.Group = new THREE.Group();
  private readonly body: THREE.Mesh;
  private readonly wheels: THREE.Mesh[];
  private readonly rope: THREE.Mesh;
  private readonly fair = new THREE.Group();
  private readonly lion: Lion;
  private readonly cabbage = cabbage();
  private readonly string: THREE.Mesh;
  private readonly bits: THREE.InstancedMesh;
  private readonly spec = MOMENTS.find((m): m is LionDance => m.kind === 'lion')!;
  private t = 0;
  constructor(scene: THREE.Scene, private readonly g: Game, phone: boolean) {
    const skin = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), round = wheel();
    this.body = new THREE.Mesh(cart(), skin); this.wheels = [-1, 1].map(() => new THREE.Mesh(round, skin));
    this.cart.add(this.body); this.cart.name = 'runaway';
    for (const m of [this.body, ...this.wheels]) m.castShadow = true;
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0xd8c08a, roughness: 0.8 }));
    // ---- the lion's: all of it stands where the place said, so it is made once
    const { from: [x, y, z], pole: [px, , pz], high } = this.spec, top = new THREE.Vector3(x, y + high + 1.7, z), foot = new THREE.Vector3(px, y, pz), way = top.clone().sub(foot), long = way.length();
    const stick = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: number): THREE.BufferGeometry => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r * 0.7, r, d.length(), 7).translate(0, d.length() / 2, 0); return tint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(a.x, a.y, a.z), c); };
    const at = (k: number): THREE.Vector3 => foot.clone().addScaledVector(way, k), side = new THREE.Vector3(-way.z, 0, way.x).normalize();
    const poles = join([
      stick(foot, top, 0.075, BAMBOO), ...[-1, 1].map((s) => stick(foot.clone().addScaledVector(side, s * 1.3).addScaledVector(new THREE.Vector3(way.x, 0, way.z).normalize(), -0.5), at(0.42), 0.05, BAMBOO)),
      ...[0.2, 0.42, 0.6, 0.78, 0.97].map((k) => stick(at(k), at(k + 0.1 / long), 0.1, k === 0.42 ? RED : 0x8a7434)),
      // flags all down it, red and gold
      ...[0.5, 0.58, 0.66, 0.74, 0.82, 0.9].map((k, i) => { const p = at(k); return tint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([p.x, p.y, p.z, p.x + way.x * 0.065, p.y + way.y * 0.065, p.z + way.z * 0.065, p.x + way.x * 0.02 + side.x * 0.2, p.y - 0.85, p.z + way.z * 0.02 + side.z * 0.2], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)), i % 2 ? GOLD : RED); }),
    ]);
    const pole = new THREE.Mesh(poles, skin); pole.castShadow = true;
    this.lion = new Lion({ x, y, z }, this.spec.ring); if (phone) this.lion.mesh.castShadow = false;
    this.string = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.7, 4).translate(x, y + high + 0.85, z), new THREE.MeshStandardNodeMaterial({ color: RED, roughness: 0.7 }));
    this.cabbage.scale.setScalar(2.1); this.cabbage.castShadow = true;
    this.drum = new THREE.Mesh(furniture([{ kind: 'drum', x: 0, y: 0, z: 0, face: 0, seed: 0.5 }]), skin); this.drum.castShadow = true;
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.09), new THREE.MeshStandardNodeMaterial({ roughness: 0.8, side: THREE.DoubleSide }), LEAVES + PAPER);
    this.bits.name = 'leaves'; this.bits.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < LEAVES + PAPER; i++) this.bits.setColorAt(i, c.setHex(i < LEAVES ? [0x6fa83e, 0x9cc65a, 0xdfe8b4][i % 3] : [0xd8301f, 0xb3221a, 0xf2b531][i % 3]));
    this.fair.add(pole, this.lion.mesh, this.string, this.cabbage, this.drum); this.fair.name = 'lion-dance';
    scene.add(this.cart, ...this.wheels, this.rope, this.fair, this.bits);
  }
  private readonly drum: THREE.Mesh;
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  /** from the hero's hand to what it took */
  private pull(hero: Vec, to: Vec): void {
    const { rope, a, b } = this;
    rope.visible = true; a.set(hero.x, hero.y + 1.25, hero.z); b.set(to.x, to.y, to.z).sub(a);
    rope.position.copy(a); rope.scale.y = b.length(); rope.quaternion.setFromUnitVectors(UP, b.normalize());
  }
  draw(dt: number, hero: Vec): void {
    const { g, rope } = this, run = g.moments.cart, dance = g.moments.lion;
    this.t += dt;
    rope.visible = false;
    this.cart.visible = !!run; for (const w of this.wheels) w.visible = !!run;
    if (run) this.roll(run, hero);
    this.fair.visible = !!dance; this.bits.visible = false;
    if (dance) this.fest(dance, dt, hero);
  }
  private roll(run: NonNullable<Game['moments']['cart']>, hero: Vec): void {
    const { cart, wheels } = this, { pos, facing, steep, broke, rolled } = run, jump = run.state === 'runs' ? Math.abs(Math.sin(rolled * 2.1)) * 0.05 + (steep < -0.15 ? Math.abs(Math.sin(rolled * 3.4)) * 0.1 : 0) : 0;
    // it stands on its wheels and its leg; on its nose, when it has met the wall
    const fall = broke ? Math.min(1, broke / 0.28) : 0, rest = run.state === 'held' && !run.speed ? 0.07 : 0, s = Math.sin(facing), c = Math.cos(facing);
    cart.rotation.set(0, 0, 0); cart.rotation.order = 'YXZ';
    cart.rotation.y = facing + 0.35 * fall; cart.rotation.x = -steep - rest + 0.42 * fall + (run.state === 'runs' ? 0.04 * Math.sin(rolled * 5.3) : 0); cart.rotation.z = 0.55 * fall * (broke ? 1 + 0.12 * Math.exp(-3 * broke) * Math.sin(broke * 22) : 1) + (run.state === 'runs' ? 0.05 * Math.sin(rolled * 2.7) : 0);
    cart.position.set(pos.x, pos.y + jump - 0.12 * fall, pos.z);
    wheels.forEach((w, i) => {
      const side = i ? 0.5 : -0.5;
      w.rotation.order = 'YXZ'; w.rotation.set(rolled / R, facing, 0);
      w.position.set(pos.x + c * side, pos.y + R + jump, pos.z - s * side);
      if (!fall) return;
      if (!i) { w.rotation.set(rolled / R, facing + 0.35, 0.5 * fall); w.position.y -= 0.1 * fall; return; }
      // the other one goes on without it, over the bridge, until it has had enough and lies down
      const way = run.m.wheel, long = way.slice(1).map((p, k) => Math.hypot(p[0] - way[k][0], p[2] - way[k][2])), all = long.reduce((a, b) => a + b, 0), GO = 4.6, k = Math.min(1, broke / GO);
      let d = all * (1 - (1 - k) ** 1.7), n = 0;
      const gone = d;
      while (n < long.length - 1 && d > long[n]) d -= long[n++];
      const f = d / long[n], [ax, ay, az] = way[n], [bx, by, bz] = way[n + 1], lies = Math.max(0, Math.min(1, (broke - GO + 0.5) / 0.9));
      w.position.set(ax + (bx - ax) * f, ay + (by - ay) * f + R + (0.05 - R) * lies ** 2, az + (bz - az) * f); w.rotation.set(gone / R, Math.atan2(bx - ax, bz - az) + 0.12 * Math.sin(broke * 4), (Math.PI / 2) * lies ** 2 + 0.1 * Math.sin(broke * 7) * k);
    });
    if (run.rope > 0) this.pull(hero, run.chest);
  }
  private fest(run: NonNullable<Game['moments']['lion']>, dt: number, hero: Vec): void {
    const { lion, cabbage, string, bits } = this, { greens: p, at, down, drum } = run;
    this.drum.position.set(drum.x, drum.y, drum.z); this.drum.rotation.y = drum.face;
    lion.still = run.state === 'hush';
    lion.draw(dt, hero, run.state === 'fed' ? 1 : 0.6);
    string.visible = down === null; cabbage.visible = down === null || down < EATEN;
    const sway = 0.1 * Math.sin(this.t * 1.7), to = lion.where;
    cabbage.position.set(p.x + sway, p.y, p.z); cabbage.rotation.y = this.t * 0.4;
    if (down !== null && down < EATEN) { const k = down / EATEN; cabbage.position.set(p.x + (to.x - p.x) * k, p.y + (to.y + 1.5 - p.y) * k + 1.4 * k * (1 - k), p.z + (to.z - p.z) * k); cabbage.rotation.x = k * 6; }
    if (run.rope > 0) this.pull(hero, cabbage.position);
    const u = down === null ? -1 : down - EATEN;
    if (u < 0 || u > AIR) return;
    bits.visible = true;
    const e = this.dummy;
    for (let i = 0; i < LEAVES + PAPER; i++) {
      const leaf = i < LEAVES, a = hash2(i, 1, 4) * Math.PI * 2, out = (leaf ? 1.6 : 2.6) * (0.3 + hash2(i, 2, 4)), v = (leaf ? 5.5 : 4.2) * (0.5 + 0.5 * hash2(i, 3, 4)), late = leaf ? 0 : hash2(i, 4, 4) * 0.9, w = Math.max(0, u - late);
      // (thrown up, and then they only fall as fast as paper does)
      const x = leaf ? to.x : at.x + Math.sin(a) * 0.8, z = leaf ? to.z : at.z + Math.cos(a) * 0.8, y0 = leaf ? 1.6 : 0.15, slow = 1 - Math.exp(-2.2 * w), y = Math.max(0.03, y0 + (v * slow) / 2.2 * 1.5 - 1.5 * Math.max(0, w - 0.35));
      e.position.set(x + Math.sin(a) * out * slow * 1.4, at.y + y, z + Math.cos(a) * out * slow * 1.4);
      const spin = y > 0.04 ? w : 0; e.rotation.set(y > 0.04 ? spin * (3 + 5 * hash2(i, 5, 4)) : Math.PI / 2, a + spin * 2, 0);
      e.scale.setScalar(w > 0 ? (leaf ? 1.6 : 0.75) * Math.min(1, (AIR - u) * 2) : 0); e.updateMatrix(); bits.setMatrixAt(i, e.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
  }
  private readonly dummy = new THREE.Object3D();
}
