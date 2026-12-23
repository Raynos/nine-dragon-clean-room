// What burns and bursts in a fight, drawn: the torch man's flame, the marksman's red line, the grenade man's tin on its way and blinking on the ground, and
// what a tin or the hero's own firework does when it goes off. The rules of them are in foes/kinds and combat/fighter.ts; this only shows them.
// Part of contact.ts, so every fight on every page has it.
//
// Cost: one draw for fire and smoke, one for the lines, one for the tins, one for their light on the ground. All of them are in the scene from the start with
// nothing in them, so that their shaders are there before the first of them is needed.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import type { Foe } from '../foes/foe';
import type { Shown } from '../foes/mind';
import * as TSL from 'three/tsl';
import { attribute, cameraPosition, clamp, float, length, mix, normalize, positionGeometry, smoothstep, texture, uv, vec2, vec3 } from '../look/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const { cross, varying } = TSL as unknown as Record<string, N>;

/** The end of what he holds, where it was in the last picture (bodies.ts): the tip of the lance, the muzzle of the long gun */
export const TIPS = new WeakMap<Foe, Vec>();

const MOST = 900, LINES = 8, TINS = 8;
/** The flame: how fast it leaves the lance (m/s), how much of that it loses, how long a tongue of it lives (s), how many a second, and half its width at the lance (rad).
 *  Together they fill what it hurts and no more: 4.2 m from him, 22 degrees to either side (foes/kinds/torch.ts) */
const FLAME = { speed: 13.5, slows: 2.9, lives: 0.42, rate: 430, wide: 0.46, out: 1.05, high: 0.98 } as const;
/** how high a tin flies over the straight way (m) */
const ARC = 2.2;
/** s that a burst's light stays */
const GLOWS = 0.32;

type Kind = 'flame' | 'pilot' | 'ball' | 'flash' | 'smoke' | 'spark' | 'dust';
interface Bit { kind: Kind; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; span: number; from: number; to: number; seed: number; floor: number }
interface Ball { from: Vec; to: Vec; t: number; air: number; back: boolean }

/** one small tile of noise for torn edges: two sizes of it, made once */
let torn: THREE.DataTexture | null = null;
function tearing(): THREE.DataTexture {
  if (torn) return torn;
  const n = 64, data = new Uint8Array(n * n * 4), dice = (i: number, k: number): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const at = (x: number, y: number, cells: number, k: number): number => {
    const fx = (x / n) * cells, fy = (y / n) * cells, a = Math.floor(fx), b = Math.floor(fy), u = fx - a, v = fy - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (i: number, j: number): number => dice((i % cells) + (j % cells) * cells, k);
    return (q(a, b) * (1 - s) + q(a + 1, b) * s) * (1 - t) + (q(a, b + 1) * (1 - s) + q(a + 1, b + 1) * s) * t;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; data[i] = 255 * (at(x, y, 4, 1) * 0.6 + at(x, y, 8, 2) * 0.4); data[i + 1] = 255 * (at(x, y, 8, 3) * 0.55 + at(x, y, 16, 4) * 0.45); data[i + 3] = 255; }
  torn = new THREE.DataTexture(data, n, n); torn.wrapS = torn.wrapT = THREE.RepeatWrapping; torn.magFilter = torn.minFilter = THREE.LinearFilter; torn.needsUpdate = true; return torn;
}
/** light that adds itself and smoke that covers, in one draw: what comes out is laid over what is there, less so much of it as it covers */
function laid(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m;
}
const quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
/** the same card in many pieces along its length: how wide it has to be goes by how far each of them is from the lens, and one that passes him has its end behind it */
const ribbon = (n = 40): THREE.InstancedBufferGeometry => { const g = quad(), at: number[] = [], to: number[] = [], i: number[] = []; for (let k = 0; k <= n; k++) { at.push(-0.5, k / n - 0.5, 0, 0.5, k / n - 0.5, 0); to.push(0, k / n, 1, k / n); if (k < n) i.push(k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(to, 2)); g.setIndex(i); return g; };
const row = (g: THREE.InstancedBufferGeometry, name: string, many: number, size: number): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(many * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
const put = (g: THREE.InstancedBufferGeometry, m: THREE.Material, order: number): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; return mesh; };

/** red at its edge and dying, white where it is hottest */
const HEAT: readonly (readonly [number, number, number, number])[] = [[0, 1.4, 2, 3.4], [0.1, 2.6, 2.2, 1.6], [0.3, 2.5, 1.15, 0.26], [0.62, 1.7, 0.45, 0.06], [1, 0.5, 0.07, 0.015]];
function heat(u: number, out: { r: number; g: number; b: number }): void {
  let i = 1; while (i < HEAT.length - 1 && HEAT[i][0] < u) i++; const a = HEAT[i - 1], b = HEAT[i], k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])));
  out.r = a[1] + (b[1] - a[1]) * k; out.g = a[2] + (b[2] - a[2]) * k; out.b = a[3] + (b[3] - a[3]) * k;
}

