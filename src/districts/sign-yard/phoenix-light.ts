// The light in the phoenix's glass. One feather of it is dark until he has brought the red tube (zone.ts); then the feather burns, the whole bird beats its wings, and the light lifts out of its glass:
// a round over the yard, down the lane, far out over the bay, and home. The glass stays on the scaffold. While he is about, it goes again now and then.
//
// Cost: one draw, a ribbon for each tube, moved by the shader alone; none from further than SEEN. It lights nothing and is in nobody's way.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { attribute, cameraPosition, float, max, mix, normalize, positionGeometry, sin, smoothstep, uniform, vec3 } from '../../look/tsl';
import { phoenix } from './phoenix';
import { PHOENIX, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, cross, varying } = TSL as unknown as Record<string, N>;
/** m over its foot: the middle it turns about */ const MID = 2.6;
/** s after the gift: the feather has filled with light, the wings have begun to beat, it is off */ export const FILLS = 1.8, BEATS = 2.6, OFF = 4.2; /** m/s */ const PACE = 9.5;
/** s from its coming home until it goes again, and how near to it he must be then, m */ export const AGAIN = 100, NEAR = 45; /** m within which it is drawn */ const SEEN = 190;
/** its way, city metres: up, round over the yard, down the lane, a wide turn over the bay, and back up the lane */
export const WAY: readonly (readonly [number, number, number])[] = [
  [PHOENIX.x - .2, Y + MID, PHOENIX.z], [183.4, 71, 203.6], [179, 74, 199.4], [174, 76, 201.6], [173.2, 76.6, 205.4], [176.6, 76.4, 208.8], [181.6, 76, 211.4], [183.2, 75.5, 218], [183.2, 75, 238], [183, 76, 254], [186, 80, 276], [175, 86, 297], [155, 87, 295], [149, 82, 276],
  [162, 77.5, 260], [178, 76, 255], [183.2, 75.5, 240], [183.2, 75, 222], [182.6, 73.6, 211], [182.6, 70.6, 205.4], [PHOENIX.x - .2, Y + MID, PHOENIX.z],
];
const line = new THREE.CatmullRomCurve3(WAY.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'); line.arcLengthDivisions = 400;
/** s in the air, and until it hangs still in its glass again */ export const FLIES = line.getLength() / PACE + 2, HOME = OFF + FLIES + 1.4;
const smooth = (a: number, b: number, x: number): number => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), rest = new THREE.Quaternion().setFromAxisAngle(UP, PHOENIX.turn * Math.PI / 180);
/** which way it goes there, evened out over some metres before and after, for a bird this wide turns slowly */ const heads = (u: number): THREE.Vector3 => { const v = new THREE.Vector3(); for (let k = -4; k <= 4; k++) v.addScaledVector(line.getTangentAt(Math.min(1, Math.max(0, u + k * .006))), 5 - Math.abs(k)); return v.normalize(); };
export interface Pose { at: THREE.Vector3; turn: THREE.Quaternion; /** how far its wings beat, radians */ beat: number; /** 0 upright in its glass, 1 it flies, head first */ flies: number }
/** where it is, so many seconds after the gift */
export function pose(since: number): Pose {
  // (slowly off, and slowly home)
  const t = Math.min(FLIES, Math.max(0, since - OFF)), ease = 2, long = FLIES - ease, went = t < ease ? t * t / (2 * ease) : t > long ? long - (FLIES - t) ** 2 / (2 * ease) : t - ease / 2, u = Math.min(1, went / long);
  const at = line.getPointAt(u), along = heads(u), flies = smooth(.2, 2.4, t) * (1 - smooth(FLIES - 2.4, FLIES - .1, t));
  // head first, its face to the ground; and it leans into its turns
  const next = heads(Math.min(1, u + .02)), lean = Math.max(-.7, Math.min(.7, (along.x * next.z - along.z * next.x) * 1.7)), y = along.clone(), z = DOWN.clone().addScaledVector(y, y.y).normalize(), x = y.clone().cross(z);
  const head = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, lean));
  return { at, turn: rest.clone().slerp(head, flies), flies, beat: Math.max(.5 * flies, .2 * smooth(BEATS - .5, BEATS + .6, since) * (1 - smooth(HOME - 1.4, HOME, since))) };
}

