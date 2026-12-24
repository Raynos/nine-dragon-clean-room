// The bulbs of the wire bridge: a coloured bulb every half metre on both wires overhead, all of them dead for want of one fuse. When he who waits at the corner has it (zone.ts), they catch one after the other,
// from him out to both ends, and from then on a slow wave of light goes over the bridge.
//
// Cost: one draw for all of them; none from further than SEEN. They light nothing: the lamps in the frames do that.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { attribute, cameraPosition, float, max, mix, normalize, positionGeometry, sin, smoothstep, step, uniform, vec3 } from '../../look/tsl';
import { FRAMES, TALL } from './plan';
import { on } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cross, varying } = TSL as unknown as Record<string, N>;
/** 1 under `a`, 0 over `b` */ const falls = (a: N, b: N, x: N): N => float(1).sub(smoothstep(a, b, x));
/** the two wires from frame to frame: how far across, and how much slack. (shapes.ts draws them) */ export const WIRES = [[-.9, .28], [.7, .42]] as const;
/** where the fuse goes in, m from the corner; m/s with which the light runs on from there; m from bulb to bulb */ export const FUSE = 9.5, PACE = 8.5, EVERY = .5; /** m */ const SEEN = 130;
const RED = [1, .16, .08], GOLD = [1, .62, .16], GREEN = [.2, .95, .4], BLUE = [.22, .55, 1], ROSE = [1, .3, .62], COLOURS = [GOLD, RED, GOLD, GREEN, GOLD, BLUE, GOLD, ROSE] as const;
export interface Bulb { at: readonly [number, number, number]; /** s after the fuse */ after: number; colour: readonly number[]; along: number }
export const placed = (every = EVERY): Bulb[] => WIRES.flatMap(([a, sag], w) => FRAMES.slice(1).flatMap((q, i) => {
  const p = FRAMES[i]!, n = Math.floor((q - p - .5) / every); return Array.from({ length: n }, (_, k): Bulb => { const t = (.5 + (k + .5) * (q - p - 1) / n) / (q - p), s = p + (q - p) * t, seed = i * 40 + k; return { at: on(s, a, TALL + .06 - sag * 4 * t * (1 - t) - .1), after: Math.abs(s - FUSE) / PACE + hash2(seed, w) * .3, colour: COLOURS[(seed + w * 3) % COLOURS.length]!, along: s }; });
}));
/** s until all of them burn */ export const ALL = Math.max(...placed(2).map((b) => b.after)) + 1.2;

export class Bulbs {
  readonly mesh: THREE.Mesh; /** s since the fuse; null: they are dead */ since: number | null = null; private him: Vec | null = null; private readonly mid = on(35, 0); private readonly clock: N = uniform(-1);
  constructor(phone: boolean) {
    const all = placed(phone ? EVERY * 2 : EVERY), g = new THREE.InstancedBufferGeometry(); g.instanceCount = all.length; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(all.length * 8); all.forEach((b, i) => { a.set([...b.at, b.after, ...b.colour, b.along], i * 8); }); const one = new THREE.InstancedInterleavedBuffer(a, 8); g.setAttribute('hangs', new THREE.InterleavedBufferAttribute(one, 4, 0)); g.setAttribute('tint', new THREE.InterleavedBufferAttribute(one, 4, 4));
    const at: N = attribute('hangs', 'vec4'), tint: N = attribute('tint', 'vec4'), t: N = this.clock, age: N = t.sub(at.w), to: N = cameraPosition.sub(at.xyz), far: N = to.length(), look: N = to.div(far), right: N = normalize(cross(vec3(0, 1, 0), look)), up: N = cross(look, right);
    // (it stutters before it catches; then the wave: from the corner to the far end)
    const lit: N = step(0, age).mul(mix(step(.35, sin(age.mul(61))), float(1), smoothstep(.45, .6, age))), wave: N = sin(tint.w.mul(.42).sub(t.mul(1.9))).mul(.5).add(.5), power: N = varying(lit.mul(wave.mul(wave).mul(1.15).add(.5))), burns: N = varying(lit);
    // (a sheet three times as wide as the glass, for the glow round it; and never smaller than a point far off)
    const wide: N = float(.17).mul(max(1, far.div(38))), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }); m.name = 'bridge bulbs'; m.positionNode = at.xyz.add(right.mul(positionGeometry.x).add(up.mul(positionGeometry.y)).mul(wide)).add(look.mul(.06));
    const p: N = varying(positionGeometry.xy), d: N = p.length(), glass: N = falls(.28, .36, d), glow: N = float(1).sub(d).max(0).pow(2.4), c: N = varying(tint.xyz);
    m.colorNode = mix(mix(vec3(.05, .055, .06), c.mul(.16), .5), mix(c.mul(2.2), vec3(1, .95, .85).mul(2.4), falls(.05, .34, d).mul(.6)).mul(power), burns); m.opacityNode = max(glass, glow.mul(power).mul(.8)).min(1);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the bridge bulbs'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  /** how far the contract is: 2 he has the fuse. `now`: just now */
  tells(have: number, now: boolean): void { if (now) this.since ??= 0; else if (have === 2) this.since ??= ALL; }
  tick(dt: number): void { if (this.since !== null) this.since += dt; }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt); }, stop: () => { this.him = null; } }; }
  draw(): void { const h = this.him; this.mesh.visible = !!h && Math.hypot(h.x - this.mid[0], h.y - this.mid[1], h.z - this.mid[2]) < SEEN; if (this.mesh.visible) this.clock.value = this.since ?? -1; }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (BULBS.is === this) BULBS.is = null; }
}
/** the ones of this bridge, for who brings the fuse (zone.ts) */ export const BULBS: { is: Bulbs | null } = { is: null };
