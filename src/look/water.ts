// Lamps that lie in water as long broken bars, reckoned and not mirrored: neither a person nor a house is in it, so it costs one draw and no second
// picture. Three things a builder can take (all open in his shapes or look, none is on by itself):
//
//   things.push(puddles([[x, z, 1.4, .8, 20], ...], lamps, { y: FLOOR, phone }))        single puddles on a dry floor
//   things.push(stillWater(new THREE.CircleGeometry(...), lamps, { phone }))            a whole floor or basin of black water
//   const lying = lampsIn(lamps, { phone }); m.emissiveNode = lying.light(lean); mesh.onBeforeRender = lying.follow     water of his own, such as a river
//
// `lamps`: the district's own, as streetShapes and Set4 give them, or any with { at, colour, power, kind }. Signs count for more than their distance.
import * as THREE from 'three/webgpu';
import { Fn, Loop, attribute, cameraPosition, clamp, dot, exp, float, length, max, normalize, positionWorld, pow, reflect, sin, smoothstep, texture, time, uniformArray, vec2, vec3 } from 'three/tsl';
import { bakeNoise } from './noise';
import type { Lamp } from './parts/shape';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface WaterAsks { phone: boolean; /** where the lamps' own zero lies in the world */ zero?: { x: number; y: number; z: number }; /** how many lamps lie in it at a time; 32, on a phone 12 */ many?: number; /** how far a lamp's bar reaches (m), 60 */ reach?: number; /** how big a lamp looks in it: 1 on open water, less where he stands close beside one */ big?: number; /** lamps that swim or are carried: their `at` is read anew in every picture, and they count for more than those that stay */ moving?: readonly Lamp[] }
export interface Lying { /** TSL: what of the lamps is seen here in a water that leans by `lean` (x, z) */ light(lean: N): N; /** the mesh's onBeforeRender: picks the nearest lamps anew when the eye has gone a metre */ follow: THREE.Object3D['onBeforeRender'] }

export function lampsIn(lamps: readonly Lamp[], o: WaterAsks): Lying {
  const { x, y, z } = o.zero ?? { x: 0, y: 0, z: 0 }, many = o.many ?? (o.phone ? 12 : 32), reach = o.reach ?? 60, big = o.big ?? 1;
  // (a sign or a tank is worth twice the way: the water is there for their colours)
  const swims = new Set(o.moving), all = [...lamps, ...swims].map((l) => ({ l, x: l.at[0] + x, y: l.at[1] + y, z: l.at[2] + z, hue: l.colour, much: Math.sqrt(l.power / 10), size: (l.kind === 'sign' ? 0.21 : 0.1) * big, worth: swims.has(l) ? 9 : l.kind === 'sign' ? 4 : 1, off: 0 }));
  const places = Array.from({ length: many }, () => new THREE.Vector4(0, -999, 0, 0)), tints = Array.from({ length: many }, () => new THREE.Vector4()), was = new THREE.Vector3(0, 1e6, 0), eye = new THREE.Vector3(), at: N = uniformArray(places), hue: N = uniformArray(tints);
  /** where a lamp that moves was when the nearest were picked */ const picked = new Map<object, THREE.Vector3>();
  return {
    light: (lean) => Fn(() => {
      const p: N = positionWorld, v: N = normalize((cameraPosition as N).sub(p)).toVar(), near: N = smoothstep(45, 8, length((cameraPosition as N).sub(p)));
      // (the swell tips the picture up and down far more than it pushes it aside: that draws each lamp out toward him into bars, 4 to 7 m of them, and keeps it narrow)
      const ray: N = normalize(reflect(v.negate(), normalize(vec3(lean.x, 1, lean.y)))).toVar(), sum: N = vec3(0, 0, 0).toVar(), ahead: N = v.xz.negate().div(max(length(v.xz), 0.05)), across: N = vec2(ahead.y.negate(), ahead.x), push: N = dot(lean, across).mul(0.22), wide: N = float(0.03).sub(near.mul(0.014));
      (Loop as N)(many, ({ i }: { i: N }) => {
        const to: N = at.element(i).xyz.sub(p).toVar(), far: N = max(length(to), 0.4).toVar(), size: N = at.element(i).w.div(far), flatly: N = max(length(to.xz), 0.05), a: N = dot(to.xz, across).div(flatly).sub(push), u: N = ray.y.sub(to.y.div(far)), q: N = a.div(wide.add(size)), d: N = u.div(size.mul(1.6).add(0.085));
        sum.addAssign(hue.element(i).xyz.mul(exp(q.mul(q).add(d.mul(d)).negate()).add(exp(q.abs().mul(-0.6).sub(u.mul(u).mul(30))).mul(0.05))).mul(smoothstep(0, 0.2, dot(to.xz, ahead).div(flatly))).mul(smoothstep(reach, reach * 0.4, far)));
      });
      return sum.mul(pow(float(1).sub(clamp(v.y, 0, 1)), 3).mul(1.9).add(0.22));
    })(),
    // (the last of them fade out by themselves at the end of their reach)
    follow: (_r, _s, camera) => {
      if (swims.size) for (const [i, a] of all.entries()) if (swims.has(a.l)) { a.x = a.l.at[0] + x; a.y = a.l.at[1] + y; a.z = a.l.at[2] + z; places[i]?.set(a.x, a.y, a.z, a.size); if ((picked.get(a.l)?.distanceToSquared(a) ?? 1e9) > 16) { picked.set(a.l, new THREE.Vector3(a.x, a.y, a.z)); was.set(0, 1e6, 0); } }
      eye.setFromMatrixPosition(camera.matrixWorld); if (eye.distanceToSquared(was) < 1) return; was.copy(eye); for (const l of all) l.off = ((l.x - eye.x) ** 2 + (l.y - eye.y) ** 2 + (l.z - eye.z) ** 2) / l.worth; all.sort((a, b) => a.off - b.off);
      for (const [i, q] of places.entries()) { const l = all[i]; if (l) { q.set(l.x, l.y, l.z, l.size); tints[i]!.set(l.hue[0] * l.much, l.hue[1] * l.much, l.hue[2] * l.much, 0); } }
    },
  };
}

