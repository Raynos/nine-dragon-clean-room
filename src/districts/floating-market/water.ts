// The market's water: green where a lamp hangs low over it, and under every lamp its long trail, shaken into strokes by ripples. One draw, and nothing of the city lies in it but the lamps.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, clamp, float, length, normalize, positionWorld, pow, smoothstep, texture, time, vec2, vec3 } from 'three/tsl';
import { bakeNoise } from '../../look/noise';
import type { Lamp } from '../../look/parts/shape';
import { lampsIn, swell } from '../../look/water';
import { BASIN, CANAL, WATER } from './where';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/** m between two points of the sheet: at each it is known how much light falls into the water there */ const CELL = .6;
/** the canal and the basin, one sheet of two pieces, with the lamps' light in it */
function sheet(lamps: readonly Lamp[]): THREE.BufferGeometry {
  const at: number[] = [], lit: number[] = [], index: number[] = [];
  for (const { x0, x1, z0, z1 } of [CANAL, BASIN]) { const n = Math.ceil((x1 - x0) / CELL), m = Math.ceil((z1 - z0) / CELL), first = at.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / m; let sum = 0; for (const { at: [a, b, c], power } of lamps) { const d = (a - x) ** 2 + (b - WATER) ** 2 + (c - z) ** 2; if (d < 60) sum += power / (d + .8); } at.push(x, WATER, z); lit.push(sum); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('lit', new THREE.Float32BufferAttribute(lit, 1)); g.setIndex(index); return g;
}
/** `lamps`: every one that hangs near it, each paper lantern by itself */
export function water(lamps: readonly Lamp[], phone: boolean): THREE.Mesh {
  const seen = lampsIn(lamps, { phone, big: 1.15, many: phone ? 16 : 44, reach: 34 }), noise = bakeNoise(), p: N = (positionWorld as N).xz, t: N = time, to: N = (cameraPosition as N).sub(positionWorld), far: N = length(to), flat: N = pow(float(1).sub(clamp(normalize(to).y, 0, 1)), 3);
  const a: N = texture(noise, p.mul(.31).add(vec2(t.mul(.012), t.mul(.008)))).r, b: N = texture(noise, p.mul(.83).sub(vec2(t.mul(.014), t.mul(-.02)))).r, near: N = smoothstep(45, 12, far);
  const lean: N = swell(1.25).add(vec2(a.sub(.5), b.sub(.5)).mul(near.mul(.09))).toVar(), stroke: N = smoothstep(.42, .6, a.mul(.5).add(b.mul(.5))).mul(1.5).add(.25).mul(near).add(float(1).sub(near).mul(.8)), lit: N = attribute('lit', 'float');
  // (the water itself: a deep green, brighter where light falls into it, and paler seen flat along it, where the evening lies in it)
  const own: N = vec3(.0016, .0085, .0095).mul(b.mul(1.3).add(.45)).add(vec3(.0032, .0165, .0155).mul(lit.mul(.085).min(1.6)).mul(a.mul(1.2).add(.5))).add(vec3(.004, .013, .0165).mul(flat).mul(lean.x.add(lean.y).mul(5).add(1)));
  const m = new THREE.MeshBasicNodeMaterial({ fog: false }); m.colorNode = own.add(seen.light(lean).mul(stroke)); const mesh = new THREE.Mesh(sheet(lamps), m); mesh.name = 'market water'; mesh.onBeforeRender = seen.follow; return mesh;
}
