// The iron flower in the yard under the iron stair: a founder dips his ladle into the pot of melted pans and flings it up, and it opens over the yard and rains down as sparks. Once in a while by himself, and
// five times in a row when somebody has brought him more old iron (zone.ts). It hurts nobody.
//
// Cost: one draw for all the sparks, moved by the shader alone; the founder is one of the city's crowd; one lamp, which is in the yard's light (`light`, look.ts, burns).
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { Bend } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import { attribute, cameraPosition, max, mix, positionGeometry, sin, smoothstep, uniform, vec3 } from '../../look/tsl';
import * as TSL from 'three/tsl';
import type { Doll } from '../../town/jobs';
import { brings } from '../../zone/people';
import { GROUND, OPENS, POT, STANDS } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cross, normalize, exp, dot, length } = TSL as unknown as Record<string, N>;
/** s: one throw from the dip to the lowered ladle; when it leaves the ladle, and when it opens; between two of them; how long the sparks fall */
export const THROW = { all: 4.2, leaves: 2.35, opens: 2.62, rests: 6.5, falls: 2.9 } as const; /** so many in a row for who brought him iron, each so much quicker */ export const FEAST = { many: 5, quick: 1.7 } as const;
const SLOTS = 3;

/** His clock: how far he is in a throw, what is still in the air, and how many are left of a feast */
export class Throws {
  /** s into the throw; null: he rests */ s: number | null = null; /** s since each of the last flowers opened */ readonly ages: number[] = Array.from({ length: SLOTS }, () => 99); private rests = 2.5; private left = 0; private slot = 0;
  /** somebody brought him iron */ feast(): void { this.left = FEAST.many; this.rests = Math.min(this.rests, .6); }
  /** `leaves`: it is in the air now; `opens`: now it is a flower */
  tick(dt: number, leaves: () => void, opens: () => void): void {
    for (let i = 0; i < SLOTS; i++) this.ages[i]! += dt; if (this.s === null) { if ((this.rests -= dt) <= 0) this.s = 0; return; }
    const was = this.s, now = was + dt * (this.left ? FEAST.quick : 1); this.s = now; if (was < THROW.leaves && now >= THROW.leaves) leaves(); if (was < THROW.opens && now >= THROW.opens) { this.slot = (this.slot + 1) % SLOTS; this.ages[this.slot] = 0; opens(); }
    if (now >= THROW.all) { this.s = null; this.left = Math.max(0, this.left - 1); this.rests = this.left ? .05 : THROW.rests; }
  }
  /** 0 to about 1.5: how bright the yard is of it */ get light(): number { return this.ages.reduce((a, t) => a + (t < 4 ? Math.min(1, t / .06) * Math.exp(-t * 1.15) : 0), 0); }
}

const p = new THREE.Vector3(), bend = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(1, 0, 0);
const hand = (d: Doll, side: 'L' | 'R', x: number, y: number, z: number, out = .7): void => d.reach(`arm${side}`, `fore${side}`, `hand${side}`, p.set(x, y, z), bend.set(side === 'L' ? out : -out, -1, -.2));
const tip = (d: Doll, bone: string, over: number, left = 0): void => { const i = d.rig.id[bone]!, up = d.rig.parent[i]!; r.setFromAxisAngle(AHEAD, over).premultiply(q.setFromAxisAngle(UP, left)); r.multiply(d.wq[i]!); d.q[i]!.copy(up < 0 ? r : q.copy(d.wq[up]!).invert().multiply(r)); d.solve(); };
const ease = (k: number): number => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); }, toPot = Math.atan2(POT.x - STANDS.x, POT.z - STANDS.z), toYard = Math.atan2(OPENS.x - STANDS.x, OPENS.z - STANDS.z);
/** the way he looks: to the pot while he dips, and round to the yard before he throws */
export const faces = (s: number | null): number => { if (s === null) return toYard; const k = ease(s / .5) * (1 - ease((s - 1.25) / .75)), way = Math.atan2(Math.sin(toPot - toYard), Math.cos(toPot - toYard)); return toYard + way * k; };
const throws = (at: () => number | null): Bend => (d, t) => {
  const s = at(), dip = s === null ? 0 : ease((s - .25) / .4) * (1 - ease((s - 1.1) / .4)), low = s === null ? 0 : ease((s - 1.5) / .6) * (1 - ease((s - 2.15) / .22)), up = s === null ? 0 : ease((s - 2.15) / .24) * (1 - ease((s - 3) / .9)), wait = Math.sin(t * 1.4) * .012;
  tip(d, 'spine', .04 + .22 * dip + .16 * low - .14 * up); tip(d, 'chest', .02 + .1 * dip + .08 * low - .1 * up, -.25 * low + .2 * up); tip(d, 'head', -.02 + .1 * dip - .3 * up);
  hand(d, 'R', -.24 + .1 * dip - .1 * low + .1 * up, 1.0 + wait - .02 * dip - .3 * low + .85 * up, .34 + .28 * dip - .16 * low + .16 * up, .8); hand(d, 'L', .24 - .1 * dip - .14 * low + .12 * up, 1.0 + wait + .02 * dip - .12 * low + .5 * up, .26 + .18 * dip + .1 * low + .16 * up, .8);
};
const him = (pose: Bend): Live => ({ who: { id: 'yard-stair/founder', role: 'watcher', voice: 'porter', seed: 9241, pace: 0, stops: [], walks: [] }, pos: { x: STANDS.x, y: GROUND + .02, z: STANDS.z }, vel: { x: 0, y: 0, z: 0 }, facing: toYard, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null, pose, holds: ['ladle'], own: [.1, .1, .11], wears: { coat: [.16, .1, .07], trim: [.5, .16, .08], legs: [.06, .06, .07] } }) as unknown as Live;

