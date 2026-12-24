// The light of the black streets. None of it hangs anywhere: a lamp is in somebody's hand (`Lantern.hold`) or was put down by somebody, and
// forty pairs of windows are dark until somebody lights them. What glows is drawn here; what it throws on the street goes by the district's lamps.
import * as THREE from 'three/webgpu';
import { attribute, float, mix, smoothstep, uv, vec2, vec3 } from 'three/tsl';
import { Shape, type Lamp } from '../../look/parts/shape';
import { can, turned } from '../../look/things/make';
import type { Hands } from '../../zone/city/district';
import { CLIMB } from './climb';
import { ACROSS, HOME_LIGHTS } from './gorge';
import { FRONTS, before, windows, type V3 } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const WARM: V3 = [1, 0.6, 0.31];
/** how many lamps there can be in hands or on the ground at once, and how many doors */
export const MOST = CLIMB ? 37 : 32, DOORS = 40;
/** what one throws: enough to read a face at 3 m and the edge of the way at 6. And a window, on the street before it */
export const POWER = 15, REACH = 11; const ROOM = 7, ROOM_REACH = 7.5;
/** m from the handle down to the middle of the flame, and to its foot */
const FLAME = 0.2, FOOT = 0.33;
/** it trembles a little, each in its own time */
export const flame = (t: number, i: number): number => 0.93 + 0.045 * Math.sin(t * 7.3 + i * 2.1) + 0.025 * Math.sin(t * 17.1 + i * 3.7);

/** a storm lantern, 0.33 m high; the origin is where the hand holds it. A tin foot, a cage of wire, a cap. Its glass is drawn apart because it glows */
function tin(): Shape {
  const s = new Shape(), dark = { scan: 'plain', tint: [0.16, 0.13, 0.09] as const, metal: 0.6, wet: 0.5 }, rim = { ...dark, tint: [0.3, 0.2, 0.08] as const };
  turned(s, [0, -FOOT, 0], [[0.075, 0], [0.078, 0.02], [0.062, 0.055], [0.04, 0.065], [0, 0.065]], dark, 12); turned(s, [0, -0.15, 0], [[0.05, 0], [0.058, 0.012], [0.03, 0.05], [0.026, 0.075], [0, 0.08]], rim, 12); can(s, [0, -0.268, 0], 0.045, 0.012, rim, 10);
  for (const q of [-1, 1]) s.tube([[q * 0.066, -0.29, 0], [q * 0.078, -0.21, 0], [q * 0.064, -0.13, 0]], 0.007, dark, 5);
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.07, -0.12 + Math.sin(a) * 0.12, 0]; }), 0.004, dark, 4); return s;
}

/** the glass on the other bank: seven that answer him, and four homes where a lamp burns anyway */
const OVER = [...ACROSS, ...HOME_LIGHTS];

export class Lantern {
  readonly at = new THREE.Vector3(0, -50, 0); much = 0; way: 'hand' | 'ground' | 'out' = 'out'; /** only its light is ours: who holds it brings his own lantern */ bare = false; /** burns gas of its own, cold and blue */ cold = false; /** what the light has been told of it */ told: 'hand' | 'ground' | 'out' = 'out'; /** and how bright, for the wide light */ wide = 1;
  /** it is in somebody's hand, which is here (the city's metres) */
  hold(x: number, y: number, z: number, much = 1): void { this.at.set(x, y, z); this.much = much; this.way = 'hand'; }
  /** somebody put it down: its foot is here */
  stands(x: number, y: number, z: number, much = 1): void { if (this.way === 'ground') return; this.at.set(x, y + FOOT, z); this.much = much; this.way = 'ground'; }
  out(): void { this.way = 'out'; this.much = 0; }
}

