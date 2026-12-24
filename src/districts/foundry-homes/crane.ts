// The ladle over the yard: filled at the furnace's spout, it goes to the casting pit and pours, and then rides once over the whole yard and back. Its light goes with it, and sparks fly wherever iron
// falls. One clock for all of it, so that light, stream and sound agree.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { Shape } from '../../look/parts/shape';
import { GLOW, HOT, IRON } from './works';
import { CRANE, FURNACE, PIT, Y } from './where';

/** s: it fills, goes to the pit, pours, goes over the yard, and comes back */ export const TIMES = { fills: 7, there: 7, pours: 10, over: 17, back: 14 } as const;
export const ROUND = Object.values(TIMES).reduce((a, b) => a + b, 0);
const ease = (k: number): number => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, k: number): number => a + (b - a) * ease(k);
export interface Now { /** where it hangs */ z: number; /** rad, how far it is tipped */ tilt: number; /** 0 to 1 */ full: number; fills: boolean; pours: boolean }
export function crane(t: number): Now {
  let u = ((t % ROUND) + ROUND) % ROUND; const { spout, pit, far } = CRANE, { fills, there, pours, over, back } = TIMES;
  if (u < fills) return { z: spout, tilt: 0, full: .25 + .75 * u / fills, fills: u > .4 && u < fills - .6, pours: false }; u -= fills;
  if (u < there) return { z: mix(spout, pit, u / there), tilt: 0, full: 1, fills: false, pours: false }; u -= there;
  if (u < pours) return { z: pit, tilt: 1.12 * Math.min(ease(u / 2), ease((pours - u) / 1.6)), full: 1 - .75 * ease(u / (pours - 1)), fills: false, pours: u > 1.5 && u < pours - 1.3 }; u -= pours;
  return u < over ? { z: mix(pit, far, u / over), tilt: 0, full: .25, fills: false, pours: false } : { z: mix(far, spout, (u - over) / back), tilt: 0, full: .25, fills: false, pours: false };
}
/** how strongly the fire in the mouths burns: it breathes, never twice alike */ export const breath = (t: number, i = 0): number => .8 + .16 * Math.sin(t * .9 + i * 2.1) + .09 * Math.sin(t * 2.3 + i * 4.7) + .05 * Math.sin(t * 7.1 + i);

/** the ladle about its pins, .55 under its rim */ const PINS = .55, R = .82, DEEP = 1.5, LIP = R + .16;
function ladle(): Shape { const s = new Shape(), top = PINS, foot = PINS - DEEP; s.tube([[0, foot, 0], [0, top, 0]], R, IRON, 16); s.tube([[0, foot - .06, 0], [0, foot + .1, 0]], R + .04, IRON, 16, true); for (const y of [foot + .4, top - .12]) s.tube([[0, y, 0], [0, y + .12, 0]], R + .06, IRON, 16); s.tube([[0, foot + .1, 0], [0, top - .14, 0]], R - .1, HOT, 16, true); s.tube([[0, foot + .56, 0], [0, foot + .74, 0]], R + .02, GLOW, 16); s.box([-.26, top - .22, R - .1], [.26, top, LIP], IRON, { bevel: .03 }); for (const e of [-1, 1]) s.tube([[e * R, 0, 0], [e * (R + .3), 0, 0]], .09, IRON, 8, true); return s; }
/** what it hangs on: the trolley on the rail, two chains and a yoke */
function trolley(): Shape { const s = new Shape(), up = CRANE.rail - (CRANE.rim - PINS); s.box([-.5, up - .5, -.6], [.5, up - .22, .6], IRON, { bevel: .03 }); for (const e of [-1, 1]) for (const q of [-.4, .4]) s.tube([[e * .3, up - .05, q], [e * .46, up - .05, q]], .16, IRON, 10, true); s.box([-1.2, 1.5, -.09], [1.2, 1.72, .09], IRON, { bevel: .02 }); for (const e of [-1, 1]) { s.box([e * 1.1 - .07, -.12, -.1], [e * 1.1 + .07, 1.6, .1], IRON); s.tube([[e * .35, 1.7, 0], [e * .3, up - .45, 0]], .035, IRON, 5); } return s; }

