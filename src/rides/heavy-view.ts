// What the big doors and the pumps look like in their grey rooms: weight, edges and marks one can read them by, not the city.
// Cost: a room is two or three baked meshes, a door one or two, a pump two; the crank, its drum and the rollers turn by themselves.
import * as THREE from 'three/webgpu';
import { cameraPosition, color, float, fract, fwidth, length, mix, mx_noise_float, positionLocal, positionWorld, smoothstep, vec3 } from 'three/tsl';
import { clamp } from '../core/rng';
import { ball, bar, disc, GroundView, I, person, pipe, put, about, v } from './ground-view';
import { crankOf, GATE, HEAVY, IRON, PUMP, STORM, type HeavyId, type HeavyRun } from './heavy';
import { AIR, Bake, rgb, type Air, type Rgb } from './scenery';

const ROOM: Air = { ...AIR.rock, fog: 0x15161a, near: 26, far: 120, hemi: 2, sky: 0x8492ae, ground: 0x4a4138 };
const LOOK: Record<HeavyId, Air> = { gate: ROOM, pumps: { ...ROOM, fog: 0x1a1412, hemi: 1.7, ground: 0x6a3a22 }, iron: { ...ROOM, hemi: 1.2, near: 12, far: 60 }, storm: { ...ROOM, fog: 0x141a22, near: 60, far: 420, hemi: 1.9, sky: 0x8aa2c4 } };
const STEEL = rgb(0x5f686e), RIB = rgb(0x474f55), IRONS = rgb(0x3b4044), YELLOW = rgb(0xc99a2e), BLACK = rgb(0x17181a), PLATE = rgb(0x6d6a64), WALL = rgb(0x7d7a74);

export class HeavyView extends GroundView {
  /** what turns: about which axis, and how far now (rad) */
  private readonly spins: { mesh: THREE.Object3D; axis: 'x' | 'z'; by: () => number }[] = []; private walkers: { mesh: THREE.InstancedMesh; n: number } | null = null; private red: { at: THREE.Vector3; k: () => number }[] = []; private time = 0;
  constructor(readonly run: HeavyRun) { super(run, LOOK[run.id]); this[run.id](); }

