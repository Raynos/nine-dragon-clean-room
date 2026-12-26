// What moves and is not solid, for the whole city in ONE draw of cards that look to the lens: steam that rises from kitchens and pipes, water that drips from edges and falls down the drop, a welder's sparks.
// Which of them there are is laid out once (./bake.ts); only those near enough are handed to the chip, and what is far has fewer cards. See-through, so it writes no depth.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Fn, attribute, cameraPosition, clamp, float, fract, hash, length, mix, normalize, positionGeometry, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from '../look/tsl';
import { weathering } from '../look/weathering';
import { hash2 } from '../core/rng';
import type { Rows } from './rows';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { select, varyingProperty } = TSL as unknown as Record<string, N>;
const KIND = { steam: 0, drip: 1, fall: 2, spark: 3, mist: 4, splash: 5 } as const;
/** cards of one of them, and from which distance on none is drawn (m) */
const CARDS = { steam: 6, drip: 2, fall: 12, spark: 14, mist: 5, splash: 16 } as const, REACH = { steam: 95, drip: 38, fall: 260, spark: 130, mist: 150, splash: 60 } as const; /** a fall is drawn in so many lengths, each lit by what is beside it, and so many strands */ const LENGTHS = 6;
interface Source { kind: keyof typeof KIND; at: readonly [number, number, number]; /** m it rises or falls */ long: number; own: number }
export class Airs {
  readonly mesh: THREE.Mesh; readonly all: readonly Source[]; private readonly time: N = uniform(0); private readonly wind: N = uniform(new THREE.Vector2(.25, 0)); private readonly list: Float32Array; private readonly cards: THREE.InstancedInterleavedBuffer; private readonly geometry = new THREE.InstancedBufferGeometry(); private eye = new THREE.Vector3(1e6, 0, 0); private readonly look = new THREE.Vector3(); private readonly looked = new THREE.Vector3(); private readonly most: number;
  constructor(rows: Rows, private readonly phone: boolean, /** TSL: the light in the air at a place */ lit: (p: N) => N) {
    const d = (v: number | undefined): number => v! / 10, half = <T>(l: readonly T[]): readonly T[] => (phone ? l.filter((_, i) => i % 2 === 0) : l);
    this.all = [...rows.falls.flatMap(([x, y, z, long], i) => (['fall', 'mist', 'splash'] as const).map((kind): Source => ({ kind, at: [d(x), d(y) - (kind === 'fall' ? 0 : d(long)), d(z)], long: d(long), own: hash2(i, 1) }))), ...half(rows.sparks).map(([x, y, z], i): Source => ({ kind: 'spark', at: [d(x), d(y), d(z)], long: 6, own: hash2(i, 2) })), ...half(rows.smokes).map(([x, y, z, long, own]): Source => ({ kind: 'steam', at: [d(x), d(y), d(z)], long: d(long), own: own! / 100 })), ...half(rows.drips).map(([x, y, z, long], i): Source => ({ kind: 'drip', at: [d(x), d(y), d(z)], long: d(long), own: hash2(i, 3) }))];
    this.most = phone ? 220 : 620; this.list = new Float32Array(this.most * 8); this.cards = new THREE.InstancedInterleavedBuffer(this.list, 8); const g = this.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('starts', new THREE.InterleavedBufferAttribute(this.cards, 4, 0)); g.setAttribute('own', new THREE.InterleavedBufferAttribute(this.cards, 4, 4)); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, this.material(lit)); this.mesh.name = 'steam, drips and sparks'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  private material(lit: (p: N) => N): THREE.Material {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, fog: false }); m.name = 'steam, drips and sparks';
    const A: N = attribute('starts', 'vec4'), B: N = attribute('own', 'vec4'), told: N = varyingProperty('vec4', 'maTold'), light: N = varyingProperty('vec3', 'maLight'), kind: N = B.x, long: N = A.w, own: N = B.y, k: N = B.z, i: N = B.w.add(own.mul(91)), is = (n: number): N => step(kind.sub(n).abs(), .5), t: N = this.time;
    m.positionNode = Fn(() => {
      const to: N = cameraPosition.sub(A.xyz).toVar(), flat: N = normalize(vec3(to.x, 0, to.z).add(vec3(1e-4, 0, 0))).toVar(), right: N = vec3(flat.z, 0, flat.x.negate()).toVar(), up: N = vec3(0, 1, 0), q: N = positionGeometry, mid: N = A.xyz.toVar(), w: N = float(0).toVar(), h: N = float(0).toVar(), age: N = float(0).toVar(), much: N = float(0).toVar();
      // steam: soft cards that rise, widen and thin out, and lean with the wind
      const sa: N = fract(k.add(t.mul(own.mul(.05).add(.11)))), puffs: N = smoothstep(-.35, .5, sin(t.mul(.35).add(own.mul(40)))).mul(.75).add(.25), size: N = mix(.5, float(1.9).sub(step(1, own).mul(.65)), sa).mul(long.mul(.09).add(.55)), /* (a grating's keeps 0.4 m clear of the houses beside it) */ drift: N = float(1).sub(step(1, own).mul(.45)), sp: N = A.xyz.add(vec3(sin(sa.mul(5).add(i)).mul(sa.mul(.5).add(.06)).add((this.wind as N).x.mul(sa).mul(long).mul(.35)).mul(drift), sa.pow(1.15).mul(long).add(.12), sin(sa.mul(4).add(i.mul(1.7))).mul(sa.mul(.5).add(.06)).add((this.wind as N).y.mul(sa).mul(long).mul(.35)).mul(drift)));
      // a drip: one drop falls, as fast as drops do, and breaks where it lands
      const each: N = own.mul(1.7).add(.7), da: N = fract(t.div(each).add(own.mul(7)).add(k.mul(.37))), secs: N = da.mul(each), falls: N = secs.mul(secs).mul(4.9), lands: N = step(long, falls), after: N = secs.sub(long.div(4.9).sqrt()).max(0);
      // sparks: a burst now and then, each on its own arc
      const burst: N = t.mul(.23).add(own.mul(17)), on: N = step(fract(burst), .42), life: N = fract(t.mul(1.15).add(hash(i.mul(3.1)))), round: N = floorOf(t.mul(1.15).add(hash(i.mul(3.1)))), dice = (n: number): N => hash(i.mul(7.7).add(round.mul(3.3)).add(n)), sv: N = vec3(dice(1).sub(.5).mul(3.2), dice(2).mul(2.2), dice(3).sub(.5).mul(3.2)), ss: N = life.mul(.95), spot: N = A.xyz.add(sv.mul(ss)).sub(vec3(0, ss.mul(ss).mul(4.9), 0));
      mid.assign(mix(mid, sp, is(KIND.steam))); w.assign(mix(w, size, is(KIND.steam))); h.assign(mix(h, size.mul(1.25), is(KIND.steam))); age.assign(mix(age, sa, is(KIND.steam))); much.assign(mix(much, smoothstep(0, .06, sa).mul(smoothstep(1, .35, sa)).mul(puffs).mul(.33), is(KIND.steam)));
      const dist: N = length(to).toVar(), thin: N = dist.mul(.0011); mid.assign(mix(mid, A.xyz.sub(up.mul(falls.min(long))), is(KIND.drip))); w.assign(mix(w, mix(thin.max(.012), after.mul(1.6).add(.05), lands), is(KIND.drip))); h.assign(mix(h, mix(secs.mul(.16).add(.03), after.mul(1.1).add(.03), lands), is(KIND.drip))); much.assign(mix(much, mix(.55, smoothstep(.22, 0, after).mul(.5), lands), is(KIND.drip)));
      // a long fall of water: strands beside each other, wider and more torn the longer they have fallen; mist where it lands, and drops that leap up there
      const strand: N = B.w.mod(2), part: N = B.w.div(2).floor(), len: N = long.div(LENGTHS), deep: N = part.add(.5).sub(q.y).mul(len), wide: N = own.mul(.3).add(.5).add(deep.sqrt().mul(.11));
      mid.assign(mix(mid, A.xyz.sub(up.mul(part.add(.5).mul(len))).add(right.mul(strand.sub(.5).mul(wide).mul(.6))).add(flat.mul(strand.mul(.12))), is(KIND.fall))); w.assign(mix(w, wide.max(thin.mul(5)), is(KIND.fall))); h.assign(mix(h, len, is(KIND.fall))); much.assign(mix(much, 1, is(KIND.fall))); age.assign(mix(age, deep.div(4.9).sqrt(), is(KIND.fall)));
      const ma: N = fract(k.add(t.mul(.21))), msize: N = mix(1.3, 3.6, ma); mid.assign(mix(mid, A.xyz.add(vec3(sin(i.mul(2.3)).mul(ma).mul(1.6), ma.mul(1.5).add(.35), sin(i.mul(4.1)).mul(ma).mul(1.6))), is(KIND.mist))); w.assign(mix(w, msize, is(KIND.mist))); h.assign(mix(h, msize.mul(.62), is(KIND.mist))); age.assign(mix(age, ma, is(KIND.mist))); much.assign(mix(much, smoothstep(0, .15, ma).mul(smoothstep(1, .4, ma)).mul(.42), is(KIND.mist)));
      const pa: N = fract(t.mul(1.9).add(hash(i.mul(5.3)))), pr: N = floorOf(t.mul(1.9).add(hash(i.mul(5.3)))), leap = (n: number): N => hash(i.mul(11.3).add(pr.mul(2.7)).add(n)), ps: N = pa.mul(.52); mid.assign(mix(mid, A.xyz.add(vec3(leap(1).sub(.5).mul(3.4), leap(2).mul(1.6).add(1.6), leap(3).sub(.5).mul(3.4)).mul(ps)).sub(vec3(0, ps.mul(ps).mul(4.9), 0)), is(KIND.splash))); w.assign(mix(w, thin.max(.018), is(KIND.splash))); h.assign(mix(h, thin.max(.07), is(KIND.splash))); much.assign(mix(much, smoothstep(1, .6, pa).mul(.8), is(KIND.splash)));
      mid.assign(mix(mid, spot, is(KIND.spark))); w.assign(mix(w, thin.max(.016), is(KIND.spark))); h.assign(mix(h, ss.mul(.24).add(.05), is(KIND.spark))); much.assign(mix(much, on.mul(smoothstep(1, .5, life)), is(KIND.spark))); age.assign(mix(age, life, is(KIND.spark)));
      const near: N = mix(smoothstep(.5, 2, dist), 1, is(KIND.fall)); /* (steam from a grating in the street, `own` over 1, stands in the light of the shops, that the light by place knows nothing of) */ const shops: N = step(1, own); told.assign(vec4(kind, much.mul(near), age, mix(i, strand.mul(3.7).add(own.mul(91)), is(KIND.fall)))); const by: N = lit(mix(mid, mid.add(up.mul(q.y).mul(h)), is(KIND.fall))).mul(shops.mul(.6).add(1)).add(vec3(.05, .04, .028).mul(shops)).toVar(); /* (never brighter than a lamp's glow on a wall, whatever lamp is near) */ light.assign(by.mul(clamp(float(.42).div(by.x.max(by.y).max(by.z).max(.001)), 0, 1))); const there: N = step(.002, much); return mid.add(right.mul(q.x).mul(w).mul(there)).add(up.mul(q.y).mul(h).mul(there));
    })();
    const face: N = Fn(() => {
      const u: N = uv(), kd: N = told.x, a: N = told.y, age: N = told.z, id: N = told.w, on = (n: number): N => step(kd.sub(n).abs(), .5), noise = (p: N): N => (texture(weathering(), p) as N), from: N = u.sub(.5);
      // steam: wisps that wind and tear as they rise. (Reckoned, not read from the map of old paint: its sand cut the edge into grains, and what was left was a ball of cotton wool.) At the card's rim nothing is left of it
      const y: N = from.y, q: N = age.mul(5), wind: N = sin(y.mul(7).add(id.mul(2.1)).sub(q)).mul(.11).add(sin(y.mul(15).add(id.mul(4.7)).sub(q.mul(1.7))).mul(.045)), x: N = from.x.add(wind.mul(y.add(.75))).toVar(), a1: N = sin(x.mul(13).add(sin(y.mul(9).add(id.mul(1.3)).sub(q)).mul(1.5)).add(id.mul(5.1))).toVar(), b1: N = sin(y.mul(10).sub(q.mul(1.6)).add(sin(x.mul(11).add(id.mul(2.9))).mul(1.7)).add(id)).toVar();
      const thick: N = a1.mul(b1).mul(.36).add(sin(x.mul(27).add(b1.mul(1.9)).add(id.mul(7.3))).mul(sin(y.mul(19).sub(q.mul(2)).add(a1.mul(1.6)))).mul(.14)).add(.5), steam: N = smoothstep(1, .15, length(vec2(x.mul(1.25), y)).mul(2)).mul(smoothstep(1, .72, length(from).mul(2))).mul(smoothstep(.12, .95, thick));
      const drop: N = smoothstep(.5, 0, from.x.abs()).mul(smoothstep(.5, .2, from.y.abs()));
      // (read by how long it has fallen, not by how far: so it runs ever faster, and its strands draw out and break)
      const run: N = noise(vec2(u.x.mul(.34).add(id.mul(.37)), age.sub(t).mul(.33))).r.toVar(), fine: N = noise(vec2(u.x.mul(.8).add(id.mul(.61)).add(sin(age.mul(2)).mul(.02)), age.sub(t).mul(.8))).r, surge: N = noise(vec2(id.mul(.13), age.sub(t).mul(.21))).r, water: N = run.sub(.5).mul(2.2).add(fine.sub(.5).mul(2)).sub(surge.sub(.5).mul(.7)).add(.5).toVar();
      const torn2: N = mix(.32, .55, smoothstep(0, 2.6, age)), edge: N = smoothstep(.5, .2, from.x.abs().add(run.sub(.5).mul(.8))), fall: N = edge.mul(smoothstep(torn2, torn2.add(.28), water)).mul(smoothstep(0, .12, age)).mul(.75), glint: N = smoothstep(.7, 1, water);
      const spark: N = drop, much: N = a.mul(steam.mul(on(KIND.steam)).add(drop.mul(on(KIND.drip))).add(fall.mul(on(KIND.fall))).add(spark.mul(on(KIND.spark))).add(steam.mul(on(KIND.mist))).add(drop.mul(on(KIND.splash)))), hot: N = mix(vec3(9, 6.4, 3.2), vec3(6, 1.5, .25), age), hue: N = select(on(KIND.spark).greaterThan(.5), hot, light.mul(mix(vec3(1), vec3(1.5, 1.7, 1.9), step(.5, kd))).mul(mix(float(1), glint.mul(1.6).add(.75), on(KIND.fall))).add(vec3(.004, .005, .007)));
      return vec4(hue, clamp(much, 0, 1));
    })(); m.colorNode = face.xyz; m.opacityNode = face.w; return m;
  }
  /** once a picture */
  draw(t: number, camera: THREE.PerspectiveCamera, wind: { x: number; z: number }): void {
    const eye = camera.position; camera.getWorldDirection(this.look);
    this.time.value = t % 3600; (this.wind.value as THREE.Vector2).set(.12 + wind.x * .12, wind.z * .12); if (this.eye.distanceToSquared(eye) < 9 && this.looked.dot(this.look) > .97) return; this.eye.copy(eye); this.looked.copy(this.look);
    // (only what the lens can see before it is asked again: it may turn by 14 degrees until then)
    const wide = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)) + .28, least = wide > 1.5 ? -1 : Math.cos(wide), side = Math.sin(wide), sees = ({ at, long, kind }: Source): boolean => { const x = at[0] - eye.x, y = at[1] + (kind === 'steam' ? long / 2 : kind === 'fall' || kind === 'drip' ? -long / 2 : 0) - eye.y, z = at[2] - eye.z, d = Math.hypot(x, y, z), r = long / 2 + 4; return d < r || (x * this.look.x + y * this.look.y + z * this.look.z) > d * least - r * side; };
    const far = this.phone ? .6 : 1, seen = this.all.filter(sees).map((s) => ({ s, d: Math.hypot(s.at[0] - eye.x, Math.max(0, Math.abs(s.at[1] - eye.y) - (s.kind === 'fall' ? s.long : 0)), s.at[2] - eye.z) })).filter(({ s, d }) => d < REACH[s.kind] * far).sort((a, b) => b.d - a.d); let n = 0;
    // (the farthest first, for one shines through the other; and of too many the farthest are left out)
    let sum = 0; const keeps = seen.reverse().filter(({ s }) => (sum += CARDS[s.kind]) <= this.most).reverse(); for (const { s } of keeps) for (let k = 0; k < CARDS[s.kind]; k++) this.list.set([...s.at, s.long, KIND[s.kind], s.own, k / CARDS[s.kind], k], n++ * 8);
    this.geometry.instanceCount = n; this.mesh.visible = n > 0; this.cards.clearUpdateRanges(); this.cards.addUpdateRange(0, n * 8); this.cards.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
const floorOf = (v: N): N => v.floor();