const BEADS = 110, HOTTER = new THREE.Color(11, 4.2, .8);
export class Crane {
  t = 0; now: Now = crane(0); readonly group = new THREE.Group(); private readonly stream: THREE.Mesh; private readonly fill: THREE.Mesh; private readonly sparks: THREE.InstancedMesh; private readonly m = new THREE.Matrix4(); private readonly p = new THREE.Vector3(); private readonly d = new THREE.Vector3(); private readonly q = new THREE.Quaternion(); private readonly k = new THREE.Vector3();
  readonly movers = [
    { shape: trolley(), at: (_: number, m: THREE.Matrix4): void => { m.makeTranslation(CRANE.x, CRANE.rim - PINS, this.now.z); } },
    { shape: ladle(), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationX(this.now.tilt).setPosition(CRANE.x, CRANE.rim - PINS, this.now.z); } },
  ];
  constructor(private readonly many = BEADS) {
    const by = new THREE.MeshBasicNodeMaterial({ color: HOTTER }); by.name = 'iron that falls'; const pole = new THREE.CylinderGeometry(.075, .13, 1, 8).translate(0, -.5, 0);
    this.stream = new THREE.Mesh(pole, by); this.fill = new THREE.Mesh(pole, by); this.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .022, .11), by, many); this.sparks.frustumCulled = false; for (const x of [this.stream, this.fill, this.sparks]) this.group.add(x); this.group.name = 'the ladle\'s iron'; this.draw(0);
  }
  /** the ladle's lip */ private lip(): readonly [y: number, z: number] { const { tilt, z } = this.now, c = Math.cos(tilt), s = Math.sin(tilt); return [CRANE.rim - PINS + PINS * c - LIP * s, z + PINS * s + LIP * c]; }
  /** where the light rides */ light(): { x: number; y: number; z: number; much: number } { const { z, full, pours } = this.now; return { x: CRANE.x, y: CRANE.rim + .9, z, much: (.35 + .65 * full) * breath(this.t, 5) * (pours ? 1.25 : 1) }; }
  draw(dt: number): void {
    this.t += dt; const now = this.now = crane(this.t), t = this.t, [ly, lz] = this.lip(), pit = Y + PIT.high - .2, spoutX = CRANE.x - .7, spoutY = CRANE.rim + .85, inside = CRANE.rim - 1.2 + now.full * .9;
    this.stream.visible = now.pours; this.stream.position.set(CRANE.x, ly, lz); this.stream.scale.set(1 + .12 * Math.sin(t * 19), ly - pit, 1 + .12 * Math.sin(t * 23)); this.fill.visible = now.fills; this.fill.position.set(spoutX + .25, spoutY, CRANE.spout); this.fill.scale.set(1.2, spoutY - inside, 1.2);
    // sparks: most of them where iron falls, the rest out of the mouths. Each flies a throw of its own, again and again
    for (let i = 0; i < this.many; i++) {
      const mouth = i % 4 === 0, on = mouth || now.pours || now.fills, life = .7 + hash2(i, 1) * .7, age = ((t / life + hash2(i, 2)) % 1) * life, throws = Math.floor(t / life + hash2(i, 2)), a = hash2(i, throws + 3) * 6.283, v = .8 + hash2(i, throws + 9) * 2.6, up = 1.6 + hash2(i, throws + 5) * 3.4;
      const [x, y, z] = mouth ? [FURNACE.x + .3, FURNACE.y0 + 1.4, FURNACE.mouths[(i / 4 | 0) % 3]!] : now.pours ? [CRANE.x, pit + .1, lz] : [spoutX + .25, CRANE.rim, CRANE.spout], vx = mouth ? 1.2 + v : Math.sin(a) * v, vz = Math.cos(a) * v * (mouth ? .5 : 1);
      this.p.set(x + vx * age, y + up * age - 4.9 * age * age, z + vz * age); this.d.set(vx, up - 9.8 * age, vz).normalize(); this.q.setFromUnitVectors(FRONT, this.d); this.k.setScalar(on && this.p.y > Y ? 1 - age / life * .7 : 1e-4); this.sparks.setMatrixAt(i, this.m.compose(this.p, this.q, this.k));
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }
  end(): void { this.stream.geometry.dispose(); this.sparks.geometry.dispose(); (this.stream.material as THREE.Material).dispose(); this.sparks.dispose(); }
}
const FRONT = new THREE.Vector3(0, 0, 1);