export class Lights {
  readonly group = new THREE.Group(); readonly lamps: Lamp[] = []; readonly lanterns: readonly Lantern[] = Array.from({ length: MOST }, () => new Lantern());
  private readonly glass: THREE.InstancedMesh; private readonly body: THREE.InstancedMesh; private readonly panes: THREE.InstancedMesh; private readonly level: THREE.InstancedBufferAttribute; private readonly cold: THREE.InstancedBufferAttribute; private readonly lit: THREE.InstancedBufferAttribute;
  /** by door, 0 to 1: how it burns, and what it is on the way to; and those on the way */
  private readonly now = new Float32Array(DOORS); private readonly to = new Float32Array(DOORS); private readonly fresh = new Set<number>(); private t = 0; private readonly m = new THREE.Matrix4();
  constructor() {
    const { group } = this, many = (n: number): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); return a; }, on: N = attribute('level', 'float');
    const look = new THREE.CylinderGeometry(0.036, 0.04, 0.115, 10, 1, true); look.translate(0, -FLAME, 0); look.setAttribute('level', (this.level = many(MOST))); look.setAttribute('cold', (this.cold = many(MOST)));
    const glow = new THREE.MeshBasicNodeMaterial(); glow.colorNode = mix(vec3(1, 0.56, 0.2), vec3(0.2, 0.78, 1), attribute('cold', 'float') as N).mul(on.mul(mix(float(8), float(5.5), attribute('cold', 'float') as N))); glow.name = 'Lantern glass'; this.glass = new THREE.InstancedMesh(look, glow, MOST);
    // (it is lit from within itself, which no lamp in it can do: a little glow of its own)
    const metal = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0.4 }); /* (the cold one is of dark iron, and stands in its own blue: beside the trader's flame its tin looked like one more warm lamp) */ metal.colorNode = mix(vec3(0.2, 0.15, 0.09), vec3(0.02, 0.035, 0.042), attribute('cold', 'float') as N); metal.emissiveNode = mix(vec3(0.02, 0.01, 0.004), vec3(0.003, 0.02, 0.026), attribute('cold', 'float') as N); metal.name = 'Lantern tin'; const made = tin().build(); made.setAttribute('cold', this.cold); this.body = new THREE.InstancedMesh(made, metal, MOST);
    for (const m of [this.glass, this.body]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); }
    for (let i = 0; i < MOST; i++) this.lamps.push({ at: [-54, 19.5, 118], colour: WARM, power: POWER, reach: REACH, kind: 'lamp' });
    // the windows: behind the glass a room lit by one flame, brightest low down where it stands
    const doors = FRONTS.flatMap((f) => f.doors.map((d) => ({ f, d }))), pane = new THREE.PlaneGeometry(1, 1); pane.setAttribute('level', (this.lit = many(DOORS * 2)));
    const room = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), far: N = (uv() as N).sub(vec2(0.42, 0.3)).length(), hot: N = smoothstep(0.75, 0.05, far); room.colorNode = mix(vec3(0.5, 0.17, 0.045), vec3(2.6, 1.35, 0.5), hot.mul(hot)); room.opacityNode = on.mul(float(0.94)); room.name = 'Window lit by hand';
    this.panes = new THREE.InstancedMesh(pane, room, DOORS * 2); const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    doors.forEach(({ f, d }, i) => windows(d).forEach((w, k) => {
      this.m.compose(new THREE.Vector3(...before(f, w.x, -0.125, w.y + w.tall / 2)), q.setFromAxisAngle(up, (f.turn * Math.PI) / 180), new THREE.Vector3(w.wide - 0.05, w.tall - 0.05, 1)); this.panes.setMatrixAt(i * 2 + k, this.m);
      if (!k) this.lamps.push({ at: before(f, w.x, 0.55, 1.75), colour: WARM, power: ROOM, reach: ROOM_REACH, kind: 'room' });
    }));
    const other = pane.clone(); other.setAttribute('level', (this.far = many(OVER.length))); this.over = new THREE.InstancedMesh(other, room, OVER.length); OVER.forEach(({ at, turn }, i) => { if (i >= ACROSS.length) this.far.array[i] = 0.6 + 0.12 * (i % 3); this.over.setMatrixAt(i, this.m.compose(new THREE.Vector3(...at), q.setFromAxisAngle(up, turn), new THREE.Vector3(0.78, 0.98, 1))); });
    group.add(this.panes, this.over); for (const m of [this.glass, this.body, this.panes, this.over]) m.frustumCulled = false; group.name = 'lights of the black streets';
  }
  /** the door with that number, 1 to 40; `atOnce` without the flame catching, as when he comes back */
  light(n: number, on = true, atOnce = false, /** less: only a glimmer, that shows where */ much = 1): void { const i = n - 1; if (!(i >= 0 && i < DOORS)) return; this.to[i] = on ? much : 0; if (atOnce) this.now[i] = this.to[i]!; this.fresh.add(i); }
  /** the other bank answers: seven windows over there, one after the other */
  answers(): void { if (this.reply < 0) this.reply = 0; }
  private reply = -1; private readonly over: THREE.InstancedMesh; private readonly far: THREE.InstancedBufferAttribute;
  burning(n: number): boolean { return this.to[n - 1] === 1; }
  get many(): number { return this.to.reduce((a, b) => a + b, 0); }
  private window(i: number): number { return this.now[i]! * (0.96 + 0.04 * Math.sin(this.t * 5.1 + i * 1.7)); }
  draw(dt: number): void {
    this.t += dt; const { m, lanterns, level, lit } = this;
    lanterns.forEach((l, i) => { const k = l.way === 'out' || l.bare ? 0 : 1; level.array[i] = k * l.much * flame(this.t, i); this.cold.array[i] = l.cold ? 1 : 0; /* (a miner's lamp is the larger one; its foot stays where it stands) */ if (l.cold) m.makeScale(k * 1.3, k * 1.3, k * 1.3).setPosition(l.at.x, l.at.y + FOOT * 0.3, l.at.z); else m.makeScale(k, k, k).setPosition(l.at); this.glass.setMatrixAt(i, m); this.body.setMatrixAt(i, m); }); level.needsUpdate = this.cold.needsUpdate = this.glass.instanceMatrix.needsUpdate = this.body.instanceMatrix.needsUpdate = true;
    for (const i of this.fresh) { const a = this.now[i]!, b = this.to[i]!; this.now[i] = b > a ? Math.min(b, a + dt / 0.9) : Math.max(b, a - dt / 0.3); }
    for (let i = 0; i < DOORS; i++) { const v = this.window(i); lit.array[i * 2] = v; lit.array[i * 2 + 1] = v * 0.62; } lit.needsUpdate = true;
    if (this.reply >= 0) { this.reply += dt; for (let i = 0; i < ACROSS.length; i++) this.far.array[i] = Math.min(1, Math.max(0, this.reply - 2.5 - i * 1.4)) * (0.95 + 0.05 * Math.sin(this.t * 4.7 + i * 2.3)); this.far.needsUpdate = true; }
  }
  /** what they throw (Looks.carries). Everything is said in every picture, since the city's list of lamps may have been made anew; only what lights from afar is said once */
  carries(h: Hands): void {
    this.lanterns.forEach((l, i) => {
      const { x, y, z } = l.at; if (l.way === 'hand' || (l.way === 'ground' && l.told !== 'ground')) h.carry(i, x, y - FOOT + FLAME * 0.6, z);
      h.level(i, l.way === 'out' ? 0 : l.much * flame(this.t, i), (l.way === 'out' && l.told === 'ground') || (l.way === 'ground' && Math.abs(l.much - l.wide) > 0.5)); if (l.way === 'ground' && Math.abs(l.much - l.wide) > 0.5) l.wide = l.much;
      // (and its place in the list is that where it stands, for when the list is made anew)
      if (l.way === 'ground' && l.told !== 'ground') { h.putDown(i); this.lamps[i] = { ...this.lamps[i]!, at: [x, y - FOOT + FLAME * 0.6, z] }; } l.told = l.way;
    });
    for (let i = 0; i < DOORS; i++) h.level(MOST + i, this.window(i)); for (const i of [...this.fresh]) if (this.now[i] === this.to[i]) { this.fresh.delete(i); h.level(MOST + i, this.window(i), true); }
  }
  dispose(): void { for (const o of [this.glass, this.body, this.panes, this.over]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); o.dispose(); } }
}
