// A still pool that shows who has moved: water a finger deep in which a step makes a ring, and nothing else stirs. Reckoned and not mirrored: the sky lies in it, and
// the lamps if there are any (water.ts), so it is one draw and no second picture of the scene.
//
//   const pool = ringWater({ x, z, wide: 10, deep: 10, turn: 100.2, y: 422, lamps, phone });  things.push(pool.mesh);
//   pool.ring(x, z, 1)      a foot has moved there: 1 is a step one is to see, .3 somebody who only stands
//   pool.draw(dt)           once a picture
//   pool.sky(low, high, away, bearing, glow)   what lies in it: the sky's colour at its edge towards the sun, overhead, at its edge on the far side from the sun, and where the sun is
//                                        (degrees: 0 north, -z; 90 east, +x); `glow`: the streak of light under it, narrow far out and broad near by. Linear. Without a bearing it is
//                                        the same all round
import * as THREE from 'three/webgpu';
import { Fn, Loop, cameraPosition, clamp, exp, float, length, max, mix, normalize, positionWorld, pow, reflect, sin, smoothstep, uniform, uniformArray, vec2, vec3 } from 'three/tsl';
import type { Lamp } from './parts/shape';
import { lampsIn, swell } from './water';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface PoolAsks { /** its middle, its sides (m), its turn (degrees, as Shape.at turns) and how high the water lies */ x: number; z: number; wide: number; deep: number; turn?: number; y: number; lamps?: readonly Lamp[]; phone: boolean; /** where the lamps' own zero lies */ zero?: { x: number; y: number; z: number } }
export const RINGS = { /** so many at a time */ many: 8, /** a ring runs so fast (m/s), is seen so long (s), and is so wide (m) */ pace: 2.6, lasts: 2.4, wide: 0.24 } as const;
export interface Pool { readonly mesh: THREE.Mesh; ring(x: number, z: number, strength?: number): void; draw(dt: number): void; sky(low: Colour, high: Colour, away?: Colour, bearing?: number, glow?: Colour): void }
export type Colour = THREE.ColorRepresentation | readonly [number, number, number];
/** m: how far such a ring has run by `age` (s). For whoever has to know when it reaches him */
export const ringAt = (age: number): number => age * RINGS.pace;

export function ringWater(o: PoolAsks): Pool {
  const { many, pace, lasts, wide } = RINGS, rings = Array.from({ length: many }, () => new THREE.Vector4(0, 0, -99, 0)), at: N = uniformArray(rings), now: N = uniform(0), low = uniform(new THREE.Color(0.5, 0.3, 0.2)), high = uniform(new THREE.Color(0.1, 0.16, 0.26)), away = uniform(new THREE.Color(0.5, 0.3, 0.2)), sun: N = uniform(new THREE.Vector2(0, 0)), glow = uniform(new THREE.Color(0, 0, 0)); let t = 0, next = 0;
  const lying = o.lamps?.length ? lampsIn(o.lamps, { phone: o.phone, zero: o.zero }) : null, m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.name = 'ring water';
  m.colorNode = Fn(() => {
    const p: N = positionWorld, v: N = normalize((cameraPosition as N).sub(p)).toVar(), lean: N = swell(0.12).toVar(), crest: N = float(0).toVar();
    (Loop as N)(many, ({ i }: { i: N }) => {
      const r: N = at.element(i), age: N = max(now.sub(r.z), 0).toVar(), to: N = p.xz.sub(r.xy).toVar(), d: N = max(length(to), 0.02).toVar(), w: N = d.sub(age.mul(pace)).div(wide).toVar();
      // (two crests, one behind the other, that grow weaker as they run)
      const much: N = r.w.mul(exp(w.add(0.6).mul(w.add(0.6)).mul(-0.35))).mul(smoothstep(lasts, lasts * 0.35, age)).div(d.mul(0.22).add(1)), wave: N = sin(w.mul(2.6)).mul(much);
      lean.addAssign(to.div(d).mul(wave).mul(0.42)); crest.addAssign(max(wave, 0));
    });
    const ray: N = normalize(reflect(v.negate(), normalize(vec3(lean.x, 1, lean.y)))), flat: N = pow(float(1).sub(clamp(v.y, 0, 1)), 2).toVar(), side: N = smoothstep(-0.75, 0.8, ray.xz.div(max(length(ray.xz), 0.05)).dot(sun)),
      // (no water is a plate: long soft patches that hardly move lift and lower the edge between the two)
      soft: N = sin(p.x.mul(0.83).add(p.z.mul(0.37)).add(now.mul(0.11))).mul(sin(p.z.mul(1.13).sub(p.x.mul(0.29)).sub(now.mul(0.083)))).mul(0.055), plain: N = mix(mix(away, low, side), high, smoothstep(0.02, 0.78, ray.y.add(soft))).mul(soft.mul(1.6).add(1)),
      // the streak: where the mirrored ray goes the sun's way. The steeper one looks down, the more ripples find the sun, so it grows broad towards him; and it is broken across into short bars
      towards: N = clamp(ray.xz.div(max(length(ray.xz), 0.05)).dot(sun), 0, 1), bars: N = sin(p.x.mul(sun.x).add(p.z.mul(sun.y)).mul(9).add(sin(p.x.mul(2.3).sub(p.z.mul(1.7)).add(now.mul(0.21))).mul(2.2)).add(now.mul(0.5))).mul(0.5).add(0.5),
      streak: N = pow(towards, mix(float(420), float(46), smoothstep(0.03, 0.5, v.y))).mul(mix(float(1), bars.mul(0.85).add(0.15), smoothstep(0.04, 0.3, v.y))).mul(smoothstep(0.75, 0.1, ray.y)).mul(soft.mul(5).add(1)), sky: N = plain.add(glow.mul(streak));
    // (steep from above one sees the dark stone under it, flat along it only the sky)
    const c: N = vec3(0.012, 0.018, 0.02).mul(float(1).sub(flat)).add(sky.mul(flat.mul(0.82).add(0.16))).add(sky.mul(clamp(crest, 0, 1.2)).mul(0.55)); return lying ? c.add(lying.light(vec2(lean.x, lean.y))) : c;
  })();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.wide, o.deep).rotateX(-Math.PI / 2), m); mesh.position.set(o.x, o.y, o.z); mesh.rotation.y = ((o.turn ?? 0) * Math.PI) / 180; mesh.name = 'ring water'; if (lying) mesh.onBeforeRender = lying.follow;
  const set = (u: { value: THREE.Color }, c: Colour): void => { if (Array.isArray(c)) u.value.setRGB(c[0], c[1], c[2]); else u.value.set(c as THREE.ColorRepresentation); };
  return {
    mesh, ring: (x, z, strength = 1) => { rings[next]!.set(x, z, t, strength); next = (next + 1) % many; }, draw: (dt) => { t += dt; now.value = t; },
    sky: (a, b, c = a, bearing, d = [0, 0, 0]) => { const u = (q: unknown): { value: THREE.Color } => q as { value: THREE.Color }; set(u(low), a); set(u(high), b); set(u(away), c); set(u(glow), d); if (bearing === undefined) sun.value.set(0, 0); else { const r = (bearing * Math.PI) / 180; sun.value.set(Math.sin(r), -Math.cos(r)); } },
  };
}
