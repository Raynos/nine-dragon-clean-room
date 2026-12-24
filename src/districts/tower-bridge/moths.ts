// The moths of the lamp bridge. A lamp hangs here for each who went over and did not come back. When the widow has hers (zone.ts), pale moths come up out of the dark under the bridge, on both sides of it,
// first at her end and then along the whole of it, and find their lamps. They stay as long as the bridge stands, and round every lamp a few of them turn.
//
// Cost: one draw for all of them, flown by the shader alone; none before she has her lamp, nor from further than SEEN. They light nothing and are in nobody's way.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { attribute, cameraPosition, float, mix, normalize, positionGeometry, sin, smoothstep, uniform, vec2, vec3 } from '../../look/tsl';
import { AT, on, toCity } from '../ring-foot/where';
import { BAY, POSTS } from './where';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, cross, varying } = TSL as unknown as Record<string, N>;
/** 1 under `a`, 0 over `b` */ const falls = (a: N, b: N, x: N): N => float(1).sub(smoothstep(a, b, x));
/** m under the lamps: from so deep they come; s: until the last has set out, and how long each is on its way */ export const DEEP = [16, 46] as const, LEAVE = 13, CLIMBS = [6, 11] as const; /** s until all are there */ export const ALL = LEAVE + CLIMBS[1];
/** m */ const SEEN = 95, LAMP = 2.42; /** where she stands, in the bay's metres */ const HERS = -57;
export interface Moth { /** its lamp, in the bay's metres */ lamp: readonly [x: number, y: number, z: number]; /** where it comes from, under the bridge and beside it */ from: readonly [x: number, y: number, z: number]; /** s */ sets: number; climbs: number; /** m from the lamp */ round: number; own: number; size: number }
/** all of them; each lamp has as many as the others */
export const placed = (many: number): Moth[] => Array.from({ length: many }, (_, i) => {
  const [px, pz] = POSTS[i % POSTS.length]!, x = px - Math.sign(px) * .75, h = (k: number): number => hash2(i, k), side = h(1) < .5 ? -1 : 1;
  return { lamp: [x, LAMP, pz], from: [side * (4 + h(2) * 4.5), -DEEP[0] - h(3) * (DEEP[1] - DEEP[0]), /* (most of them at her end; from there they go along the bridge) */ HERS + (pz - HERS) * .35 + (h(4) - .5) * 11], sets: Math.min(LEAVE, Math.abs(pz - HERS) * .13 + h(5) * 5), climbs: CLIMBS[0] + h(6) * (CLIMBS[1] - CLIMBS[0]), round: .42 + h(7) ** 2 * 1.15, own: h(8), size: .075 + h(9) * .06 };
});

