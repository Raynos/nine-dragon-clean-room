// The iron that runs over the casting floor. Each furnace is tapped once a turn, the second half a turn after the first: the iron creeps down the runner and fills the pigs one after the other, or the rim of
// the wheel and its spokes; it is white where it is new, then red, then nearly black, until the next comes. Plain clockwork, the same for everybody who stands there; it hurts nobody.
//
// Cost: one draw for all the iron, one for the sparks, one for the smoke. No light of its own: two lamps over the sand are in the street's light, and `light` says how bright they are (look.ts, burns).
import * as THREE from 'three/webgpu';
import { bakeNoise } from '../../look/noise';
import type { Lamp } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import { attribute, positionGeometry, sin, uniform, vec3 } from '../../look/tsl';
import { Bits } from '../../yard/bits';
import { BED, CUPOLA, CUPOLAS, WHEEL, Y } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** s: from tap to tap; how long it runs; how fast it creeps (m/s); how long it keeps its heat; and how much later the second furnace is tapped */
export const TURN = { all: 46, runs: 13, pace: 1.05, keeps: 7.5, later: 23 } as const;
/** how hot the iron is `far` m from the spout, `t` seconds after the first tap: 1 is white, what is left of the last pour is nearly black */
export function heat(t: number, far: number): number { const u = (((t - far / TURN.pace) % TURN.all) + TURN.all) % TURN.all; return Math.max(.07, Math.exp(-Math.max(0, u - (TURN.runs - far / TURN.pace * .7)) / TURN.keeps)); }
/** whether iron comes out of the spout just then */ export const taps = (t: number): boolean => ((t % TURN.all) + TURN.all) % TURN.all < TURN.runs;

