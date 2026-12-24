// The crane in the scrap yard and its press. The claw goes down over the hill, closes, comes up with a bale's worth of scrap, swings over the yard and lets go over the press; the press comes down on it, and the
// fire in the next drum jumps. Plain clockwork, the same for everybody who stands there. It hurts nobody: over the hill the claw stays higher than a man on top of it can reach.
//
// Cost: arm, claw (two halves), rope, load and ram one draw each; sparks one. No light of its own.
import * as THREE from 'three/webgpu';
import { Bits } from '../../yard/bits';
import { CRANE, HILL, PRESS, Y } from './where';

/** s: a whole turn of it. It hangs over the hill, is down, is up again, has swung over, is down over the press, lets go, is up, is back; and the press: begins to come down, is down, is up again */
export const TURN = { all: 30, down: 3, shut: 4.4, up: 7.5, over: 13, low: 15.2, open: 16, high: 18, back: 24, falls: 18.4, hits: 19.3, lifts: 21, rests: 24 } as const;
/** how high the claw's fingers are over the yard: up under the arm, down over the hill (a man on top stands at 10), and down over the press */ export const HEIGHT = { up: 17.6, hill: 13.4, press: 6.6 } as const;
const ease = (a: number, b: number, t: number): number => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); }, mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** so many seconds into its turn: how far the arm is from the hill to the press (0 to 1), how high the claw is, how far it is open, whether it holds something, and how far the ram is down */
export function works(t: number): { swing: number; high: number; open: number; holds: boolean; ram: number } {
  const u = ((t % TURN.all) + TURN.all) % TURN.all, T = TURN, { up, hill, press } = HEIGHT, swing = ease(T.up, T.over, u) * (1 - ease(T.high, T.back, u));
  const high = u < T.up ? mix(mix(up, hill, ease(0, T.down, u)), up, ease(T.shut, T.up, u)) : mix(mix(up, press, ease(T.over, T.low, u)), up, ease(T.open + .3, T.high, u));
  return { swing, high, open: u < T.up ? 1 - ease(T.down, T.shut, u) : ease(T.low, T.open, u), holds: u > T.shut - .2 && u < T.open - .3, ram: ease(T.falls, T.hits, u) * (1 - ease(T.lifts, T.rests, u)) };
}
const to = (x: number, z: number): { turn: number; far: number } => ({ turn: Math.atan2(x - CRANE.x, z - CRANE.z), far: Math.hypot(x - CRANE.x, z - CRANE.z) }), A = to(HILL.x + 1.2, HILL.z - .6), B = to(PRESS.x, PRESS.z);
/** (the short way round, over the yard's eastern half) */ const TURNS = ((B.turn - A.turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
export class Claw {
  readonly group = new THREE.Group(); private readonly arm = new THREE.Group(); private readonly car = new THREE.Group(); private readonly claw = new THREE.Group(); private readonly halves: THREE.Group[] = []; private readonly rope: THREE.Mesh; private readonly load: THREE.Mesh; private readonly ram: THREE.Mesh; private readonly sparks: Bits; private readonly gone: { dispose(): void }[] = [];
  private t = 5; private was = 0;
  constructor(phone: boolean) {
    const { group, arm, car, claw, gone } = this; group.name = 'The claw'; const rust = new THREE.MeshStandardNodeMaterial({ color: 0x8a4a26, roughness: .85, metalness: .3 }), ochre = new THREE.MeshStandardNodeMaterial({ color: 0xa9701f, roughness: .8, metalness: .2 }), dark = new THREE.MeshStandardNodeMaterial({ color: 0x3a2f2a, roughness: .7, metalness: .5 }); gone.push(rust, ochre, dark);
    const add = (parts: THREE.BufferGeometry[], m: THREE.Material, into: THREE.Object3D): THREE.Mesh => { const g = join(parts); gone.push(g); const o = new THREE.Mesh(g, m); o.castShadow = true; into.add(o); return o; }, bar = (w: number, h: number, l: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
    const strut = (a: THREE.Vector3, b: THREE.Vector3, r: number): THREE.BufferGeometry => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = a.clone().add(b).multiplyScalar(.5); return g.translate(m.x, m.y, m.z); };
    arm.position.set(CRANE.x, Y + CRANE.high, CRANE.z); group.add(arm); const L = CRANE.long, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), n = 12, lace: THREE.BufferGeometry[] = [bar(.12, .12, L + 5, -.5, .1, L / 2 - 2.5), bar(.12, .12, L + 5, .5, .1, L / 2 - 2.5), bar(.1, .1, L + 3.4, 0, 1.2, L / 2 - 2.4)];
    for (let i = 0; i < n; i++) { const a = -4.6 + (L + 4) * i / n, b = -4.6 + (L + 4) * (i + 1) / n; for (const e of [-.5, .5]) lace.push(strut(v(e, .15, a), v(0, 1.2, (a + b) / 2), .032), strut(v(0, 1.2, (a + b) / 2), v(e, .15, b), .032)); lace.push(strut(v(-.5, .1, a), v(.5, .1, b), .026)); }
    lace.push(strut(v(-.3, .2, 0), v(0, 4, 0), .06), strut(v(.3, .2, 0), v(0, 4, 0), .06), strut(v(0, 4, 0), v(0, 1.2, L - 2), .03), strut(v(0, 4, 0), v(0, 1.2, -4.2), .03)); add(lace, ochre, arm);
    // its weights at the back, and the cab under it beside the mast with its window
    add([bar(1.5, 1.7, 1.5, 0, -.5, -4.2), bar(1.6, .24, 1.6, 0, 0, 0), bar(1.2, 1.9, 1.5, 1.35, -1, .5)], rust, arm); const glass = new THREE.MeshBasicNodeMaterial({ color: 0xd08a3c }); gone.push(glass); add([bar(1, .8, .03, 1.35, -.7, 1.26), bar(.03, .8, 1.1, 1.96, -.7, .55)], glass, arm);
    arm.add(car); add([bar(1.2, .3, 1, 0, -.12, 0), bar(.5, .3, .5, 0, -.35, 0)], dark, car); this.rope = add([new THREE.CylinderGeometry(.03, .03, 1, 5).translate(-.12, -.5, 0), new THREE.CylinderGeometry(.03, .03, 1, 5).translate(.12, -.5, 0)], dark, car); car.add(claw);
    // the claw: a head with a wheel, and two halves with four teeth each that swing out from it
    add([bar(1, .5, .5, 0, 0, 0), new THREE.CylinderGeometry(.3, .3, .24, 14).rotateX(Math.PI / 2).translate(0, .42, 0)], rust, claw);
    for (const e of [-1, 1]) { const h = new THREE.Group(); h.position.set(e * .36, -.2, 0); claw.add(h); this.halves.push(h); const parts: THREE.BufferGeometry[] = []; for (const z of [-.75, -.25, .25, .75]) { parts.push(strut(v(0, 0, z * .5), v(e * .75, -.7, z), .075), strut(v(e * .75, -.7, z), v(e * .5, -1.45, z), .07), strut(v(e * .5, -1.45, z), v(-e * .28, -1.8, z), .05)); } parts.push(strut(v(e * .75, -.7, -.85), v(e * .75, -.7, .85), .06), strut(v(e * .5, -1.42, -.85), v(e * .5, -1.42, .85), .05)); add(parts, ochre, h); }
    // what it holds: a tangle, the size of a bale
    { const parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .2 + (i % 4) * .13, y = -1.35 + (i % 5) * .13; parts.push(i % 3 ? strut(v(Math.sin(a) * r - .5, y, Math.cos(a) * r - .3), v(Math.cos(a * 1.7) * r + .5, y + .2 - (i % 2) * .4, Math.sin(a * 1.3) * r + .3), .05 + (i % 3) * .015) : new THREE.BoxGeometry(.7, .08, .55).rotateZ(i * .5).rotateY(a).translate(Math.sin(a) * .2, y, Math.cos(a) * .2)); } this.load = add(parts, rust, claw); }
    // the ram in the press
    { const w = PRESS.half - .36; this.ram = add([bar(2 * w, .5, 2 * w, 0, 0, 0), bar(.5, 2.4, .5, 0, 1.4, 0)], dark, group); this.ram.position.set(PRESS.x, 0, PRESS.z); }
    this.sparks = new Bits(phone ? 30 : 70, 'fire'); group.add(this.sparks.mesh); this.draw(0);
  }
  draw(dt: number): void {
    this.t = (this.t + dt) % (TURN.all * 1000); const { swing, high, open, holds, ram } = works(this.t), { arm, car, claw, rope, halves, load, sparks } = this, far = mix(A.far, B.far, swing), hang = CRANE.high - high - 1.8;
    arm.rotation.y = A.turn + TURNS * swing; car.position.z = far; rope.scale.y = Math.max(.1, hang); claw.position.y = -hang; claw.rotation.z = .035 * Math.sin(this.t * 1.7) * (swing > .02 && swing < .98 ? 1 : .3); for (const [i, h] of halves.entries()) h.rotation.z = (i ? 1 : -1) * .62 * open; load.visible = holds;
    this.ram.position.y = Y + mix(PRESS.high - .5, 1.25, ram);
    // it strikes: a handful of sparks out of the gap on both sides
    if (ram > .97 && this.was <= .97) for (let i = 0; i < 26; i++) { const a = sparks.dice(0, 6.283); sparks.add(PRESS.x + Math.sin(a) * PRESS.half * .8, Y + .9, PRESS.z + Math.cos(a) * PRESS.half * .8, Math.sin(a) * sparks.dice(1, 3.4), sparks.dice(.8, 2.8), Math.cos(a) * sparks.dice(1, 3.4), sparks.dice(.3, .8), sparks.dice(.04, .1), .3); } this.was = ram; sparks.draw(dt, Y);
  }
  end(): void { this.group.removeFromParent(); for (const q of this.gone) q.dispose(); this.sparks.end(); }
}
/** several pieces as one, so that each kind of paint is one draw */
function join(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  const at: number[] = [], up: number[] = [], index: number[] = []; for (const g of parts) { const p = g.getAttribute('position'), n = g.getAttribute('normal'), first = at.length / 3, i = g.getIndex(); for (let k = 0; k < p.count; k++) { at.push(p.getX(k), p.getY(k), p.getZ(k)); up.push(n.getX(k), n.getY(k), n.getZ(k)); } if (i) for (let k = 0; k < i.count; k++) index.push(first + i.getX(k)); else for (let k = 0; k < p.count; k++) index.push(first + k); g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); out.setIndex(index); return out;
}