export class Moths {
  readonly mesh: THREE.Mesh; /** s since she had her lamp; null: not yet */ since: number | null = null; private him: Vec | null = null; private readonly mid = toCity(on(BAY, 0, 0, -36)); /** (they are told from the tower's middle, as the bridge itself) */ private readonly from: N = vec3(AT.x, AT.y, AT.z);
  private readonly clock: N = uniform(0);
  constructor(phone: boolean) {
    const all = placed(phone ? 140 : 336), g = new THREE.InstancedBufferGeometry(), p: number[] = [], index: number[] = []; g.instanceCount = all.length;
    // a wing on either side of the body: the broad fore wing, the notch, and the hind wing with its tail
    const EDGE = [[0, .3], [.26, .6], [.6, .8], [.94, .82], [1.14, .66], [1.02, .38], [.8, .1], [.86, -.18], [.8, -.5], [.6, -.68], [.52, -1.12], [.36, -.74], [.14, -.4], [0, -.2]] as const; for (const e of [-1, 1]) { const k = p.length / 3; p.push(e * .36, 0, .06); for (const [x, z] of EDGE) p.push(e * x, 0, z); for (let v = 1; v < EDGE.length; v++) index.push(k, k + v, k + v + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index);
    const a = new Float32Array(all.length * 12); all.forEach((m, i) => { const l = on(BAY, ...m.lamp), f = on(BAY, ...m.from); a.set([...l, m.sets, ...f, m.climbs, m.round, m.own, m.size, 0], i * 12); }); const one = new THREE.InstancedInterleavedBuffer(a, 12);
    g.setAttribute('lamp', new THREE.InterleavedBufferAttribute(one, 4, 0)); /* ('from' is a word the card keeps for itself) */ g.setAttribute('rises', new THREE.InterleavedBufferAttribute(one, 4, 4)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(one, 4, 8));
    const lamp: N = attribute('lamp', 'vec4'), from: N = attribute('rises', 'vec4'), own: N = attribute('own', 'vec4'), t: N = this.clock, id: N = own.y.mul(6.283), way: N = sin(own.y.mul(97)).sign();
    /** how far it has come at that time, 0 to 1 */ const gone = (s: N): N => smoothstep(0, 1, s.sub(lamp.w).div(from.w));
    /** where it is then: up beside the bridge in a widening screw, over the rail, and round its lamp, never on the same round twice */
    const place = (s: N): N => {
      const k: N = gone(s), turn: N = id.add(s.mul(own.y.mul(.9).add(1.3)).mul(way)), r: N = own.x.mul(sin(s.mul(.61).add(id.mul(3))).mul(.3).add(1)), at: N = lamp.xyz.add(vec3(sin(turn).mul(r), sin(s.mul(1.7).add(id.mul(5))).mul(.3).add(sin(s.mul(.53).add(id)).mul(.22)), cos(turn).mul(r)));
      const up: N = smoothstep(0, .72, k), over: N = smoothstep(.6, 1, k), air: N = vec3(from.x, mix(from.y, lamp.y.add(.7), up), from.z).add(vec3(sin(s.mul(1.1).add(id)), 0, cos(s.mul(1.3).add(id))).mul(.9)); return mix(air, at, over).add(vec3(sin(s.mul(7.3).add(id)), sin(s.mul(9.1).add(id.mul(2))), sin(s.mul(8.2).add(id.mul(4)))).mul(.035));
    };
    const here: N = place(t), ahead: N = place(t.add(.09)).sub(here), f: N = normalize(vec3(ahead.x, ahead.y.mul(.5), ahead.z).add(.0001)), right: N = normalize(cross(vec3(0, 1, 0), f)), up: N = cross(f, right);
    const beat: N = sin(t.mul(own.y.mul(9).add(15)).add(id)).mul(.75).add(.3), px: N = positionGeometry.x, out: N = px.abs(), /* (none so near to the eye that it fills the picture) */ size: N = own.z.mul(smoothstep(0, .1, gone(t))).mul(smoothstep(.8, 3, cameraPosition.sub(here.add(this.from)).length())), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }); m.name = 'lamp moths';
    m.positionNode = here.add(right.mul(px.mul(cos(beat))).add(up.mul(out.mul(sin(beat)))).add(f.mul(positionGeometry.z)).mul(size));
    // (pale blue out of the dark, and gold in the light of the lamp; an eye on each wing)
    const near: N = varying(falls(.5, 5.5, here.sub(lamp.xyz).length())), q: N = varying(vec2(out, positionGeometry.z)), lift: N = varying(sin(beat)), ring: N = q.sub(vec2(.64, .42)).length(), eye: N = falls(.07, .1, ring), halo: N = falls(.13, .16, ring).sub(eye), low: N = falls(.05, .08, q.sub(vec2(.52, -.32)).length()), edge: N = smoothstep(.62, 1.08, q.sub(vec2(0, .1)).length()), vein: N = sin(q.y.atan(q.x).mul(26)).mul(.5).add(.5).pow(6);
    m.colorNode = mix(vec3(.55, .85, 1.1), vec3(1.7, 1.2, .62), near).mul(float(1).sub(edge.mul(.45))).mul(float(1).sub(vein.mul(.22))).mul(mix(float(1), float(.18), eye.max(low))).add(vec3(.5, .2, .1).mul(halo)).mul(lift.mul(.22).add(.85));
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the lamp moths'; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** how far the contract is: 2 she has her lamp. `now`: just now */
  tells(have: number, now: boolean): void { if (now) this.since ??= 0; else if (have === 2) this.since ??= ALL; }
  tick(dt: number): void { if (this.since !== null) this.since += dt; }
  begin(game: Game): Extra { this.him = game.hero.pos; return { tick: (dt) => { this.tick(dt); }, stop: () => { this.him = null; } }; }
  draw(): void { const h = this.him, s = this.since; this.mesh.visible = !!h && s !== null && Math.hypot(h.x - this.mid.x, h.y - this.mid.y, h.z - this.mid.z) < SEEN; if (this.mesh.visible) this.clock.value = s; }
  end(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); if (MOTHS.is === this) MOTHS.is = null; }
}
/** the ones of this bridge, for who brings her the lamp (zone.ts) */ export const MOTHS: { is: Moths | null } = { is: null };
