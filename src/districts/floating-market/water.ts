// The market's water: green where a lamp hangs low over it, and under every lamp its long trail toward him, shaken into strokes by ripples. One draw, and nothing of the city lies in it but the lamps.
// (src/look/water.ts reckons the true mirror picture: seen from a man's height it lay under the boats, and the open water between was empty. Here each trail runs from under its lamp to near his feet.)
import * as THREE from 'three/webgpu';
import { Fn, Loop, attribute, cameraPosition, clamp, dot, exp, float, length, max, mix, normalize, positionWorld, pow, smoothstep, texture, time, uniformArray, vec2, vec3 } from 'three/tsl';
import { bakeNoise } from '../../look/noise';
import { swell } from '../../look/water';
import { BASIN, CANAL, WATER } from './where';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Lying { at: readonly [number, number, number]; colour: readonly [number, number, number]; power: number; /** it goes about on a boat: its `at` is read anew in every picture */ swims?: true }
/** m between two points of the sheet: at each it is known how much light falls into the water there */ const CELL = .6;
/** the canal and the basin, one sheet of two pieces, with the lamps' light in it */
function sheet(lamps: readonly Lying[]): THREE.BufferGeometry {
  const still = lamps.filter((l) => !l.swims);
  const at: number[] = [], lit: number[] = [], index: number[] = [];
  for (const { x0, x1, z0, z1 } of [CANAL, BASIN]) { const n = Math.ceil((x1 - x0) / CELL), m = Math.ceil((z1 - z0) / CELL), first = at.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / m; let sum = 0; for (const { at: [a, b, c], power } of still) { const d = (a - x) ** 2 + (b - WATER) ** 2 + (c - z) ** 2; if (d < 60) sum += power / (d + .8); } at.push(x, WATER, z); lit.push(sum); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('lit', new THREE.Float32BufferAttribute(lit, 1)); g.setIndex(index); return g;
}
/** `lamps`: every one that hangs near it, each paper lantern by itself */
export function water(lamps: readonly Lying[], phone: boolean): THREE.Mesh {
  const many = phone ? 18 : 48, noise = bakeNoise(), world: N = positionWorld, p: N = world.xz, t: N = time, to: N = (cameraPosition as N).sub(world), far: N = length(to), flat: N = pow(float(1).sub(clamp(normalize(to).y, 0, 1)), 3);
  const places = Array.from({ length: many }, () => new THREE.Vector4(0, -999, 0, 0)), tints = Array.from({ length: many }, () => new THREE.Vector4()), at: N = uniformArray(places), hue: N = uniformArray(tints);
  const a: N = texture(noise, p.mul(.31).add(vec2(t.mul(.012), t.mul(.008)))).r, b: N = texture(noise, p.mul(.83).sub(vec2(t.mul(.014), t.mul(-.02)))).r, near: N = smoothstep(45, 12, far);
  const lean: N = swell(1.25).add(vec2(a.sub(.5), b.sub(.5)).mul(near.mul(.09))).toVar(), /* (close by the ripples are finer: the wide ones made blots of the trails) */ close: N = smoothstep(20, 7, far), c: N = texture(noise, p.mul(vec2(1.9, 1.7)).add(vec2(t.mul(.03), t.mul(-.024)))).r, d: N = texture(noise, p.mul(vec2(3.7, 4.1)).sub(vec2(t.mul(.05), t.mul(-.04)))).r;
  const rough: N = mix(a.mul(.42).add(b.mul(.58)), b.mul(.26).add(c.mul(.46)).add(d.mul(.28)), close), stroke: N = mix(smoothstep(.3, .7, rough).mul(1.25).add(.2), smoothstep(.33, .68, rough).mul(1.05).add(.22), close).mul(near).add(float(1).sub(near).mul(.8)), lit: N = attribute('lit', 'float');
  const trails: N = Fn(() => {
    const sum: N = vec3(0, 0, 0).toVar(), eye: N = (cameraPosition as N).xz, high: N = max((cameraPosition as N).y.sub(WATER), .3), shake: N = lean.x.mul(1.8).add(b.sub(.5).mul(.22)).add(d.sub(.5).mul(close).mul(.2)).toVar(), long: N = mix(float(.2), float(.62), flat);
    (Loop as N)(many, ({ i }: { i: N }) => {
      // `f`: 0 under the lamp, 1 under the lens; the mirror's own point is `m`, and from it the trail runs on toward him
      const l: N = at.element(i), way: N = eye.sub(l.xz).toVar(), whole: N = max(length(way), .5).toVar(), along: N = way.div(whole), q: N = p.sub(l.xz), f: N = dot(q, along).div(whole).toVar(), m: N = l.y.div(l.y.add(high)), side: N = q.x.mul(along.y).sub(q.y.mul(along.x)).add(shake);
      const wide: N = float(.15).add(far.mul(.0095)), u: N = side.div(wide), v: N = f.sub(m), run: N = v.div(mix(float(.13), long, smoothstep(-.02, .02, v)));
      sum.addAssign(hue.element(i).xyz.mul(exp(u.mul(u).add(run.mul(run)).negate()).add(exp(u.abs().mul(-.55).sub(run.mul(run).mul(1.4))).mul(.09))).mul(l.w).div(whole.mul(.035).add(1)).mul(smoothstep(-.04, .03, f)));
    });
    // (where several run into one another they stay golden, not white)
    return sum.div(max(max(sum.x, sum.y), sum.z).mul(.5).add(1));
  })();
  // (the water itself: a deep green, brighter where light falls into it, and paler seen flat along it, where the evening lies in it)
  const own: N = vec3(.0016, .0085, .0095).mul(b.mul(1.3).add(.45)).add(vec3(.0032, .0165, .0155).mul(lit.mul(.085).min(1.6)).mul(a.mul(1.2).add(.5))).add(vec3(.004, .013, .0165).mul(flat).mul(lean.x.add(lean.y).mul(5).add(1)));
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = own.add(trails.mul(stroke).mul(.8)); const mesh = new THREE.Mesh(sheet(lamps), m); mesh.name = 'market water';
  // the nearest lamps before the lens, picked anew when it has gone a metre or turned a little
  const all = lamps.map((l) => ({ l, off: 0 })), was = new THREE.Vector3(0, 1e6, 0), eye = new THREE.Vector3(), looks = new THREE.Vector3(), looked = new THREE.Vector3();
  mesh.onBeforeRender = (_r, _s, camera) => {
    for (const [i, { l }] of all.entries()) if (l.swims) places[i]?.set(l.at[0], l.at[1] - WATER, l.at[2], Math.sqrt(l.power / 10));
    eye.setFromMatrixPosition(camera.matrixWorld); looks.setFromMatrixColumn(camera.matrixWorld, 2); if (eye.distanceToSquared(was) < 1 && looks.dot(looked) > .985) return; was.copy(eye); looked.copy(looks);
    for (const q of all) { const x = q.l.at[0] - eye.x, z = q.l.at[2] - eye.z; q.off = x * x + z * z + (x * looks.x + z * looks.z > 2 ? 1e4 : 0); } all.sort((q, r) => q.off - r.off);
    for (const [i, q] of places.entries()) { const l = all[i]?.l; if (l) { q.set(l.at[0], l.at[1] - WATER, l.at[2], Math.sqrt(l.power / 10)); tints[i]!.set(l.colour[0], l.colour[1], l.colour[2], 0); } }
  };
  return mesh;
}