export class IronFlower {
  readonly group = new THREE.Group(); readonly clock = new Throws(); private readonly ages: N = uniform(new THREE.Vector3(99, 99, 99)); private readonly mesh: THREE.Mesh; private t = 0; private readonly lump: THREE.Mesh;
  constructor(phone: boolean) {
    this.group.name = 'the iron flower'; const each = phone ? 260 : 620, n = each * SLOTS, g = new THREE.InstancedBufferGeometry(), way = new Float32Array(n * 4), own = new Float32Array(n * 4), slot = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    for (let i = 0; i < n; i++) { const a = hash2(i, 1) * Math.PI * 2, up = hash2(i, 2) * 1.5 - .5, v = (hash2(i, 4) < .3 ? 11 : 7.5) * (.35 + .65 * Math.sqrt(hash2(i, 3))), flat = Math.sqrt(Math.max(0, 1 - up * up)); way.set([Math.sin(a) * flat * v, up * v, Math.cos(a) * flat * v, hash2(i, 5) * .12], i * 4); own.set([.55 + .45 * hash2(i, 6), .028 + .04 * hash2(i, 7), hash2(i, 8) * 6.3, 0], i * 4); slot[i * 3 + Math.floor(i / each)] = 1; }
    g.setAttribute('way', new THREE.InstancedBufferAttribute(way, 4)); g.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4)); g.setAttribute('slot', new THREE.InstancedBufferAttribute(slot, 3));
    // where a spark is, by its age alone: the air holds it back, and it falls ever faster until it lies on the ground
    const W: N = attribute('way', 'vec4'), O: N = attribute('own', 'vec4'), age: N = max(dot(this.ages, attribute('slot', 'vec3')).sub(W.w), 0), K = 1.7, slows: N = exp(age.mul(-K)), far: N = W.xyz.mul(slows.oneMinus().div(K)), drops: N = age.mul(age).mul(-1.75).sub(age.mul(.35)), raw: N = vec3(OPENS.x, OPENS.y, OPENS.z).add(far).add(vec3(0, drops, 0)), at: N = vec3(raw.x, max(raw.y, GROUND + .05), raw.z);
    const goes: N = W.xyz.mul(slows).add(vec3(0, age.mul(-3.5).sub(.35), 0)), eye: N = normalize(cameraPosition.sub(at)), side: N = normalize(cross(goes.add(.0017), eye)), up: N = cross(eye, side), k: N = age.div(O.x.mul(THROW.falls)), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    m.positionNode = at.add(side.mul(positionGeometry.x).mul(O.y)).add(up.mul(positionGeometry.y).mul(O.y.add(length(goes).mul(.05))));
    const K2: N = (TSL as N).varying(k), soft: N = smoothstep(1, .1, length(positionGeometry.xy).mul(2)), blinks: N = (TSL as N).varying(sin(age.mul(38).add(O.z)).mul(.3).add(.7)); m.colorNode = mix(vec3(7, 4.6, 2), vec3(3.4, .75, .12), K2.clamp(0, 1)).mul(blinks); m.opacityNode = soft.mul(smoothstep(1, .62, K2)).mul(smoothstep(0, .004, K2));
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; this.group.add(this.mesh);
    const hot = new THREE.MeshBasicNodeMaterial({ fog: false }); hot.colorNode = vec3(6, 2.4, .6); this.lump = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), hot); this.lump.visible = false; this.group.add(this.lump);
  }
  get light(): number { return this.clock.light; }
  draw(dt: number): void {
    this.t += dt; const { ages, s } = this.clock; this.ages.value.set(ages[0]!, ages[1]!, ages[2]!); this.mesh.visible = ages.some((a) => a < THROW.falls + .2);
    // (from the ladle up to where it opens)
    const k = s === null ? -1 : (s - THROW.leaves) / (THROW.opens - THROW.leaves); this.lump.visible = k > 0 && k < 1; if (this.lump.visible) this.lump.position.set(STANDS.x + (OPENS.x - STANDS.x) * k, GROUND + 1.9 + (OPENS.y - GROUND - 1.9) * (1 - (1 - k) ** 2), STANDS.z + (OPENS.z - STANDS.z) * k);
  }
  begin(game: Game): Extra {
    const he = him(throws(() => this.clock.s)) as { -readonly [K in keyof Live]: Live[K] }, box = { min: { x: STANDS.x - 1, y: GROUND - 1, z: STANDS.z - 1 }, max: { x: STANDS.x + 1, y: GROUND + 3, z: STANDS.z + 1 } }, away = brings(game.scene, { on: 'yard-stair', box, wakes: 45, now: () => { he.facing = faces(this.clock.s); return [he]; } });
    const here: Vec = { x: STANDS.x, y: GROUND + 1.4, z: STANDS.z }; return { tick: (dt) => this.clock.tick(dt, () => game.sound('flame_burst', here), () => game.sound('firework_burst', OPENS)), stop: away };
  }
  end(): void { for (const m of [this.mesh, this.lump]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
/** the one in the yard, for who brings him iron (zone.ts) */ export const FLOWER: { is: IronFlower | null } = { is: null };
