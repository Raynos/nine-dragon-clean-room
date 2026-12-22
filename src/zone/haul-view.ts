// What fell, as it lies there: a thing knotted into a square of silk in the colour of its grade, on a ring of light, with a thin shaft over it
// so that it is found from across a roof. And the moment of a new level: a wave of gold goes out over the floor from his feet and light runs up
// round him. All of it is made when the place opens; in a fight only numbers change.
import * as THREE from 'three/webgpu';
import { attribute, float, fract, mix, positionLocal, sin, smoothstep, uniform, uv, vec3 } from 'three/tsl';
import type { Vec } from '../core/hook';
import type { Grade } from '../game/items';
import type { Fallen, Haul } from './haul';

/** so many can lie there at once: more than a mission ever drops in one fight */
const MOST = 6, TOSS = 0.55, RISE = 1.9;
/** the silk, and the light over it, by grade: undyed, jade, blue, gold */
const SILK: Record<Grade, number> = { 0: 0x8f8574, 1: 0x2f7a45, 2: 0x24569c, 3: 0xa5630f }, GLOW: Record<Grade, readonly [number, number, number]> = { 0: [0.75, 0.72, 0.64], 1: [0.25, 1.1, 0.42], 2: [0.22, 0.62, 1.6], 3: [1.7, 0.86, 0.2] };
const ss = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** a box in a cloth: square below, drawn together in folds above, and two ears of the knot. About 0.42 m wide */
function bundle(): THREE.BufferGeometry {
  const pos: number[] = [], shade: number[] = [], at: number[] = [], idx: number[] = [], RINGS = 30, SEGS = 72, sq = (a: number, n: number): number => 1 / (Math.abs(Math.cos(a)) ** n + Math.abs(Math.sin(a)) ** n) ** (1 / n);
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SEGS; i++) {
    const v = j / RINGS, a = (i / SEGS) * Math.PI * 2, top = ss(0.45, 0.95, v), body = v < 0.12 ? 0.86 + 0.14 * ss(0, 0.12, v) : 1;
    // (folds run up from the corners and get deeper as the cloth is gathered)
    const f = Math.sin(a * 11 + Math.sin(a * 3) * 1.3) * 0.5 + Math.sin(a * 23 + 1.7) * 0.25, r = (0.2 * sq(a, 2 + 4 * (1 - top)) * body * (1 - top) + 0.034 * top) * (1 + f * (0.025 + 0.26 * top * (1 - top) * 2 + 0.12 * top)), y = 0.24 * (1 - (1 - v) ** 1.5) + 0.06 * top;
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r); shade.push((0.55 + 0.45 * ss(-0.7, 0.6, f)) * (0.35 + 0.65 * ss(0, 0.16, v)) * (1 - 0.35 * top * (1 - ss(0.95, 1, v)))); at.push(i / SEGS * 5, v * 2.4);
    if (i < SEGS && j < RINGS) { const k = j * (SEGS + 1) + i; idx.push(k, k + SEGS + 1, k + 1, k + 1, k + SEGS + 1, k + SEGS + 2); }
  }
  // the knot: a tight ring round the neck, and four corners of the cloth that stand off from it and fall over
  const tube = (path: (t: number) => readonly [number, number, number], wide: (t: number) => readonly [number, number], n: number, dark: number): void => {
    const base = pos.length / 3, M = 14, p = new THREE.Vector3(), q = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3();
    for (let j = 0; j <= n; j++) {
      const t = j / n; p.set(...path(t)); q.set(...path(Math.min(1.02, t + 0.02))); dir.subVectors(q, p).normalize(); side.set(-dir.z, 0, dir.x); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); up.crossVectors(side, dir).normalize(); const [w, h] = wide(t);
      for (let i = 0; i <= M; i++) { const a = (i / M) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), pleat = 1 + 0.16 * Math.sin(a * 5) * (1 - t * 0.5); pos.push(p.x + side.x * c * w * pleat + up.x * s * h * pleat, p.y + side.y * c * w * pleat + up.y * s * h * pleat, p.z + side.z * c * w * pleat + up.z * s * h * pleat); shade.push(dark * (0.6 + 0.4 * ss(-0.6, 0.8, s) + 0.12 * Math.sin(a * 5))); at.push(i / M, t); }
      if (j < n) for (let i = 0; i < M; i++) { const k = base + j * (M + 1) + i; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); }
    }
  };
  tube((t) => [Math.cos(t * Math.PI * 2) * 0.036, 0.288 + Math.sin(t * 12.6) * 0.004, Math.sin(t * Math.PI * 2) * 0.036], () => [0.019, 0.024], 26, 0.85);
  for (const [a, len, high] of [[0.5, 0.15, 0.085], [2.2, 0.13, 0.1], [3.7, 0.155, 0.075], [5.3, 0.125, 0.095]] as const) tube((t) => [Math.cos(a) * (0.02 + len * t), 0.295 + high * Math.sin(t * 2.5) - 0.045 * t * t, Math.sin(a) * (0.02 + len * t)], (t) => [0.014 + 0.05 * Math.sin(Math.min(1, t * 1.15) * 2.75), Math.max(0.003, 0.014 * (1 - t))], 14, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const soft = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const flat = (r: number): THREE.BufferGeometry => new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2);