  /** a steel leaf with ribs, and its foot striped so that one sees where it is */
  private steel(b: Bake, metal: Bake, half: number, tall: number, thick: number, holes: { x: number; half: number; tall: number } | null = null): void {
    const parts: [number, number, number, number][] = holes ? [[-half, holes.x - holes.half, 0, tall], [holes.x + holes.half, half, 0, tall], [holes.x - holes.half, holes.x + holes.half, holes.tall, tall]] : [[-half, half, 0, tall]];
    for (const [x0, x1, y0, y1] of parts) {
      metal.box(I, (x0 + x1) / 2, (y0 + y1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2, thick * 0.7, STEEL); const n = Math.max(1, Math.round((x1 - x0) / 1.4));
      for (let i = 0; i <= n; i++) metal.box(I, x0 + 0.06 + ((x1 - x0 - 0.12) * i) / n, (y0 + y1) / 2, 0, 0.06, (y1 - y0) / 2, thick, RIB); for (let y = y0 + 1.5; y < y1 - 0.3; y += 1.5) metal.box(I, (x0 + x1) / 2, y, 0, (x1 - x0) / 2, 0.05, thick * 0.95, RIB);
      if (y0 === 0) { const m = Math.round((x1 - x0) / 0.32); for (let i = 0; i < m; i++) b.box(I, x0 + ((i + 0.5) * (x1 - x0)) / m, 0.13, 0, (x1 - x0) / m / 2, 0.13, thick + 0.012, i % 2 ? YELLOW : BLACK); }
    }
  }
  private strung(b: Bake, glow: Bake, x: number, y: number, z: number, k = 1.4, c = 0xffc27a): void { put(glow, ball, v(x, y, z), v(0.14, 0.18, 0.14), rgb(c, 5)); b.box(I, x, y + 0.24, z, 0.05, 0.08, 0.05, IRONS); this.lamp(v(x, y - 0.25, z), c, k); }

  // ---------------------------------------------------------------- the gate he winds, and the steel behind it
  private gate(): void {
    const { half, tall, steel, crank } = GATE, [bars, door] = this.run.rides.rides, b = new Bake(), metal = new Bake(), glow = new Bake(), { rng } = this;
    this.ground(b, (s) => (s.hx < 0.4 && s.hy < 1 ? IRONS : s.tone === 'floor' ? PLATE : WALL)); for (let z = -12; z < 26; z += 2) b.box(I, 0, 0.004, z, 7, 0.004, 0.02, rgb(0x55524d));
    // where the steel comes down: a groove across the street, and its rails up the walls
    b.box(I, 0, 0.006, steel.z, 7, 0.006, 0.3, BLACK); for (const e of [-1, 1]) metal.box(I, e * 6.92, 3.5, steel.z, 0.08, 3.5, 0.4, IRONS); b.box(I, 0, 6.3, steel.z, 7, 0.7, 0.55, rgb(0x5d5a55));
    this.strung(b, glow, 0, 3.9, -4); this.strung(b, glow, -4.4, 3.6, -1.2); this.strung(b, glow, 0, 4.4, 5); this.strung(b, glow, -4, 4.4, 11, 1.2); this.strung(b, glow, 4, 4.4, 11, 1.2); this.strung(b, glow, 0, 4.6, 21, 1.4);
    // the drum over the crank, and its rope over the gate
    metal.box(I, crank.x, 2.55, -0.5, 0.55, 0.06, 0.18, IRONS); bar(metal, v(crank.x, 2.9, -0.5), v(0, 5.6, -0.42), 0.02, BLACK); for (let i = 0; i < 6; i++) person(b, -2 + i * 0.8 + rng.next() * 0.3, 0, 4.2 + rng.next() * 1.2, rng);
    this.bake(this.group, b, this.solid); this.bake(this.group, metal, this.metal); this.bake(this.group, glow, this.glow, false);
    this.car(bars, (_b, m) => { for (let i = 0; i < 13; i++) bar(m, v(-half + 0.1 + (i * (2 * half - 0.2)) / 12, 0, 0), v(-half + 0.1 + (i * (2 * half - 0.2)) / 12, tall, 0), 0.045, STEEL); for (const y of [0.06, 1.1, 2.1, tall - 0.06]) m.box(I, 0, y, 0, half, 0.06, 0.07, RIB); });
    this.car(door, (c, m) => this.steel(c, m, steel.half, steel.tall, steel.thick));
    // the wheel in his hands, and a ratchet that shows its teeth
    const wheel = new Bake(), wind = crankOf(this.run)!, turned = (): number => -wind.asking.share * GATE.turns * Math.PI * 2; put(wheel, new THREE.TorusGeometry(0.42, 0.035, 8, 28), v(0, 0, 0), v(1, 1, 1), rgb(0x9a3a26)); for (let i = 0; i < 3; i++) wheel.box(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3), 0, 0, 0, 0.42, 0.025, 0.02, IRONS); put(wheel, pipe, v(0.4, 0, -0.1), v(0.03, 0.2, 0.03), rgb(0x6a4a30), about(1, 0, 0, Math.PI / 2));
    const drum = new Bake(); put(drum, disc, v(0, 0, 0), v(0.34, 0.3, 0.34), rgb(0x7a6a50), about(1, 0, 0, Math.PI / 2)); for (let i = 0; i < 20; i++) drum.box(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 10), 0.37, 0, -0.12, 0.05, 0.035, 0.04, IRONS);
    for (const [bake, y, z, k] of [[wheel, 1.12, -0.62, 1], [drum, 2.92, -0.5, 0.25]] as const) { const g = new THREE.Group(); this.bake(g, bake, this.metal); g.position.set(crank.x, y, z); this.group.add(g); this.spins.push({ mesh: g, axis: 'z', by: () => turned() * k }); }
  }

  // ---------------------------------------------------------------- the pumps
  private pumps(): void {
    const { n, half, long, deck, top, mouth, gate: g, from, to } = PUMP, b = new Bake(), metal = new Bake(), glow = new Bake(), { rng } = this, all = this.run.rides.rides, fire = rgb(0xff6a24, 3);
    this.ground(b, (s) => (s.hz === 0.12 ? null : s.tone === 'floor' ? rgb(0x5d5854) : s.z > mouth.z - 1 && Math.abs(s.x) < 12 && s.hz > 0.4 ? rgb(0x6a4436) : WALL)); for (let z = -24; z < 26; z += 3) b.box(I, 0, 0.004, z, 11, 0.004, 0.025, rgb(0x46423e));
    // the rollers they come on, with rails to both sides
    for (const e of [-1, 1]) metal.box(I, e * (half - 0.1), 0.05, (from + to) / 2, 0.05, 0.05, (to - from) / 2, IRONS); for (let z = from; z < to; z += 1.1) put(metal, pipe, v(0, 0.07, z), v(0.075, (half - 0.2) * 2, 0.075), rgb(0x7c8288), about(0, 0, 1, Math.PI / 2));
    // the fire at the end, seen through its mouth
    glow.box(I, 0, 1.6, to + 0.4, mouth.half + 0.3, 1.6, 0.1, fire); glow.box(I, 0, 0.02, mouth.z + 8, mouth.half - 0.2, 0.012, 4, rgb(0xff5a1c, 1.5)); this.lamp(v(0, 2.6, mouth.z - 1), 0xff6a2a, 3.4); this.lamp(v(0, 1.8, mouth.z + 6), 0xff5a1c, 3); for (const e of [-1, 1]) metal.box(I, e * (mouth.half + 0.2), mouth.tall / 2, mouth.z - 0.55, 0.2, mouth.tall / 2, 0.06, IRONS); metal.box(I, 0, mouth.tall + 0.2, mouth.z - 0.55, mouth.half + 0.4, 0.2, 0.06, IRONS);
    // the chains in it: red from behind
    for (let i = 0; i < 27; i++) for (let k = 0; k < 13; k++) b.box(I, -1.56 + i * 0.12, mouth.tall - 0.15 - k * 0.3, mouth.z + (i % 2 ? 0.05 : -0.05), k % 2 ? 0.012 : 0.03, 0.13, k % 2 ? 0.03 : 0.012, rgb(0x3a2c26));
    for (let i = 0; i < 9; i++) b.box(I, -1.6 + i * 0.4, mouth.tall + 0.2, mouth.z - 0.63, 0.2, 0.2, 0.02, i % 2 ? YELLOW : BLACK);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) this.strung(b, glow, e * 7.5, 5.2, -18 + i * 12, 2, i > 2 ? 0xff9a58 : 0xffc27a); this.strung(b, glow, 0, 3.6, -33, 1.2);
    b.box(I, 0, 0.006, g.z, g.half, 0.006, 0.34, BLACK); for (let i = 0; i < 9; i++) person(b, (i % 2 ? 1 : -1) * (8.6 + rng.next() * 1.4), 0, -16 + i * 4.4, rng, false, 0x6a5a48);
    this.bake(this.group, b, this.solid); this.bake(this.group, metal, this.metal); this.bake(this.group, glow, this.glow, false);
    // one shaft, with a fan at one end and a pump at the other
    const hues = [0x4f6e5e, 0x5a6e52, 0x486a68];
    for (let i = 0; i < n; i++) this.car(all[i], (c, m) => {
      const green = (k = 1): Rgb => rgb(hues[i % 3], k), flat = about(1, 0, 0, Math.PI / 2); m.box(I, 0, -0.11, -0.7, half, 0.11, long - 0.7, RIB); for (const e of [-1, 1]) m.box(I, e * (half - 0.12), -0.42, -0.7, 0.12, 0.22, long - 0.8, IRONS); for (let z = -4.6; z < 3.4; z += 1.1) m.box(I, 0, -0.38, z, half - 0.1, 0.09, 0.08, IRONS);
      m.box(new THREE.Matrix4().makeRotationY(0.62).setPosition(0.73, -0.29, long - 0.72), 0, 0, 0, 0.98, 0.29, 0.3, YELLOW); m.box(new THREE.Matrix4().makeRotationY(-0.496).setPosition(-0.55, -0.29, long - 0.68), 0, 0, 0, 1.12, 0.29, 0.3, YELLOW);
      put(c, disc, v(0, top / 2, 2.2), v(PUMP.body - 0.02, 2.5, top / 2 - 0.02), green(), flat); put(c, disc, v(0, top / 2, -0.7), v(0.62, 3.6, 0.62), green(0.8), flat); put(c, disc, v(0, top / 2, -3.6), v(PUMP.body - 0.02, 2.6, top / 2 - 0.02), green(1.1), flat); c.box(I, 0, top - 0.07, -0.6, PUMP.body - 0.04, 0.07, long - 0.95, green(0.9)); for (const z of [-4.6, -2.6, -1.2, 0.2, 1.1, 3.2]) c.box(I, 0, top / 2, z, PUMP.body, top / 2 - 0.03, 0.07, green(0.65));
      for (let k = 0; k < 8; k++) m.box(new THREE.Matrix4().makeRotationZ((k * Math.PI) / 4).setPosition(0, top / 2, 3.52), 0.42, 0, 0, 0.38, 0.13, 0.03, rgb(0x8d8f8c)); put(m, disc, v(0, top / 2, 3.55), v(0.2, 0.14, 0.2), IRONS, flat); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; put(m, ball, v(Math.cos(a) * 0.68, top / 2 + Math.sin(a) * 0.9, -4.92), v(0.07, 0.07, 0.05), rgb(0x9a9c98)); }
      // rungs up its sides, and the ropes it is held by
      for (const e of [-1, 1]) { for (const y of [0.6, 1.1, 1.6]) bar(m, v(e * 0.92, y, -0.9), v(e * 0.92, y, -0.4), 0.025, rgb(0xb08a3a)); bar(c, v(e * 1.3, 0.05, -4.6), v(e * 1.3, 0.05, 4.2), 0.03, rgb(0xa58a5e)); }
    });
    this.car(all[n], (c, m) => this.steel(c, m, g.half, g.tall, 0.25));
  }

  // ---------------------------------------------------------------- the iron door
  private iron(): void {
    const { wide, tall, thick } = IRON, b = new Bake(), glow = new Bake(), metal = new Bake(); this.ground(b, (s) => (s.tone === 'floor' ? rgb(0x565a58) : rgb(0x6c706c))); this.strung(b, glow, 1.4, 2.7, 4.5, 1); this.strung(b, glow, 0.4, 2.7, -3.4, 0.9, 0xffd9a0);
    for (const e of [-1, 1]) metal.box(I, e * (wide / 2 + 0.07), tall / 2, 0.02, 0.06, tall / 2, 0.1, IRONS); metal.box(I, 0, tall + 0.09, 0.02, wide / 2 + 0.13, 0.07, 0.1, IRONS);
    // the water it is shut on: over the floor on his side
    const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 11).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x16211f, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.8 })); water.position.set(0, 0.16, 5.55); this.group.add(water);
    this.bake(this.group, b, this.solid); this.bake(this.group, metal, this.metal); this.bake(this.group, glow, this.glow, false);
    this.car(this.run.rides.rides[0], (_c, m) => { const w = wide / 2; m.box(I, 0, tall / 2, 0, w, tall / 2, thick * 0.6, rgb(0x5a4a40)); for (const y of [0.12, tall / 2, tall - 0.12]) m.box(I, 0, y, 0, w, 0.07, thick, RIB); for (const e of [-1, 1]) m.box(I, e * (w - 0.06), tall / 2, 0, 0.06, tall / 2, thick, RIB); for (let y = 0.3; y < tall; y += 0.26) for (const e of [-1, 1]) put(m, ball, v(e * (w - 0.06), y, thick), v(0.025, 0.025, 0.02), rgb(0x8a8078)); put(m, new THREE.TorusGeometry(0.15, 0.022, 6, 18), v(0, 1.1, thick + 0.05), v(1, 1, 1), rgb(0x9a3a26)); put(m, new THREE.TorusGeometry(0.15, 0.022, 6, 18), v(0, 1.1, -thick - 0.05), v(1, 1, 1), rgb(0x9a3a26)); });
  }

  // ---------------------------------------------------------------- the storm doors
  private storm(): void {
    const { half: w, tall, thick, small } = STORM, b = new Bake(), glow = new Bake(), metal = new Bake(), { rng } = this, [l, r, tiny] = this.run.rides.rides, hx = w / 2 - 0.02;
    this.square(); this.ground(b, (s) => (s.tone === 'floor' ? null : rgb(0x6e7276))); b.box(I, 0, 0.008, 0, w, 0.008, 0.42, BLACK); for (const e of [-1, 1]) for (let i = 0; i < 40; i++) b.box(I, -w + 0.2 + i * 0.4, 0.01, e * 0.62, 0.2, 0.008, 0.1, i % 2 ? YELLOW : BLACK);
    // lamps on his side, cold; behind the doors warm light, which is all one sees of them from high up
    for (const x of [-6, 0, 6]) this.strung(b, glow, x, 5.6, -8, 0.9, 0xcfe0f4); for (const x of [-4, small.x, 7]) this.strung(b, glow, x, 4.2, 6, 2.2, 0xffa850); this.lamp(v(small.x, 1.6, 1.8), 0xffb060, 2.4);
    // the two gate houses: an edge round each roof, and one window with a light in it
    for (const e of [-1, 1]) { const x = e * (w + 4.5), edge = rgb(0x8d9498); for (const z of [-5.6, 5.6]) { for (const q of [-1, 1]) { b.box(I, x + q * 4.55, 12.12, z, 0.16, 0.2, 5.1, edge); b.box(I, x, 12.12, z + q * 5.05, 4.7, 0.2, 0.16, edge); } b.box(I, x, 12.01, z, 4.4, 0.01, 4.9, rgb(0x4c5054)); } const at = x - e * (e > 0 ? 2.1 : 0.6), y = e > 0 ? 8.3 : 6.4; glow.box(I, at, y, -10.62, 0.62, 0.8, 0.03, rgb(0xffb469, 2.6)); for (const q of [-1, 0, 1]) b.box(I, at + q * 0.64, y, -10.67, 0.05, 0.88, 0.05, IRONS); b.box(I, at, y - 0.9, -10.74, 0.8, 0.06, 0.16, edge); }
    glow.box(I, small.x, 0.02, 2.4, small.half, 0.01, 1.9, rgb(0xffa850, 1.2)); this.bake(this.group, b, this.solid);
    // four of them wind the small leaf: a crank with two long bars, on the far side of it and to one side
    const cx = small.x + 2.3; metal.box(I, cx, 0.45, 2.1, 0.34, 0.45, 0.3, IRONS); bar(metal, v(cx, 1.1, 2.1), v(small.x, small.tall + 1.1, 0.5), 0.02, BLACK); for (const [x, z] of [[-1.05, 1.75], [-1.05, 2.45], [1.05, 1.75], [1.05, 2.45]]) { const c = new Bake(); person(c, 0, 0, 0, rng, false, 0x3f5a86); const g = new THREE.Group(); this.bake(g, c, this.solid); g.position.set(cx + x, 0, z); this.group.add(g); const way = x > 0 ? 1 : -1; this.spins.push({ mesh: g, axis: 'x', by: () => (this.winding ? 0.16 * Math.sin(this.time * 9 + (way > 0 ? 0 : Math.PI)) : 0) }); }
    this.bake(this.group, metal, this.metal); this.bake(this.group, glow, this.glow, false);
    const crank = new Bake(); bar(crank, v(-1.1, 0, 0), v(1.1, 0, 0), 0.04, rgb(0x8a8f94)); for (const e of [-1, 1]) { bar(crank, v(e * 0.62, 0, 0), v(e * 0.62, 0.3, 0), 0.03, rgb(0x8a8f94)); bar(crank, v(e * 0.62, 0.3, 0), v(e * 1.2, 0.3, 0), 0.03, rgb(0x8a8f94)); } const cg = new THREE.Group(); this.bake(cg, crank, this.metal); cg.position.set(cx, 1.05, 2.1); this.group.add(cg); this.spins.push({ mesh: cg, axis: 'x', by: () => Math.max(0, tiny.s - w) / small.turn * Math.PI * 2 });
    for (const [ride, hole] of [[l, null], [r, { x: small.x - w / 2, half: small.half + 0.03, tall: small.tall }]] as const) this.car(ride, (c, m) => this.steel(c, m, hx, tall, thick, hole)); this.car(tiny, (_c, m) => { m.box(I, 0, small.tall / 2, 0, small.half, small.tall / 2, 0.09, rgb(0x8a6a3a)); for (const y of [0.1, 1, 1.9]) m.box(I, 0, y, 0, small.half, 0.05, 0.11, RIB); });
    // they come through it one at a time, each with a lamp, and go over the square in a thin line
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), this.glow, 26), one = new Bake(); person(one, 0, 0, 0, rng, false, 0x6a5a50); const coats = new THREE.InstancedMesh(one.geometry(), this.solid, 26), hue = new Float32Array(lamps.geometry.attributes.position.count * 3).fill(0); for (let i = 0; i < hue.length; i += 3) { hue[i] = 6; hue[i + 1] = 3.2; hue[i + 2] = 1.2; } lamps.geometry.setAttribute('color', new THREE.BufferAttribute(hue, 3)); lamps.frustumCulled = coats.frustumCulled = false; this.group.add(lamps, coats);
    // what one sees of it from high up: the light that falls out of it on the square, wider and further as it opens, and a pool round every lamp
    const light = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), at: number[] = [], c: number[] = [], idx: number[] = [], N = 14;
    for (let i = 0; i <= N; i++) { const t = i / N, half = small.half + 4.6 * t, k = 2.3 * (1 - t) ** 1.5; for (const [e, q] of [[-1, 0], [-0.72, 1], [0.72, 1], [1, 0]]) { at.push(e * half, 0, -t); c.push(1.5 * k * q, 0.74 * k * q, 0.26 * k * q); } if (i < N) for (let j = 0; j < 3; j++) { const o = i * 4 + j; idx.push(o, o + 1, o + 5, o, o + 5, o + 4); } }
    const fan = new THREE.BufferGeometry(); fan.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); fan.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); fan.setIndex(idx); const wetLight = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), w2 = positionWorld.xz; wetLight.colorNode = vec3(mix(float(0.5), float(1.9), smoothstep(-0.15, 0.4, mx_noise_float(vec3(w2.x.mul(0.55), 3, w2.y.mul(0.3))))).mul(mx_noise_float(vec3(w2.x.mul(2.6), 9, w2.y.mul(0.7))).mul(0.45).add(1)).mul(mix(float(0.16), float(1), smoothstep(18, 95, length(positionWorld.sub(cameraPosition)))))); /* (strong from high up; to somebody who stands in it a shine on wet ground, not a white carpet) */ const fallen = new THREE.Mesh(fan, wetLight); fallen.position.set(small.x, 0.03, -thick - 0.02); fallen.frustumCulled = false; this.group.add(fallen); this.fan = fallen;
    const pool = new THREE.CircleGeometry(1.25, 20).rotateX(-Math.PI / 2), pc = new Float32Array(pool.attributes.position.count * 3); pc.set([1.1, 0.56, 0.2], 0); pool.setAttribute('color', new THREE.BufferAttribute(pc, 3)); this.pools = new THREE.InstancedMesh(pool, light, 26); this.pools.frustumCulled = false; this.group.add(this.pools); { let at = 0; for (let i = 0; i < 26; i++) { this.goes.push({ at, pace: i === 7 ? 0.98 : 1.25 + rng.next() * 0.05, off: (rng.next() - 0.5) * 0.9, sway: rng.next() * 6, size: 0.82 + rng.next() * 0.34 }); at += i === 7 ? 5.2 : [2, 3, 9, 14, 15, 20].includes(i) ? 0.75 + rng.next() * 0.3 : 1.9 + rng.next() * 2; } } this.walkers = { mesh: lamps, n: 26 }; this.coats = coats;
  }
  /** The square before them: wet slabs that go off into the haze. It has no edge, from the ground nor from 150 m up */
  private square(): void {
    const m = new THREE.MeshStandardNodeMaterial({ metalness: 0.02 }), p = positionLocal.xz, wet = smoothstep(-0.6, 0.7, mx_noise_float(vec3(p.x.mul(0.09), 0, p.y.mul(0.09)))), here = smoothstep(96, 14, length(p)), big = mx_noise_float(vec3(p.x.mul(0.035), 7, p.y.mul(0.035))).mul(0.3).add(1);
    // (joints: a dark line every three metres one way and six the other, gone where they are finer than a dot)
    const joint = (at: ReturnType<typeof float>, every: number) => { const u = at.div(every), d = fract(u).sub(0.5).abs().mul(every), w = fwidth(at).max(0.02); return smoothstep(w.mul(1.5).add(0.02), 0.02, float(every / 2).sub(d)).mul(smoothstep(0.5, 0.08, w)); };
    const lines = joint(p.x as never, 3).max(joint(p.y as never, 6)).mul(0.3).oneMinus();
    m.colorNode = color(0x5a5e62).mul(big).mul(mix(float(1.05), float(0.72), wet)).mul(lines).mul(here); m.roughnessNode = mix(float(0.86), float(0.34), wet.mul(here)); m.emissiveNode = color(this.air.fog).mul(here.oneMinus());
    const disc = new THREE.Mesh(new THREE.CircleGeometry(240, 64).rotateX(-Math.PI / 2), m); disc.receiveShadow = true; this.group.add(disc);
  }
  /** who comes through it: when, how fast, how far beside the others; two or three keep together, and one falls behind */
  private readonly goes: { at: number; pace: number; off: number; sway: number; size: number }[] = [];
  private coats: THREE.InstancedMesh | null = null; private pools: THREE.InstancedMesh | null = null; private fan: THREE.Mesh | null = null; private since = 0;
  /** the four are at their crank */
  private get winding(): boolean { const t = this.run.rides.rides[2]; return t.to === 2; }

  override update(dt: number, k: number): void {
    super.update(dt, k); this.time += dt; for (const s of this.spins) s.mesh.rotation[s.axis] = s.by();
    if (!this.walkers || !this.coats) return;
    const { mesh, n } = this.walkers, open = this.run.rides.rides[2].at === 2, m = new THREE.Matrix4(); this.since = open ? this.since + dt : 0;
    { const up = clamp((this.run.rides.rides[2].s - STORM.half) / STORM.small.tall, 0, 1); if (this.fan) { this.fan.visible = up > 0.01; this.fan.scale.set(1, 1, 1 + 25 * up); } }
    for (let i = 0; i < n; i++) {
      const g = this.goes[i], walked = clamp((this.since - g.at) * g.pace, 0, 44), on = walked > 0 && walked < 44, z = 3 - walked, out = clamp((walked - 3.2) / 4, 0, 1), step = walked * 3 + g.sway, x = STORM.small.x - 5 * clamp((walked - 5) / 34, 0, 1) ** 1.3 + out * (g.off + 0.25 * Math.sin(walked * 0.35 + g.sway)), y = on ? 0 : -50;
      const swing = 0.11 * Math.sin(step), lx = x + 0.3 + swing, lz = z + 0.07 * Math.cos(step * 0.5);
      mesh.setMatrixAt(i, m.makeTranslation(lx, y + 1.05 + 0.04 * Math.abs(Math.sin(step)), lz)); this.pools!.setMatrixAt(i, m.makeScale(g.size, 1, g.size).setPosition(lx + swing, y + 0.045 + i * 0.0004, lz)); this.coats.setMatrixAt(i, m.makeRotationY(Math.PI).setPosition(x, y + Math.abs(Math.sin(step)) * 0.03, z));
    }
    mesh.instanceMatrix.needsUpdate = this.coats.instanceMatrix.needsUpdate = this.pools!.instanceMatrix.needsUpdate = true;
  }
}
export { HEAVY };