export class PhoenixLight {
  readonly mesh: THREE.Mesh; /** he has brought the tube; s since it went last, null: it hangs in its glass */ fed = false; since: number | null = null; private wait = 0; private him: Vec | null = null; private t = 0; private lit = 0;
  private readonly clock: N = uniform(0); private readonly at: N = uniform(new THREE.Vector3()); private readonly x: N = uniform(new THREE.Vector3()); private readonly y: N = uniform(new THREE.Vector3()); private readonly z: N = uniform(new THREE.Vector3());
  /** how far the wings beat, whether it flies, how far the last feather is filled */ private readonly how: N = uniform(new THREE.Vector3());
  constructor() {
    const p: number[] = [], next: number[] = [], own: number[] = [], tint: number[] = [], index: number[] = [];
    for (const { line: l, colour, r, part, dark } of phoenix()) for (let i = 0; i < l.length; i++) {
      const a = l[Math.max(0, i - 1)]!, b = l[Math.min(l.length - 1, i + 1)]!, d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, k = p.length / 3; if (i + 1 < l.length) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      for (const e of [-1, 1]) { p.push(...l[i]!); next.push((b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d); own.push(e, part, dark ? i / l.length : -1, r); tint.push(...colour); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('goes', new THREE.Float32BufferAttribute(next, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 4)); g.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
    const o: N = attribute('own', 'vec4'), t: N = this.clock, beat: N = this.how.x, flies: N = this.how.y, wing: N = o.y.max(0), tail: N = o.y.negate().max(0);
    /** where a place of it is now: the wings beat about the shoulders, their tips a little later; the tails stream */
    const place = (q: N): N => {
      const out: N = q.x.abs().sub(.42).max(0), turn: N = sin(t.mul(5.2).sub(out.mul(.42))).mul(beat).mul(wing), side: N = q.x.sign(), low: N = float(2).sub(q.y).max(0).mul(tail).mul(flies);
      const x: N = side.mul(q.x.abs().sub(out).add(out.mul(cos(turn)))).mul(float(1).sub(low.mul(.22))), y: N = q.y.sub(MID).sub(low.mul(.5)), z: N = q.z.add(out.mul(sin(turn))).add(sin(t.mul(4.6).add(q.y.mul(1.7)).add(side.mul(.6))).mul(low).mul(.24)); return this.at.add(this.x.mul(x)).add(this.y.mul(y)).add(this.z.mul(z));
    };
    const here: N = place(positionGeometry), then: N = place(positionGeometry.add(attribute('goes', 'vec3').mul(.05))), eye: N = cameraPosition.sub(here), far: N = eye.length(), look: N = eye.div(far), side: N = normalize(cross(normalize(then.sub(here)), look));
    // (three times as wide as the glass, for the glow round it; and never thinner than a point far off)
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); m.name = 'phoenix light'; m.positionNode = here.add(side.mul(o.x).mul(o.w.mul(3)).mul(max(1, far.div(45)))).add(look.mul(.09));
    const e: N = varying(o.x), c: N = varying(attribute('tint', 'vec3')), fill: N = varying(o.z), core: N = float(1).sub(smoothstep(.12, .42, e.abs())), halo: N = float(1).sub(e.abs()).pow(2).mul(.34);
    const full: N = this.how.z, burns: N = mix(float(1), float(1).sub(smoothstep(full.sub(.06), full, fill)).mul(sin(t.mul(47)).mul(.18).mul(float(1).sub(smoothstep(1, 1.3, full))).add(.9)), smoothstep(-.5, -.1, fill));
    m.colorNode = mix(c.mul(2.1), vec3(1, .95, .85).mul(1.6), core.mul(.3)).mul(core.add(halo)).mul(burns).mul(flies.mul(.5).add(1)); m.opacityNode = float(1);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = "the phoenix's light"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  /** how far the contract is: 2 he has given him the tube. `now`: just now */
  tells(have: number, now: boolean): void { this.fed = have === 2; if (now) { this.since = 0; this.wait = 0; } }
  tick(dt: number, him: Vec): void {
    this.t += dt; this.lit = this.fed ? this.since !== null && this.since < FILLS && this.lit < 1.4 ? this.since / FILLS * 1.4 : 1.4 : 0;
    if (this.since !== null) { if ((this.since += dt) > HOME) { this.since = null; this.wait = 0; } return; }
    if (this.fed && (this.wait += dt) > AGAIN && Math.hypot(him.x - PHOENIX.x, him.y - Y, him.z - PHOENIX.z) < NEAR) this.since = FILLS;
  }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt, game.hero.pos); }, stop: () => { this.him = null; } }; }
  draw(): void {
    const h = this.him; this.mesh.visible = !!h && Math.hypot(h.x - PHOENIX.x, h.y - Y, h.z - PHOENIX.z) < SEEN; if (!this.mesh.visible) return;
    const { at, turn, beat, flies } = pose(this.since ?? 0); this.clock.value = this.t; this.at.value.copy(at); if (this.since === null) this.at.value.x = PHOENIX.x; this.x.value.set(1, 0, 0).applyQuaternion(turn); this.y.value.set(0, 1, 0).applyQuaternion(turn); this.z.value.set(0, 0, 1).applyQuaternion(turn); this.how.value.set(beat, flies, this.lit);
  }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (LIGHT.is === this) LIGHT.is = null; }
}
/** the one in this yard, for who brings the tube (zone.ts) */ export const LIGHT: { is: PhoenixLight | null } = { is: null };