type P = readonly [x: number, z: number];
/** strips of iron: corners with the way from the spout at each, half as wide, and which furnace they belong to */
function strips(): { at: readonly P[]; far: readonly number[]; half: number; of: 0 | 1 }[] {
  const out: ReturnType<typeof strips> = [], line = (from: P, to: P, far: number, half: number, of: 0 | 1, n = 5): void => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]), k = Array.from({ length: n + 1 }, (_, i) => i / n); out.push({ at: k.map((q) => [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q]), far: k.map((q) => far + long * q), half, of }); };
  { const a = CUPOLAS[0]![1] + CUPOLA.r + .2, { x, z0, z1, pigs, long, wide } = BED, step = (z1 - z0) / pigs; line([x, a], [x, z1 + .05], 0, .21, 0, 26); for (let i = 0; i < pigs; i++) { const z = z0 + (i + .5) * step; for (const e of [-1, 1]) line([x + e * .15, z], [x + e * (.4 + long), z], z - a, wide / 2, 0, 7); } }
  { const a = CUPOLAS[1]![1] + CUPOLA.r + .2, { x, z, r, rim, spokes } = WHEEL, top = z - r - a; line([x, a], [x, z - r], 0, .21, 1, 12);
    for (const e of [-1, 1]) { const n = 26, k = Array.from({ length: n + 1 }, (_, i) => i / n * Math.PI); out.push({ at: k.map((q) => [x + e * Math.sin(q) * r, z - Math.cos(q) * r]), far: k.map((q) => top + q * r * .8), half: rim / 2, of: 1 }); }
    for (let i = 0; i < spokes; i++) { const q = (i + .5) / spokes * Math.PI * 2, u = q > Math.PI ? 2 * Math.PI - q : q; line([x + Math.sin(q) * (r - rim * .4), z - Math.cos(q) * (r - rim * .4)], [x + Math.sin(q) * .3, z - Math.cos(q) * .3], top + u * r * .8, .11, 1, 7); }
    const n = 14, k = Array.from({ length: n + 1 }, (_, i) => i / n * Math.PI * 2); out.push({ at: k.map((q) => [x + Math.sin(q) * .27, z - Math.cos(q) * .27]), far: k.map(() => top + r * 1.9), half: .17, of: 1 }); }
  return out;
}
export class Flow {
  readonly group = new THREE.Group(); /** 0.1 to 1.1: how bright the lamps over the bed and over the wheel are */ readonly light: [number, number] = [.4, .4];
  private readonly clock: N = uniform(0); private readonly sparks: Bits; private readonly smokes: ReturnType<typeof steamMesh>; private readonly gone: { dispose(): void }[] = []; private t = 6; private owes = 0;
  constructor(phone: boolean) {
    const { group, gone, clock } = this; group.name = 'The running iron'; const at: number[] = [], far: number[] = [], side: number[] = [], index: number[] = [];
    // a strip has three rows of points: its middle a finger higher than its edges, for iron stands up in the sand
    for (const q of strips()) { const first = at.length / 3, n = q.at.length; for (let i = 0; i < n; i++) { const [x, z] = q.at[i]!, [ax, az] = q.at[Math.max(0, i - 1)]!, [bx, bz] = q.at[Math.min(n - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az) || 1, sx = -(bz - az) / l, sz = (bx - ax) / l; for (const e of [-1, 0, 1]) { at.push(x + sx * e * q.half, Y + (e ? .05 : .1) + (q.far[i]! < 1 ? .3 * (1 - q.far[i]!) : 0), z + sz * e * q.half); far.push(q.far[i]! + (q.of ? TURN.later * TURN.pace : 0)); side.push(e); } }
      for (let i = 0; i + 1 < n; i++) for (const e of [0, 1]) { const a = first + i * 3 + e, b = a + 1, c = a + 3, d = a + 4; index.push(a, b, c, b, d, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(index);
    // (heat() above, in the picture's own words; `gone by`: how much of the way from the spout it cools earlier is the same for both furnaces, so it takes the way without the second one's delay)
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), s: N = attribute('far', 'float'), e: N = attribute('side', 'float'), p: N = positionGeometry, own: N = p.x.greaterThan((BED.x + WHEEL.x) / 2).select(s.sub(TURN.later * TURN.pace), s), u: N = clock.sub(s.div(TURN.pace)).mod(TURN.all), h: N = u.sub(own.div(TURN.pace).mul(-.7).add(TURN.runs)).max(0).div(-TURN.keeps).exp().max(.07);
    const skin: N = sin(p.x.mul(9.7).add(p.z.mul(6.1)).add(clock.mul(.9))).mul(sin(p.z.mul(11.3).sub(p.x.mul(4.3)).sub(clock.mul(1.3)))).mul(.5).add(.5), k: N = h.mul(e.abs().mul(-.42).add(1)).mul(skin.mul(.32).add(.76));
    m.colorNode = vec3(2.6, .5, .045).mul(k.mul(k).mul(.9).add(k.mul(.12))).add(vec3(3, 1.9, .62).mul(k.pow(5))).add(vec3(.014, .008, .006)); const iron = new THREE.Mesh(g, m); iron.renderOrder = 1; group.add(iron); gone.push(g, m);
    this.sparks = new Bits(phone ? 80 : 200, 'fire'); group.add(this.sparks.mesh);
    const lamps = CUPOLAS.map(([x, z]): Lamp => ({ at: [x, Y + CUPOLA.pipe + 1.6, z], colour: [1, .36, .1], power: 640, reach: 34, kind: 'lamp' })).concat([[BED.x, 61], [WHEEL.x, WHEEL.z]].map(([x, z]): Lamp => ({ at: [x!, Y + .8, z!], colour: [1, .38, .12], power: 80, reach: 16, kind: 'lamp' })));
    this.smokes = steamMesh([...CUPOLAS.map(([x, z]) => ({ at: [x, Y + CUPOLA.pipe + .3, z] as const, high: 9, wide: 1.5, thick: .7 })), { at: [BED.x, Y + .2, 61], high: 3.2, wide: 2, thick: .1 }, { at: [WHEEL.x, Y + .2, WHEEL.z], high: 3, wide: 2, thick: .1 }], lamps, bakeNoise()); group.add(this.smokes.mesh);
  }
  draw(dt: number): void {
    this.t = (this.t + dt) % (TURN.all * 1000); this.clock.value = this.t; this.smokes.time.value += dt; const { sparks, light, t } = this;
    for (const i of [0, 1] as const) { const u = t - i * TURN.later; light[i] = (.12 + .88 * (heat(u, 3) * .4 + heat(u, 7) * .6)) * (1 + .05 * Math.sin(t * 6.7 + i) + .04 * Math.sin(t * 2.9)); }
    // at the spout as long as it runs, and a few over the pipes always
    this.owes += dt * 34; for (; this.owes >= 1; this.owes--) { const i = sparks.dice(0, 1) < .5 ? 0 : 1, [x, z] = CUPOLAS[i]!, a = sparks.dice(0, 6.283); if (taps(t - i * TURN.later) && sparks.dice(0, 1) < .86) sparks.add(x + sparks.dice(-.12, .12), Y + .5, z + CUPOLA.r + .8, Math.sin(a) * 1.1, sparks.dice(1.2, 4.2), Math.abs(Math.cos(a)) * 2.4 + .4, sparks.dice(.4, 1.1), sparks.dice(.04, .11), .3); else sparks.add(x + Math.sin(a) * .3, Y + CUPOLA.pipe + .2, z + Math.cos(a) * .3, Math.sin(a) * .5, sparks.dice(2, 4.6), Math.cos(a) * .5, sparks.dice(.8, 1.8), sparks.dice(.04, .1), .1); }
    sparks.draw(dt, Y);
  }
  end(): void { this.group.removeFromParent(); for (const q of this.gone) q.dispose(); this.sparks.end(); this.smokes.mesh.geometry.dispose(); (this.smokes.mesh.material as THREE.Material).dispose(); }
}