/** one that can lie there */
class Lot {
  readonly group = new THREE.Group(); private readonly thing: THREE.Mesh; private readonly silk = uniform(new THREE.Color()); private readonly glow = uniform(new THREE.Color()); private readonly on = uniform(0); private readonly t = uniform(0); what: Fallen | null = null; private gone = 0;
  constructor(shape: THREE.BufferGeometry) {
    const cloth = new THREE.MeshStandardNodeMaterial({ roughness: 0.46, metalness: 0 }), shade = attribute<'float'>('shade', 'float'), at = uv();
    // (a woven pattern of small gold rings, and a sheen where the cloth turns away)
    const cell = fract(at.mul(vec3(4, 4, 0).xy)).sub(0.5).length(), ring = smoothstep(0.05, 0.02, cell.sub(0.3).abs()); cloth.colorNode = mix(this.silk.mul(shade), vec3(0.62, 0.42, 0.14).mul(shade), ring.mul(0.55)); cloth.roughnessNode = mix(float(0.5), float(0.28), ring); cloth.emissiveNode = this.glow.mul(shade).mul(0.05);
    this.thing = new THREE.Mesh(shape, cloth); this.thing.castShadow = this.thing.receiveShadow = true;
    const halo = soft(), r = uv().sub(0.5).length().mul(2); halo.colorNode = this.glow.mul(smoothstep(0.05, 0.02, r.sub(0.62).abs()).mul(0.8).add(smoothstep(1, 0, r).pow(2).mul(0.55))).mul(this.on).mul(sin(this.t.mul(2.6)).mul(0.12).add(0.88));
    const beam = soft(), h = uv().y, across = uv().x.sub(0.5).abs().mul(2); beam.colorNode = this.glow.mul(smoothstep(1, 0, across).pow(3)).mul(smoothstep(1, 0.1, h)).mul(smoothstep(0, 0.06, h)).mul(this.on).mul(0.5);
    const floor = new THREE.Mesh(flat(0.62), halo), shafts = [0, Math.PI / 2].map((a) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2.6).translate(0, 1.3, 0), beam); m.rotation.y = a; return m; });
    floor.position.y = 0.03; for (const m of [floor, ...shafts]) { m.renderOrder = 4; m.castShadow = m.receiveShadow = false; } this.group.add(this.thing, floor, ...shafts); this.group.visible = false;
  }
  lies(what: Fallen): void { this.what = what; this.gone = 0; this.silk.value.setHex(SILK[what.item.grade]); this.glow.value.setRGB(...GLOW[what.item.grade]); this.group.visible = true; this.thing.rotation.set(0, what.id * 2.4, 0); this.thing.scale.setScalar(1); }
  takes(): void { this.gone = 1e-4; }
  warms(at: Vec, on: boolean): void { if (this.what) return; this.on.value = 0; this.thing.scale.setScalar(0.001); this.group.position.set(at.x, at.y + 0.5, at.z); this.group.visible = on; }
  /** false: it is through with this one */
  draw(dt: number, him: Vec): boolean {
    const { what, group: g, thing } = this; if (!what) return false; this.t.value += dt;
    if (this.gone) { // (up and into his hand)
      this.gone += dt; const k = Math.min(1, this.gone / 0.28), e = k * k; g.position.set(what.at.x + (him.x - what.at.x) * e, what.at.y + (him.y + 1.05 - what.at.y) * Math.sin(k * Math.PI / 2), what.at.z + (him.z - what.at.z) * e); thing.scale.setScalar(1 - 0.75 * e); this.on.value = 1 - k; if (k < 1) return true; this.what = null; g.visible = false; return false;
    }
    const k = Math.min(1, what.t / TOSS), { from, at } = what, hop = k < 1 ? 0 : Math.max(0, Math.sin((what.t - TOSS) * 16) * 0.05 * (1 - (what.t - TOSS) * 5)); g.position.set(from.x + (at.x - from.x) * k, from.y + (at.y - from.y) * k * k + 0.9 * Math.sin(k * Math.PI) + hop, from.z + (at.z - from.z) * k); thing.rotation.x = (1 - k) * 5; this.on.value = ss(TOSS, TOSS + 0.35, what.t); return true;
  }
}

