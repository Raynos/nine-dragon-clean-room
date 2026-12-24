// The ladle on the crane: it hangs over the heap, tips, and what it pours goes into the hollow on top, which is white for a while after. The smoke over it is lit from below: that is what one
// sees over the roofs. Plain clockwork, the same for everybody who stands there; nothing here hurts anybody.
//
// Cost: ladle 2 draws, melt, stream, sparks and smoke one each. No light of its own: the lamp over the hollow is in the street's light, and `light` says how bright it is (look.ts, burns).
import * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import type { Lamp } from '../../look/parts/shape';
import { positionGeometry, sin, uniform, vec3 } from '../../look/tsl';
import { Bits } from '../../yard/bits';
import { CRANE, HEAP, LADLE, Y } from './where';
import { ARM } from './yard';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** s: a whole turn of it; it begins to tip, pours, is empty, hangs straight again */
export const TURN = { all: 24, tips: 4, pours: 6.2, empty: 12.4, back: 15 } as const;
const ease = (k: number): number => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
/** how far the ladle is over (0 to 1), how much runs out of it, and how bright the hollow is, so many seconds into its turn */
export function pours(t: number): { over: number; runs: number; hot: number } {
  const u = ((t % TURN.all) + TURN.all) % TURN.all, over = ease((u - TURN.tips) / (TURN.pours - TURN.tips)) * (1 - ease((u - TURN.empty) / (TURN.back - TURN.empty)));
  const runs = ease((u - TURN.pours + .5) / .8) * (1 - ease((u - TURN.empty + .6) / 1.2)), since = u < TURN.pours + .6 ? u + TURN.all - TURN.empty : Math.max(0, u - TURN.empty); return { over, runs, hot: runs > .3 ? 1 : .34 + .66 * Math.exp(-since / 4.5) };
}
/** where the wind takes the smoke: x, m over the ground, z */ const PLUME = [[-112.8, 11, 165.8], [-117.6, 13, 166.6], [-122, 14, 164.6], [-122.8, 14, 168], [-123.4, 14, 171.4]] as const;
export class Pour {
  readonly group = new THREE.Group(); /** 0.3 to 1.2: how bright the lamp over the hollow is */ light = .4;
  private readonly ladle = new THREE.Group(); private readonly hangs = new THREE.Group(); private readonly stream: THREE.Mesh; private readonly melt: N = uniform(.4); private readonly clock: N = uniform(0); private readonly smokes: ReturnType<typeof steamMesh>; private readonly sparks: Bits; private readonly gone: { dispose(): void }[] = [];
  private t = 9; private owes = 0;
  constructor(phone: boolean) {
    const { group, ladle, hangs, gone } = this, { r, high, up } = LADLE, add = (q: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D): THREE.Mesh => { gone.push(q, m); const o = new THREE.Mesh(q, m); to.add(o); return o; };
    group.name = 'The ladle'; hangs.position.set(HEAP.x, Y + up + high, HEAP.z); hangs.rotation.y = ARM.turn * Math.PI / 180; group.add(hangs); hangs.add(ladle);
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x4a3529, roughness: .8, metalness: .5, side: THREE.DoubleSide }), hot = new THREE.MeshBasicNodeMaterial({ fog: false }); hot.colorNode = vec3(5, 1.7, .4);
    // its pot, on two pins a little over its middle: so it tips by itself when it is let go
    const pot = add(new THREE.LatheGeometry([[.05, -high * .62], [r * .8, -high * .6], [r * .92, -high * .3], [r, high * .36], [r * 1.1, high * .38], [r * 1.1, high * .3], [r * .95, high * .26], [r * .74, -high * .52], [.05, -high * .54]].map(([x, y]) => new THREE.Vector2(x, y)), 22), iron, ladle); pot.castShadow = true; add(new THREE.CircleGeometry(r * .95, 22).rotateX(-Math.PI / 2).translate(0, high * .2, 0), hot, ladle);
    // the yoke that holds it, and the four ropes up to the arm
    const yoke = new THREE.BoxGeometry(2 * r + .7, .16, .2).translate(0, high * .9, 0); add(yoke, iron, hangs); for (const e of [-1, 1]) add(new THREE.BoxGeometry(.12, high * .98, .2).translate(e * (r + .24), high * .44, 0), iron, hangs); const long = CRANE.high - up - high * 1.9; for (const x of [-.5, .5]) for (const z of [-.14, .14]) add(new THREE.CylinderGeometry(.022, .022, long, 5).translate(x, high * .95 + long / 2, z), iron, hangs);
    // what runs out: from the lip down into the hollow, thin and ragged, brighter in its middle
    const w = new THREE.MeshBasicNodeMaterial({ fog: false }), p: N = positionGeometry, runs: N = sin(p.y.mul(2.6).add(this.clock.mul(15))).mul(.5).add(sin(p.y.mul(7.1).add(this.clock.mul(27))).mul(.25)); w.colorNode = vec3(5.4, 1.9, .42).mul(runs.mul(.25).add(.95)); w.positionNode = vec3(p.x.mul(runs.mul(.3).add(1)), p.y, p.z.mul(runs.mul(.3).add(1)));
    this.stream = add(new THREE.CylinderGeometry(.16, .24, 1, 9, 14, true).translate(0, -.5, 0), w, group); this.stream.frustumCulled = false;
    // the hollow: over the glowing plate that lies there anyway
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = vec3(5.2, 1.5, .3).mul(this.melt); add(new THREE.SphereGeometry(HEAP.bowl * 1.12, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .34, 1).translate(HEAP.x, Y + HEAP.high - .2, HEAP.z), m, group);
    this.sparks = new Bits(phone ? 90 : 220, 'fire'); group.add(this.sparks.mesh);
    // smoke, red from below; it stands over the roofs
    const lamp = (up2: number, power: number): Lamp => ({ at: [HEAP.x, Y + HEAP.high + up2, HEAP.z], colour: [1, .36, .1], power, reach: 60, kind: 'lamp' }), glow: N = this.melt;
    this.smokes = steamMesh([{ at: [HEAP.x, Y + HEAP.high + .4, HEAP.z], high: 5.5, wide: 2.2, thick: .55 }, { at: [HEAP.x - .9, Y + HEAP.high + 1.5, HEAP.z + .2], high: 7, wide: 2.6, thick: .5 }, /* (over the yard to the west, high enough to be no fog there: this is what one sees between the houses from the canteen's tables) */ ...PLUME.map(([x, up, z]) => ({ at: [x, Y + up, z] as const, high: 19, wide: 4.6, thick: .85 }))], [lamp(3, 900), lamp(16, 2600), ...PLUME.map(([x, up, z]): Lamp => ({ ...lamp(0, 700), at: [x, Y + up - 1, z], reach: 26 }))], bakeNoise(), undefined, () => glow.mul(1.4).add(.25)); group.add(this.smokes.mesh);
  }
  draw(dt: number): void {
    this.t += dt; const { over, runs, hot } = pours(this.t), { ladle, hangs, stream, sparks } = this, lipY = Y + LADLE.up + LADLE.high + LADLE.high * .3 - over * .9, top = Y + HEAP.high + .1, a = hangs.rotation.y, lip = over * (LADLE.r * .9), x = HEAP.x + Math.sin(a) * lip * .4, z = HEAP.z + Math.cos(a) * lip * .4;
    this.clock.value += dt; this.smokes.time.value += dt; hangs.rotation.z = .012 * Math.sin(this.t * .9); ladle.rotation.x = 1.42 * over; this.melt.value = hot * (1 + .06 * Math.sin(this.t * 7.3) + .05 * Math.sin(this.t * 3.1)); this.light = .3 + .9 * (this.melt.value as number);
    stream.visible = runs > .02; stream.position.set(x, lipY, z); stream.scale.set(Math.max(.05, runs), Math.max(.1, lipY - top), Math.max(.05, runs));
    this.owes += dt * (6 + 130 * runs); for (; this.owes >= 1; this.owes--) { const q = sparks.dice(0, 6.283), v = sparks.dice(.6, runs > .1 ? 5 : 1.4); sparks.add(x + Math.sin(q) * .3, top + .3, z + Math.cos(q) * .3, Math.sin(q) * v, sparks.dice(1.5, runs > .1 ? 7 : 2.4), Math.cos(q) * v, sparks.dice(.5, 1.5), sparks.dice(.05, .16), .3); }
    sparks.draw(dt, Y);
  }
  end(): void { this.group.removeFromParent(); for (const q of this.gone) q.dispose(); this.sparks.end(); this.smokes.mesh.geometry.dispose(); (this.smokes.mesh.material as THREE.Material).dispose(); }
}