export class Fire {
  readonly group = new THREE.Group();
  private readonly bits: Bit[] = []; private seed = 7;
  private readonly puffs = quad(); private readonly at = row(this.puffs, 'aAt', MOST, 4); private readonly way = row(this.puffs, 'aWay', MOST, 4); private readonly hue = row(this.puffs, 'aHue', MOST, 4);
  private readonly ribbons = ribbon(); private readonly from = row(this.ribbons, 'aFrom', LINES, 4); private readonly to = row(this.ribbons, 'aTo', LINES, 4);
  private readonly rounds = quad(); private readonly spot = row(this.rounds, 'aSpot', TINS, 4); private readonly glow = row(this.rounds, 'aGlow', TINS, 2);
  private readonly tins: THREE.InstancedMesh; private readonly owed = new WeakMap<Foe, number>(); private readonly bursts: { at: Vec; t: number; k: number }[] = []; private readonly rolls = new WeakMap<object, number>();
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly one = new THREE.Vector3(1, 1, 1); private readonly c = { r: 0, g: 0, b: 0 };
  /** `lit`: the one light there is for what flashes in a fight, for an instant */
  constructor(private readonly fight: Fight, private readonly lit: (at: Vec, k: number) => void = () => {}) {
    this.group.name = 'fire';
    // ---- fire and smoke: cards that look at the lens, drawn out along the way they fly
    const A: N = attribute('aAt', 'vec4'), W: N = attribute('aWay', 'vec4'), H: N = varying(attribute('aHue', 'vec4')), seed: N = varying(W.w), m = laid();
    const eye: N = normalize(cameraPosition.sub(A.xyz)), side: N = normalize(cross(W.xyz.add(vec3(0.0013, 0.0021, 0.0017)), eye)), up: N = cross(eye, side), long: N = length(W.xyz.sub(eye.mul(W.xyz.dot(eye))));
    m.positionNode = A.xyz.add(side.mul(positionGeometry.x).mul(A.w)).add(up.mul(positionGeometry.y).mul(A.w.add(long)));
    const c: N = uv().sub(0.5).mul(2), off: N = length(c), n: N = texture(tearing(), uv().mul(vec2(0.5, 0.34)).add(vec2(seed.mul(7.31), seed.mul(3.17)))), rough: N = n.r.mul(0.65).add(n.g.mul(0.35));
    // (`H.w` over 1 says it is light, and by how much it has burnt away: torn into threads along its way. Under 1 it is smoke, and how thick)
    const light: N = smoothstep(0.999, 1.001, H.w), gone: N = clamp(H.w.sub(1), 0, 1), across: N = smoothstep(1, 0, c.x.abs()), along: N = smoothstep(1, 0.25, c.y.abs()), threads: N = texture(tearing(), vec2(uv().x.mul(0.42).add(seed.mul(7.31)), uv().y.mul(0.2).add(seed.mul(3.17)).sub(gone.mul(0.25)))).g;
    // (a flash is a round light: its seed is below 0)
    const lamp: N = smoothstep(1, 0, off), tongue: N = mix(across.mul(across).mul(along).mul(smoothstep(gone.mul(0.55).add(0.08), gone.mul(0.55).add(0.5), threads.mul(0.75).add(across.mul(0.4)))), lamp.mul(lamp), smoothstep(0, -0.01, seed));
    const puff: N = smoothstep(1, 0.05, off).mul(smoothstep(0.25, 0.75, rough.add(smoothstep(1, 0, off).mul(0.3)))), near: N = smoothstep(0.25, 1.1, varying(A.xyz.distance(cameraPosition)));
    // (a flame is red where it is thin)
    const burning: N = H.xyz.mul(mix(vec3(0.6, 0.2, 0.12), vec3(1, 1, 1), smoothstep(0.05, 0.6, tongue))).mul(tongue);
    m.colorNode = mix(H.xyz.mul(H.w).mul(puff), burning, light).mul(near); m.opacityNode = mix(puff.mul(H.w), tongue.mul(0.1), light).mul(near);
    m.name = 'Fire'; this.group.add(put(this.puffs, m, 5));
    // ---- the red line: a thread of light from end to end, never thinner than one sees from where the lens is
    const a: N = attribute('aFrom', 'vec4'), b: N = attribute('aTo', 'vec4'), P: N = mix(a.xyz, b.xyz, positionGeometry.y.add(0.5)), lens: N = cameraPosition.sub(P), hot: N = varying(a.w), over: N = normalize(cross(b.xyz.sub(a.xyz), lens)), l = laid();
    l.positionNode = P.add(over.mul(positionGeometry.x).mul(length(lens).mul(mix(float(0.0048), float(0.0088), a.w)).max(0.006)));
    const x: N = uv().x.sub(0.5).abs().mul(2), core: N = smoothstep(0.34, 0.16, x), halo: N = smoothstep(1, 0.1, x);
    l.colorNode = mix(vec3(2.6, 0.07, 0.04), vec3(6, 1.7, 1.1), hot).mul(core).add(vec3(1.5, 0.05, 0.03).mul(halo.mul(halo)).mul(mix(float(0.35), float(0.8), hot))); l.opacityNode = core.mul(0.8).add(halo.mul(halo).mul(0.12));
    l.name = 'Aim'; this.group.add(put(this.ribbons, l, 5));
    // ---- a tin's light on the ground, as far as it will reach when it goes off
    const S: N = attribute('aSpot', 'vec4'), G: N = varying(attribute('aGlow', 'vec2')), r = laid(); r.polygonOffset = true; r.polygonOffsetFactor = -2; r.polygonOffsetUnits = -2;
    r.positionNode = S.xyz.add(vec3(positionGeometry.x, 0, positionGeometry.y).mul(S.w.mul(2.08)));
    const d: N = length(uv().sub(0.5)).mul(2.08), rim: N = smoothstep(0.955, 0.99, d).mul(smoothstep(1.015, 0.995, d)), fill: N = smoothstep(1, 0, d);
    r.colorNode = vec3(1.5, 0.1, 0.035).mul(rim.mul(G.y).add(fill.mul(G.x).mul(0.5)).add(smoothstep(1, 0.985, d).mul(G.x).mul(0.05))); r.opacityNode = rim.mul(G.y).mul(0.3); r.name = 'Tin light';
    this.group.add(put(this.rounds, r, 3));
    // ---- the tin itself, red, with a band round it
    const tin = new THREE.CylinderGeometry(0.062, 0.062, 0.17, 14), t = new THREE.MeshStandardNodeMaterial({ roughness: 0.42, metalness: 0.45 }); t.colorNode = mix(vec3(0.5, 0.035, 0.02), vec3(0.62, 0.6, 0.55), smoothstep(0.012, 0.01, positionGeometry.y.abs().sub(0.03).abs()));
    this.tins = new THREE.InstancedMesh(tin, t, TINS); this.tins.count = 0; this.tins.frustumCulled = false; this.tins.castShadow = true; this.group.add(this.tins);
    fight.on((e) => { if (e.type === 'blast') this.burst(e.at, e.radius); });
  }
  private dice(a: number, b: number): number { this.seed = (this.seed * 16807) % 2147483647; return a + (b - a) * (this.seed / 2147483647); }
  private add(kind: Kind, at: Vec, vx: number, vy: number, vz: number, span: number, from: number, to: number, floor = -Infinity): void {
    if (this.bits.length >= MOST) this.bits.shift(); this.bits.push({ kind, x: at.x, y: at.y, z: at.z, vx, vy, vz, t: 0, span, from, to, seed: this.dice(0, 1), floor });
  }
  /** a tin, or his own firework: the flash, the ball of fire that tears, sparks over the ground, and the smoke that stays a moment longer */
  private burst(at: Vec, r: number): void {
    const floor = at.y - 0.18, k = r / 3; this.bursts.push({ at: { ...at, y: at.y + 0.5 }, t: 0, k: Math.min(1.6, k) }); this.lit({ ...at, y: at.y + 0.5 }, 7 * k);
    this.add('flash', { ...at, y: at.y + r * 0.2 }, 0, 0, 0, 0.1, r * 1.1, r * 0.7);
    const ball = (kind: Kind, n: number, out: number, up: number, span: number, from: number, to: number): void => { for (let i = 0; i < n; i++) { const a = this.dice(0, 6.283), e = this.dice(0, 1), s = out * Math.sqrt(this.dice(0.08, 1)); this.add(kind, { x: at.x + Math.cos(a) * 0.15, y: at.y + 0.15, z: at.z + Math.sin(a) * 0.15 }, Math.cos(a) * s, up * (0.15 + e), Math.sin(a) * s, span * this.dice(0.7, 1.25), from * this.dice(0.8, 1.2), to * this.dice(0.75, 1.25), floor); } };
    ball('smoke', 22, r * 1.5, 1.9, 1.5, 0.4 * k, 1.7 * k); ball('dust', 20, r * 2.4, 0.25, 0.95, 0.25, 1.0 * k); ball('ball', 44, r * 2.3, 6.5, 0.48, 0.45 * k, 1.05 * k);
    for (let i = 0; i < 46; i++) { const a = this.dice(0, 6.283), s = this.dice(3, 12); this.add('spark', at, Math.cos(a) * s, this.dice(1, 8), Math.sin(a) * s, this.dice(0.25, 0.75), 0.022, 0.012, floor); }
  }
  /** where the end of his lance or his barrel is; without a body drawn, where it would be */
  private tip(f: Foe, out: number, high: number): Vec { return TIPS.get(f) ?? { x: f.pos.x + Math.sin(f.facing) * out, y: f.pos.y + high, z: f.pos.z + Math.cos(f.facing) * out }; }
  private torch(f: Foe, look: Shown, dt: number): void {
    if (look.spent || f.yielded || !f.alive || !f.awake) return;
    const at = this.tip(f, FLAME.out, FLAME.high), burns = !!look.k && f.st === 'attack', act = f.act, told = f.st === 'attack' && !!act && act.a.id === 'flame' && !act.tell.struck, near = told ? 1 - Math.min(1, Math.max(0, act.tell.strikeAt - this.fight.time) / 0.95) : 0;
    let owes = (this.owed.get(f) ?? 0) + dt * (burns ? FLAME.rate : told ? 30 + 70 * near : 22);
    const s = Math.sin(f.facing), c = Math.cos(f.facing);
    for (; owes >= 1; owes--) {
      const u = this.dice(0, 1) + this.dice(0, 1) - 1, a = f.facing + u * FLAME.wide, y = this.dice(-0.09, 0.05);
      if (burns) {
        // (it goes no further than there is room for)
        const k = 1 - 0.12 * Math.abs(u), v = FLAME.speed * k * this.dice(0.82, 1.06), x = Math.sin(a), z = Math.cos(a), back = this.dice(0, dt) * v; this.add('flame', { x: at.x + x * back, y: at.y, z: at.z + z * back }, x * v, y * v, z * v, FLAME.lives * this.dice(0.7, 1.15), 0.07, 0.42, f.pos.y);
        if (this.dice(0, 1) < 0.1) this.add('spark', at, x * v * 0.7, this.dice(0, 2.4), z * v * 0.7, this.dice(0.3, 0.7), 0.016, 0.008, f.pos.y);
        if (this.dice(0, 1) < 0.045) this.add('smoke', { x: at.x + x * 2.4, y: at.y + 0.25, z: at.z + z * 2.4 }, x * 1.2, 1.1, z * 1.2, 0.9, 0.35, 0.95);
      } else if (told) {
        // it hisses, blue, and gets longer: so much of a warning
        const v = 1.6 + 5 * near; this.add('pilot', at, s * v + this.dice(-0.2, 0.2), this.dice(-0.12, 0.2), c * v + this.dice(-0.2, 0.2), 0.1 + 0.05 * near, 0.07 + 0.05 * near, 0.05);
        if (this.dice(0, 1) < 0.35) this.add('spark', at, s * 2 + this.dice(-1.6, 1.6), this.dice(-0.5, 1.8), c * 2 + this.dice(-1.6, 1.6), this.dice(0.2, 0.5), 0.013, 0.007, f.pos.y);
      } else this.add('pilot', at, s * 0.7 + this.dice(-0.1, 0.1), this.dice(0.1, 0.5), c * 0.7 + this.dice(-0.1, 0.1), 0.1, 0.055, 0.03);
    }
    this.owed.set(f, owes);
    if (burns) this.lit({ x: at.x + s * 1.3, y: at.y + 0.25, z: at.z + c * 1.3 }, 2.6 + this.dice(-0.7, 0.7)); else if (told) this.lit(at, 0.35 + 0.8 * near * this.dice(0.6, 1));
  }
  /** a tin in the air turns over and leaves a thin trail; on the ground it blinks, faster and faster, and shows how far it reaches */
  private tin(f: Foe, g: Ball, n: number, dt: number): boolean {
    const k = Math.min(1, g.t / g.air), act = f.act, left = act ? act.tell.strikeAt - this.fight.time : 0, lies = k >= 1, on = !lies || Math.sin(18 / Math.max(0.12, left)) > 0, high = ARC * Math.min(1, g.air / 0.7), roll = (this.rolls.get(g) ?? 0) + (lies ? 0 : dt * 13); this.rolls.set(g, roll);
    const x = g.from.x + (g.to.x - g.from.x) * k, y = g.from.y + (g.to.y + 0.07 - g.from.y) * k + Math.sin(k * Math.PI) * high, z = g.from.z + (g.to.z - g.from.z) * k, yaw = Math.atan2(g.to.x - g.from.x, g.to.z - g.from.z);
    this.tins.setMatrixAt(n, this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(lies ? Math.PI / 2 : roll, yaw, lies ? 0.6 : 0, 'YXZ')), this.one));
    if (!lies && this.dice(0, 1) < dt * 45) this.add('spark', { x, y, z }, this.dice(-0.4, 0.4), this.dice(-0.6, 0.3), this.dice(-0.4, 0.4), 0.3, 0.014, 0.006);
    // (the blink: a small red light over it, and the ground round it)
    if (on) this.add('flash', { x, y: y + 0.12, z }, 0, 0, 0, dt * 0.9, -0.4, -0.4);
    const spot = act?.tell.spot ?? g.to, hurry = lies ? 1 - Math.min(1, left / 1.2) : 0, reach = act?.a.reach ?? 3; this.spot.setXYZW(n, spot.x, spot.y + 0.06, spot.z, reach); this.glow.setXY(n, on && lies ? 0.55 + 0.45 * hurry : 0.1, lies ? 0.45 + 0.55 * hurry : 0.25 * k);
    if (on && lies) this.lit({ x, y: y + 0.4, z }, 0.7 + 0.6 * hurry); return true;
  }
  update(dt: number): void {
    const { fight, bits, c } = this; let lines = 0, tins = 0;
    for (const f of fight.foes) {
      const look = f.mind?.look; if (!look || f.gone) continue; const kind = f.kind.id as string;
      if (kind === 'torch') this.torch(f, look, dt);
      if (look.line && f.alive && !f.yielded && lines < LINES) { const a = this.tip(f, 0.9, 0.55), hot = look.hot ? 1 : 0; this.from.setXYZW(lines, a.x, a.y, a.z, hot); this.to.setXYZW(lines++, look.line.x, look.line.y, look.line.z, 0); this.add('flash', look.line, 0, 0, 0, dt * 0.9, hot ? -0.5 : -0.3, hot ? -0.5 : -0.3); }
      const g = (f.mind as unknown as { ball?: Ball | null }).ball; if (g && f.act && f.alive && tins < TINS && this.tin(f, g, tins, dt)) tins++;
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) { const b = this.bursts[i]; if ((b.t += dt) > GLOWS) this.bursts.splice(i, 1); else this.lit(b.at, 7 * b.k * (1 - b.t / GLOWS) ** 1.5); }
    this.ribbons.instanceCount = lines; this.from.needsUpdate = this.to.needsUpdate = true; this.tins.count = this.rounds.instanceCount = tins; this.tins.instanceMatrix.needsUpdate = this.spot.needsUpdate = this.glow.needsUpdate = true;
    let n = 0;
    // (what covers first, then what shines)
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.span) { bits.splice(i, 1); continue; } this.goes(b, dt); }
    for (const pass of [false, true]) for (const b of bits) {
      const covers = b.kind === 'smoke' || b.kind === 'dust'; if (covers === pass) continue; const u = b.t / b.span;
      if (b.kind === 'spark') { const w = b.from + (b.to - b.from) * u, k = 1 - u * u; this.at.setXYZW(n, b.x, b.y, b.z, w * 2.4); this.way.setXYZW(n, b.vx * 0.022, b.vy * 0.022, b.vz * 0.022, 0.5); this.hue.setXYZW(n++, 6 * k, 3 * k, 0.9 * k, 1.0011); continue; }
      const a = b.seed * 6.283;
      if (b.kind === 'flash') { const red = b.from < 0, size = Math.abs(b.from + (b.to - b.from) * u), k = red ? 1 : 1 - u; this.at.setXYZW(n, b.x, b.y, b.z, size); this.way.setXYZW(n, Math.cos(a) * 0.001, Math.sin(a) * 0.001, 0, -1); if (red) this.hue.setXYZW(n++, 5, 0.35, 0.15, 1.0011); else this.hue.setXYZW(n++, 5.5 * k, 4 * k, 2.4 * k, 1.0011); continue; }
      const size = b.from + (b.to - b.from) * Math.sqrt(u); this.at.setXYZW(n, b.x, b.y, b.z, size);
      if (covers) { const s = b.kind === 'dust' ? 0.13 : 0.05, k = (1 - u) ** 1.4 * Math.min(1, u * 9) * (b.kind === 'dust' ? 0.5 : 0.85); this.way.setXYZW(n, Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0, b.seed); this.hue.setXYZW(n++, s * 1.05, s * 0.98, s * 0.9, k); continue; }
      const pull = b.kind === 'ball' ? 0.03 : b.kind === 'flame' ? 0.085 : 0.03; this.way.setXYZW(n, b.vx * pull, b.vy * pull, b.vz * pull, b.seed);
      if (b.kind === 'pilot') { const k = 1 - u; this.hue.setXYZW(n++, 0.9 * k, 1.9 * k, 4.2 * k, 1.0011 + 0.5 * u); continue; }
      heat(b.kind === 'ball' ? 0.14 + 0.86 * u : u, c); const bright = b.kind === 'flame' ? 0.42 : 1; this.hue.setXYZW(n++, c.r * bright, c.g * bright, c.b * bright, 1.0011 + (b.kind === 'ball' ? u : u * u) * 0.95);
    }
    this.puffs.instanceCount = n; this.at.needsUpdate = this.way.needsUpdate = this.hue.needsUpdate = true;
  }
  private goes(b: Bit, dt: number): void {
    const slow = b.kind === 'flame' ? FLAME.slows : b.kind === 'ball' ? 6 : b.kind === 'smoke' ? 2.6 : b.kind === 'dust' ? 3.8 : b.kind === 'spark' ? 0.8 : 0, k = Math.exp(-slow * dt); b.vx *= k; b.vz *= k; b.vy *= k;
    if (b.kind === 'spark') b.vy -= 11 * dt; else if (b.kind === 'flame') b.vy += 2.4 * dt; else if (b.kind === 'ball') b.vy += 5 * dt; else if (b.kind === 'smoke') b.vy += 1.5 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.floor + 0.02) { b.y = b.floor + 0.02; b.vy = b.kind === 'spark' ? -b.vy * 0.35 : 0; }
  }
}