/** the wave of a new level */
class Rises {
  readonly group = new THREE.Group(); private readonly far = uniform(0); private t = 9;
  constructor() {
    const wave = soft(), r = uv().sub(0.5).length().mul(2), { far } = this, gold = vec3(1.9, 1.05, 0.32), edge = far.mul(0.92), left = float(1).sub(far).max(0);
    // (a bright rim that runs out, with its light trailing behind it)
    wave.colorNode = gold.mul(smoothstep(0.05, 0, r.sub(edge).abs()).mul(1.5).add(smoothstep(edge.sub(0.45), edge, r).mul(smoothstep(edge.add(0.01), edge, r)).mul(0.22))).mul(left.pow(1.4));
    const pole = soft(), h = uv().y, a = uv().x, streak = sin(a.mul(Math.PI * 2 * 9)).mul(0.5).add(0.5).pow(3).mul(sin(a.mul(Math.PI * 2 * 23).add(2)).mul(0.3).add(0.7)), up = far.mul(1.6), head = smoothstep(up, up.sub(0.5), h).mul(smoothstep(up.sub(1), up.sub(0.2), h));
    pole.colorNode = gold.mul(streak.mul(0.9).add(0.1)).mul(head).mul(smoothstep(1, 0.55, h)).mul(left.pow(0.6)).mul(1.7);
    const motes = soft(), seat = attribute<'vec4'>('seat', 'vec4'), rise = far.mul(seat.z).mul(2.6), turn = seat.x.add(far.mul(seat.w).mul(2)); motes.positionNode = positionLocal.mul(left.pow(0.5)).add(vec3(sin(turn.add(Math.PI / 2)).mul(seat.y), rise.add(0.1), sin(turn).mul(seat.y))); motes.colorNode = gold.mul(smoothstep(1, 0, uv().sub(0.5).length().mul(2)).pow(2)).mul(smoothstep(0, 0.08, far)).mul(left).mul(2);
    const bits = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(0.022, 1) as unknown as THREE.InstancedBufferGeometry), N = 60, seats = new Float32Array(N * 4); bits.instanceCount = N; for (let i = 0; i < N; i++) seats.set([i * 2.399, 0.35 + 0.75 * ((i * 0.618) % 1), 0.35 + 0.65 * ((i * 0.377) % 1), i % 2 ? 1 : -0.7], i * 4); bits.setAttribute('seat', new THREE.InstancedBufferAttribute(seats, 4));
    for (const [geo, mat, y] of [[flat(3.4), wave, 0.04], [new THREE.CylinderGeometry(0.62, 0.5, 2.7, 48, 1, true).translate(0, 1.35, 0), pole, 0], [bits, motes, 0]] as const) { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.renderOrder = 5; m.frustumCulled = false; this.group.add(m); }
    this.group.visible = false;
  }
  warms(at: Vec, on: boolean): void { if (this.t < RISE) return; this.far.value = 1; this.group.position.set(at.x, at.y, at.z); this.group.visible = on; }
  begins(): void { this.t = 0; this.group.visible = true; }
  draw(dt: number, him: Vec): void { if (this.t >= RISE) return; this.t += dt; const k = this.t / RISE; this.far.value = 1 - (1 - Math.min(1, k)) ** 2; this.group.position.set(him.x, him.y, him.z); if (k >= 1) this.group.visible = false; }
}

/** what the page keeps for one place: put it into the game's `extras` */
export class HaulView {
  private readonly shape = bundle(); private readonly lots = Array.from({ length: MOST }, () => new Lot(this.shape)); private readonly rises = new Rises(); readonly group = new THREE.Group();
  /** `him`: where he is drawn; `mine`: is this the place he is in? Two may be open at once */
  constructor(haul: Haul, private readonly him: () => Vec, mine: () => boolean, sound: (id: 'pickup' | 'cash' | 'level_up' | 'xp_tick') => void = () => {}) {
    this.group.add(...this.lots.map((l) => l.group), this.rises.group);
    haul.on((e) => {
      if (!mine()) return;
      if (e.type === 'fell') this.lots.find((l) => !l.what)?.lies(e.what);
      if (e.type === 'took') { this.lots.find((l) => l.what?.item === e.item)?.takes(); sound('pickup'); }
      if (e.type === 'paid') sound(e.coins ? 'cash' : 'xp_tick'); if (e.type === 'level') { this.rises.begins(); sound('level_up'); }
    });
  }
  /** its first pictures are behind the black: one of each is drawn in them, unlit and too small to be seen, or the first thing of all would lie there for a second before anybody sees it */
  private first = 40;
  draw(dt: number): void {
    const him = this.him(); if (this.first > 0) { this.first--; this.lots[0].warms(him, this.first > 0); this.rises.warms(him, this.first > 0); }
    for (const l of this.lots) if (l.what) l.draw(dt, him); this.rises.draw(dt, him);
  }
  stop(): void { this.group.removeFromParent(); }
}