/** the way a swell runs (x, z), its length (m), its pace and its height: the four of mirror.ts, so that it is the same water */
const SWELLS = [[0.8, 0.6, 1.9, 0.9, 1], [-0.5, 0.86, 1.1, 1.3, 0.7], [0.96, -0.28, 0.53, 1.9, 0.45], [-0.2, -0.98, 0.31, 2.6, 0.3]] as const;
/** TSL: how far a water leans here (x, z) by its swells; the small ones are smoothed away before they glitter far off. `calm`: 1 is a hall's, .2 a puddle's */
export function swell(calm = 1): N {
  const p: N = positionWorld, near: N = smoothstep(45, 8, length((cameraPosition as N).sub(p))); let lean: N = vec2(0, 0);
  for (const [i, [x, z, long, pace, high]] of SWELLS.entries()) { const w: N = dot(p.xz, vec2(x, z)).div(long).mul(6.283).add((time as N).mul(pace)).add(sin(p.x.mul(0.31 / long).add(p.z.mul(0.23))).mul(2)); lean = lean.add(vec2(x, z).mul(sin(w).mul(high * 0.045 * calm)).mul(i < 2 ? near.mul(0.6).add(0.4) : near)); }
  return lean;
}
const flatness = (): N => pow(float(1).sub(clamp(normalize((cameraPosition as N).sub(positionWorld)).y, 0, 1)), 3);

/** black water over a whole floor or basin. No light falls on it: lit like a wall it went pale all over, under a hundred lamps at once */
export function stillWater(g: THREE.BufferGeometry, lamps: readonly Lamp[], o: WaterAsks): THREE.Mesh {
  const lying = lampsIn(lamps, o), lean = swell().toVar(), m = new THREE.MeshBasicNodeMaterial({ fog: false });
  // (steep from above one sees into dark green water, flat along it everything lies in it)
  m.colorNode = vec3(0.0016, 0.0042, 0.005).add(vec3(0.004, 0.0105, 0.0125).mul(flatness()).mul(lean.x.add(lean.y).mul(5).add(1))).add(lying.light(lean));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'still water'; mesh.onBeforeRender = lying.follow; return mesh;
}

/** x, z, half its length and half its width (m), and its turn (degrees) */
export type Puddle = readonly [x: number, z: number, long: number, wide: number, turn: number];
/** Puddles on a dry floor at height `y`: two triangles each, one draw. Their edges are ragged; the sky lies in them dimly, the lamps as bars */
export function puddles(list: readonly Puddle[], lamps: readonly Lamp[], o: WaterAsks & { y: number }): THREE.Mesh {
  const p: number[] = [], n: number[] = [], own: number[] = [], index: number[] = [];
  for (const [x, z, long, wide, turn] of list) { const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = p.length / 3; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) { const i = u * long * 1.3, j = v * wide * 1.3; p.push(x + i * c + j * s, o.y + 0.012, z - i * s + j * c); n.push(0, 1, 0); own.push(u * 1.3, v * 1.3); } index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 2)); g.setIndex(index);
  const lying = lampsIn(lamps, { many: o.phone ? 8 : 16, reach: 40, big: 0.4, ...o }), noise = bakeNoise(), P: N = positionWorld, wave: N = texture(noise, P.xz.mul(0.21)).r.sub(0.5).mul(0.9).add(texture(noise, P.xz.mul(1.3)).g.sub(0.5).mul(0.22)), edge: N = smoothstep(1, 0.86, length(attribute('own', 'vec2') as N).add(wave)), flat: N = flatness();
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  // (a lamp two metres over a puddle would fill all of it with milk: what is bright is pressed together, and no lamp lights the water itself, only the picture in it)
  const seen: N = lying.light(swell(0.35)).mul(0.3).toVar(); m.colorNode = seen.div(max(seen.r, max(seen.g, seen.b)).mul(3.6).add(1)).mul(flat.mul(0.45).add(0.3)).add(vec3(0.006, 0.0075, 0.01)).add(vec3(0.03, 0.033, 0.055).mul(flat)); m.opacityNode = edge.mul(flat.mul(0.35).add(0.6));
  const mesh = new THREE.Mesh(g, m); mesh.name = 'puddles'; mesh.renderOrder = 2; mesh.onBeforeRender = lying.follow; return mesh;
}
