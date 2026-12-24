// The light that falls down the round tower's well: from the open crown at 188 m past all the galleries to the scrap yard, one broad shaft and two narrow ones beside it, with dust that sinks through them.
// One draw for all three; only the page draws it (look.ts).
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, float, max, mix, sin, smoothstep, time, vec2, vec3 } from 'three/tsl';
import { TOWER } from '../tower-rail';

/** a shaft: from the tower's middle to its middle above (x, z), and below, its half width there and there, how strong */
const SHAFTS: readonly (readonly [above: readonly [number, number], below: readonly [number, number], r0: number, r1: number, much: number])[] = [[[4.5, -3], [-3.5, 2.5], 7.5, 11, 1], [[-7, -5], [-11, -1.5], 2.2, 3.4, 1.3], [[9, 6.5], [4, 11], 1.6, 2.7, 1.4]];
const ROUND = 28, DOWN = 10, HIGH = 188, LOW = 83;

export function light(): THREE.Mesh {
  const at: number[] = [], out: number[] = [], way: number[] = [], idx: number[] = [];
  for (const [k, [[ax, az], [bx, bz], r0, r1, much]] of SHAFTS.entries()) {
    const first = at.length / 3;
    for (let j = 0; j <= DOWN; j++) for (let i = 0; i <= ROUND; i++) { const q = j / DOWN, a = i / ROUND * Math.PI * 2, r = r0 + (r1 - r0) * q; at.push(TOWER.x + ax + (bx - ax) * q + Math.sin(a) * r, HIGH + (LOW - HIGH) * q, TOWER.z + az + (bz - az) * q + Math.cos(a) * r); out.push(Math.sin(a), Math.cos(a)); way.push(q, much, k); }
    for (let j = 0; j < DOWN; j++) for (let i = 0; i < ROUND; i++) { const a = first + j * (ROUND + 1) + i, b = a + ROUND + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('outward', new THREE.Float32BufferAttribute(out, 2)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3)); g.setIndex(idx);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), p = attribute<'vec3'>('position', 'vec3'), n = attribute<'vec2'>('outward', 'vec2'), w = attribute<'vec3'>('way', 'vec3');
  // (soft at its rim: where one looks along its wall there is little of it to look through)
  const off = cameraPosition.sub(p), far = max(vec2(off.x, off.z).length(), .5), face = n.x.mul(off.x).add(n.y.mul(off.z)).div(far).abs(), soft = face.mul(face).mul(face);
  // it comes in at the crown, and is used up on its way down; and whoever has it right before his eyes sees the less of it
  const down = smoothstep(0, .07, w.x).mul(mix(float(1), float(.16), smoothstep(.1, 1, w.x))), near = smoothstep(1.5, 9, off.length());
  const dust = sin(p.y.mul(.55).add(time.mul(.32)).add(sin(p.x.mul(.7).add(p.z.mul(.5)).add(time.mul(.11))).mul(1.9)).add(w.z.mul(2.1))).mul(.5).add(.5);
  m.colorNode = mix(vec3(.62, .66, .86), vec3(.9, .68, .46), smoothstep(.35, 1, w.x)).mul(soft).mul(down).mul(near).mul(mix(float(.72), float(1), dust)).mul(w.y).mul(.085);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 3; mesh.name = 'light down the round tower'; return mesh;
}
