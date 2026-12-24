// The glass eels in the black water of the flooded hall. A few glow dimly between the piers. Whoever throws them shells (zone.ts) has all of them round his feet, a slow wheel of light that goes with him wherever he wades in the
// hall, until he leaves it.
//
// Cost: one draw for all of them, laid out by the shader alone, and none while he isn't in the hall. They light nothing, and hurt nobody.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { attribute, float, mix, normalize, positionGeometry, sin, smoothstep, uniform, vec2, vec3 } from '../../look/tsl';
import { AT, round, stallAt, toCity } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, varying } = TSL as unknown as Record<string, N>;
/** over the hall's floor, a little over the water's sheet (pool.ts) */ const UP = .045; /** m from the hall's middle: so far they go with him; and so high over its floor he still stands in it */ export const WITH = 26.5, HALL = 33, HIGH = 5;
/** m/s: how quickly the wheel comes after him; s until all of them have come, and until they have gone home */ export const COMES = 4.2, GATHERS = 7, LEAVES = 5;
/** of all, so many are there before anybody has fed them */ const BEFORE = .12, JOINTS = 14;
/** where he throws the shells: open water before the shell seller's stall. Hall degrees and metres from the middle */ export const FEED = { deg: 281, r: 23 } as const;
/** before the shell seller */ export const shellsAt = (): Vec => { const [x, z] = round(stallAt(25), 26.6); return toCity(x, .05, z); };
export const feedAt = (): Vec => { const [x, z] = round(FEED.deg, FEED.r); return toCity(x, .05, z); };

export class GlassEels {
  readonly mesh: THREE.Mesh; /** he has fed them, and whether they are with him now: 0 to 1 */ fed = false; come = 0; /** the wheel's middle, city metres */ readonly mid: { x: number; z: number }; private him: Vec | null = null; private t = 0;
  private readonly time: N = uniform(0); private readonly at: N; private readonly how: N = uniform(new THREE.Vector2(0, BEFORE));
  constructor(phone: boolean) {
    const f = feedAt(); this.mid = { x: f.x, z: f.z }; this.at = uniform(new THREE.Vector2(f.x, f.z)); const n = phone ? 110 : 240, g = new THREE.InstancedBufferGeometry(), p: number[] = [], index: number[] = []; g.instanceCount = n;
    for (let j = 0; j <= JOINTS; j++) for (const e of [-1, 1]) p.push(j / JOINTS, 0, e); for (let j = 0; j < JOINTS; j++) { const k = j * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
    // where it is at home: a little round of its own, in the ring of water before the stalls or in the hall's middle; and its round in the wheel
    const a = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const [x, z] = round(hash2(i, 1) * 360, hash2(i, 2) < .7 ? 18.5 + hash2(i, 3) * 8 : 3 + hash2(i, 3) * 7), c = toCity(x, 0, z); a.set([c.x, c.z, .7 + hash2(i, 4) * 1.5, hash2(i, 5) * 6.283, 1.15 + Math.sqrt(hash2(i, 6)) * 4.6, hash2(i, 7), .7 + hash2(i, 8) * .5, i / n], i * 8); }
    const one = new THREE.InstancedInterleavedBuffer(a, 8); g.setAttribute('home', new THREE.InterleavedBufferAttribute(one, 4, 0)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(one, 4, 4));
    const home: N = attribute('home', 'vec4'), own: N = attribute('own', 'vec4'), t: N = this.time, comes: N = smoothstep(own.y.mul(.55), own.y.mul(.55).add(.45), this.how.x), way: N = sin(own.y.mul(40)).sign();
    /** a place of it, `u` from its head (0) to its tail (1) */
    const body = (u: N): N => {
      const back: N = u.mul(own.z), r0: N = home.z, a0: N = home.w.add(t.mul(.34).sub(back).div(r0).mul(way)), r1: N = own.x.add(sin(t.mul(.5).add(home.w.mul(3))).mul(.35)), a1: N = home.w.add(t.mul(own.y.mul(.6).add(1.15)).sub(back).div(own.x));
      const still: N = home.xy.add(vec2(sin(a0), cos(a0)).mul(r0)), wheel: N = this.at.add(vec2(sin(a1), cos(a1)).mul(r1)); return mix(still, wheel, comes);
    };
    const u: N = positionGeometry.x, here: N = body(u), next: N = body(u.add(.06)), along: N = normalize(here.sub(next).add(.00001)), side: N = vec2(along.y.negate(), along.x), wave: N = sin(u.mul(7.5).sub(t.mul(own.y.mul(3).add(6))).add(home.w.mul(5))).mul(u.mul(.055).add(.012));
    const thick: N = smoothstep(-.05, .2, u).mul(float(1).sub(smoothstep(.4, 1, u).mul(.9))).mul(.058), q: N = here.add(side.mul(wave.add(positionGeometry.z.mul(thick)))); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); m.name = 'glass eels';
    /* (the market's things are told from the hall's middle) */ m.positionNode = vec3(q.x.sub(AT.x), UP, q.y.sub(AT.z));
    // (some swim deeper: dimmer and bluer)
    const deep: N = varying(sin(own.y.mul(91)).mul(.5).add(.5)), v: N = varying(positionGeometry.z), k: N = varying(u), there: N = varying(mix(smoothstep(own.w, own.w.add(.02), this.how.y).mul(.4), float(1), comes)), beats: N = varying(sin(t.mul(2.2).add(own.y.mul(20)).sub(u.mul(4))).mul(.25).add(.8));
    m.colorNode = mix(vec3(.6, 2.9, 2.2), vec3(.05, .6, .95), k.max(deep.mul(.75))).mul(beats).mul(float(1).sub(deep.mul(.6))); const edge: N = float(1).sub(v.abs()); m.opacityNode = edge.mul(edge).mul(1.15).min(1).mul(smoothstep(0, .05, k)).mul(there).mul(float(1).sub(k.mul(.6)));
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the glass eels'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.visible = false;
  }
  /** how far the contract is: 2 he has thrown them the shells */ tells(have: number): void { this.fed = have === 2; }
  /** is he down in the hall */ static wades({ x, y, z }: Vec): boolean { return y > AT.y - 1 && y < AT.y + HIGH && Math.hypot(x - AT.x, z - AT.z) < HALL; }
  tick(dt: number, him: Vec): void {
    this.t += dt; const with_ = this.fed && GlassEels.wades(him); this.come = Math.min(1, Math.max(0, this.come + dt / (with_ ? GATHERS : -LEAVES))); if (!with_) return;
    let x = him.x - AT.x, z = him.z - AT.z; const far = Math.hypot(x, z), k = far > WITH ? WITH / far : 1; x = AT.x + x * k - this.mid.x; z = AT.z + z * k - this.mid.z; const d = Math.hypot(x, z), step = d > 0 ? Math.min(1, Math.max(COMES, d * 1.5) * dt / d) : 0; this.mid.x += x * step; this.mid.z += z * step;
  }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt, game.hero.pos); }, stop: () => { this.him = null; } }; }
  draw(): void { this.mesh.visible = !!this.him && Math.hypot(this.him.x - AT.x, this.him.z - AT.z) < 46 && Math.abs(this.him.y - AT.y) < 42; if (!this.mesh.visible) return; this.time.value = this.t; this.at.value.set(this.mid.x, this.mid.z); this.how.value.set(this.come, BEFORE); }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (EELS.is === this) EELS.is = null; }
}
/** the ones in the hall, for who feeds them (zone.ts) */ export const EELS: { is: GlassEels | null } = { is: null };
