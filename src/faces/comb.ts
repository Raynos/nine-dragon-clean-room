// Zhen's silver comb: a long bent leaf with a scroll cut into it, holding the hair at her left.
import * as THREE from 'three/webgpu';
import { t } from './tsl';

const { abs, attribute, atan, clamp, cos, float, length, mix, mx_noise_float, normalize, positionGeometry, sin, smoothstep, transformNormalToView, uv, vec2, vec3 } = t;

export function comb(): THREE.Group {
  const g = new THREE.Group(), along = 64, across = 14, place: number[] = [], where: number[] = [], index: number[] = [];
  for (const back of [0, 1]) for (let i = 0; i <= along; i++) for (let j = 0; j <= across; j++) {
    const v = i / along, u = j / across * 2 - 1, bend = (v - .5) * 1.75;
    const wide = .0125 * Math.sin(Math.PI * Math.min(1, v * .93 + .05)) ** .75 * (.65 + .6 * v), r = .043 + u * wide;
    // a crescent in its own plane, bulging outward, its rim turned up
    place.push(Math.cos(bend) * r - .043, -Math.sin(bend) * r, -.017 * (2 * v - 1) ** 2 + (back ? -.0016 : .0042 * (1 - u * u) + .0011 * Math.max(0, Math.abs(u) * 6 - 5))); where.push(j / across, v);
    if (i && j) { const q = back * (along + 1) * (across + 1) + i * (across + 1) + j, o = q - across - 1; if (back) index.push(o - 1, o, q - 1, o, q, q - 1); else index.push(o - 1, q - 1, o, o, q - 1, q); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(where, 2)); geo.setIndex(index); geo.computeVertexNormals();
  const m = new THREE.MeshPhysicalNodeMaterial({ metalness: .9, side: THREE.DoubleSide, name: 'head: comb' }), p = uv();
  // four scrolls down the leaf, each a spiral groove; dirt stays in the cuts
  const q = vec2(p.x.sub(.5).mul(1.1), p.y.mul(5).fract().sub(.5)), turn = atan(q.y, q.x), wave = length(q).mul(30).sub(turn.mul(2)), inside = smoothstep(.40, .33, abs(p.x.sub(.5))).mul(smoothstep(.02, .07, p.y)).mul(smoothstep(.98, .9, p.y));
  const cut = smoothstep(.15, .85, sin(wave)).mul(inside), lean = cos(wave).mul(inside);
  const old = mx_noise_float(positionGeometry.mul(260)).mul(.5).add(.5);
  m.colorNode = mix(vec3(.60, .54, .47), vec3(.10, .075, .06), clamp(float(1).sub(cut).mul(inside).mul(.85).add(old.mul(.22)), 0, 1));
  m.roughnessNode = clamp(old.mul(.25).add(.28), .1, 1);
  m.normalNode = normalize(transformNormalToView(attribute('normal', 'vec3').add(vec3(q.x, q.y.negate(), 0).normalize().mul(lean).mul(.55))));
  const leaf = new THREE.Mesh(geo, m); g.add(leaf);
  g.position.set(.082, .055, -.048); g.rotation.set(-.10, .95, -.16); g.scale.setScalar(1.3);
  return g;
}
