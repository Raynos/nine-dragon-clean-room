// Stand-ins round the neck, only so that a face is not judged on a bare bust. The real clothes are row L16h's.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';

const { abs, attribute, clamp, fract, mix, mx_noise_float, normalize, smoothstep, transformNormalToView, uv, vec3 } = t;

function sheet(across: number, along: number, at: (u: number, v: number) => THREE.Vector3): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), place: number[] = [], where: number[] = [], index: number[] = [];
  for (let i = 0; i <= along; i++) for (let j = 0; j <= across; j++) { const p = at(j / across, i / along); place.push(p.x, p.y, p.z); where.push(j / across, i / along); if (i && j) { const q = i * (across + 1) + j, o = q - across - 1; index.push(o - 1, q - 1, o, o, q - 1, q); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(where, 2)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
/** three waves that close on themselves after a whole turn */
const wave = (x: number, s: number): number => Math.sin(x + s) * .5 + Math.sin(x * 2 + s * 1.7) * .3 + Math.sin(x * 5 + s * 2.9) * .2;

/** woven threads, fuzz at the edge of sight */
function cloth(colour: [number, number, number], threads: [number, number], shine: number, figured = false): THREE.Material {
  const m = new THREE.MeshPhysicalNodeMaterial({ side: THREE.DoubleSide, roughness: .9, metalness: 0 }), p = uv().mul(vec3(threads[0], threads[1], 1).xy);
  const warp = abs(fract(p.x).sub(.5)).mul(2), weft = abs(fract(p.y).sub(.5)).mul(2), worn: N = mx_noise_float(uv().mul(vec3(14, 5, 1).xy)).mul(.5).add(.5);
  m.colorNode = vec3(...colour).mul(warp.mul(.35).add(weft.mul(.35)).oneMinus().mul(.75).add(.4)).mul(mix(.55, 1.25, worn));
  if (figured) { // brocade: leaves woven in a paler, shinier thread
    const q = uv().mul(vec3(16, 60, 1).xy), bend = mx_noise_float(q.mul(.45)).mul(2.2), leaf = smoothstep(.10, .16, abs(mx_noise_float(q.add(bend)))).oneMinus().mul(smoothstep(-.1, .1, mx_noise_float(q.mul(.8).add(7))));
    m.colorNode = (m.colorNode as N).mul(leaf.mul(.7).add(.85)); m.roughnessNode = leaf.mul(-.35).add(.85);
  }
  m.normalNode = normalize(transformNormalToView(attribute('normal', 'vec3').add(vec3(warp.sub(.5).mul(.25), weft.sub(.5).mul(.25), 0))));
  m.sheenNode = vec3(...colour).mul(shine); m.sheenRoughness = .5; m.specularIntensity = .2;
  m.aoNode = clamp(smoothstep(0, .25, uv().x).mul(smoothstep(1, .75, uv().x)).mul(.6).add(.4), 0, 1);
  return m;
}

/** three loose turns of scarf over a dark coat */
export function scarf(chin: number): THREE.Group {
  const g = new THREE.Group(), red = cloth([.030, .0085, .0115], [150, 900], .8), dark = cloth([.012, .013, .017], [260, 420], .8);
  for (const [k, r, tall, low, s] of [[0, .083, .046, -.043, 1], [1, .101, .052, -.063, 4], [2, .124, .056, -.090, 8], [3, .148, .060, -.120, 12]] as const) {
    const turn = sheet(54, 260, (u, v) => {
      const a = v * 2 * Math.PI, b = u * 2 * Math.PI, along = a + Math.sin(b) * .35;
      const fold = Math.abs(Math.sin(b * 2 + Math.sin(along * 2 + s) * 1.3 + s)) * .30 + Math.abs(Math.sin(b * 5 + Math.sin(along * 3 + s * 2) * 1.6)) * .13 + wave(a * 3, s) * .06;
      const fat = tall * (.62 + .10 * wave(a, s)) * (.72 + fold), dip = .016 * Math.cos(a - .5 + k * 1.1) + .008 * wave(a * 2, s * 3);
      return new THREE.Vector3(Math.sin(a) * (r + Math.cos(b) * fat * .55) * 1.08, chin + low + dip + Math.sin(b) * fat * .8, Math.cos(a) * (r + Math.cos(b) * fat * .55) - .058);
    });
    g.add(new THREE.Mesh(turn, red));
  }
  g.add(new THREE.Mesh(sheet(40, 120, (u, v) => {
    const a = v * 2 * Math.PI, wide = .10 + u * .20;
    return new THREE.Vector3(Math.sin(a) * wide * 1.35, chin - .085 - u ** 1.7 * .20 + .006 * wave(a * 5, 2 + u * 6), Math.cos(a) * wide * (.85 - .18 * u) - .06);
  }), dark));
  return g;
}

/** a high plum collar, open at the throat, and shoulders for the hair to lie on */
export function collar(chin: number): THREE.Group {
  const g = new THREE.Group(), plum = cloth([.060, .012, .046], [160, 420], 1.4, true), edge = new THREE.MeshStandardNodeMaterial({ color: 0x8f7d62, roughness: .38, metalness: .8 });
  const rim = (v: number): THREE.Vector3 => { const a = (v - .5) * 2 * Math.PI * .985 + Math.PI, open = Math.max(0, 1 - Math.abs(Math.abs(v - .5) - .5) * 14); return new THREE.Vector3(Math.sin(a) * .064, chin - .012 - open * .034, Math.cos(a) * .066 - .060 + open * .006); };
  g.add(new THREE.Mesh(sheet(14, 140, (u, v) => { const p = rim(v), out = 1 + u * .30; return new THREE.Vector3(p.x * out, p.y - u * .068, (p.z + .060) * out - .060); }), plum));
  // its inside, up to the neck: no street shows between the two
  g.add(new THREE.Mesh(sheet(8, 140, (u, v) => { const p = rim(v), r = 1 - u * .6; return new THREE.Vector3(p.x * r, p.y - .004 - u * .02, (p.z + .060) * r - .060); }), plum));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => rim(i / 59))), 160, .0021, 6), edge));
  const shoulders = new THREE.Mesh(sheet(40, 120, (u, v) => {
    const a = v * 2 * Math.PI, wide = .086 + u * .13;
    return new THREE.Vector3(Math.sin(a) * wide * (1 + u * .55), chin - .072 - u ** 1.8 * .15, Math.cos(a) * wide * (1 - .25 * u) - .062);
  }), plum);
  shoulders.name = 'shoulders'; g.add(shoulders);
  return g;
}
