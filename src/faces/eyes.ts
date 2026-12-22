// Eyes. One ball with a raised cornea; the iris lies behind it and is seen through it, bent, so it turns with depth.
// The lids shade the ball, the corners are pink, and a thread of tears along the lower lid catches the light.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { HeadFile } from './file';

const { abs, atan, cameraPosition, clamp, dot, float, length, max, mix, modelWorldMatrixInverse, mx_noise_float, normalize, positionLocal, positionViewDirection, reflect, sin, smoothstep, sqrt, transformNormalToView, uniform, vec3, vec4 } = t;

/** the ring of the iris (m) */
const IRIS = .0059;

/** how finely a thing is cut: close up, at play size, or on a figure seen whole */
export type Size = 'close' | 'play' | 'far';

function ball(radius: number, size: Size): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), place: number[] = [], index: number[] = [], round = { close: 32, play: 14, far: 9 }[size], deep = { close: 15, play: 8, far: 5 }[size], edge = Math.asin(IRIS / radius);
  for (let i = 0; i <= deep; i++) {
    const s = i / deep, a = (s * s * .4 + s * .6) * Math.PI * .58;
    const x = a < edge ? 1 - (a / edge) ** 2 : 0, r = radius + .0006 * x * x * (3 - 2 * x);
    for (let j = 0; j <= round; j++) { const b = j / round * 2 * Math.PI; place.push(r * Math.sin(a) * Math.cos(b), r * Math.sin(a) * Math.sin(b), r * Math.cos(a)); }
  }
  for (let i = 0; i < deep; i++) for (let j = 0; j < round; j++) { const a = i * (round + 1) + j, b = a + round + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** height of a lid's edge over the ball as a curve in x: a + b x + c x² (m) */
function curve(points: [number, number, number][], centre: [number, number, number]): THREE.Vector3 {
  const s = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
  for (const p of points) {
    const x = (p[0] - centre[0]) / 1000, y = (p[1] - centre[1]) / 1000, v = [1, x * 100, x * x * 1e4];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) s[i][j] += v[i] * v[j]; s[i][3] += v[i] * y; }
  }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = s[k][i] / s[i][i]; for (let j = i; j < 4; j++) s[k][j] -= f * s[i][j]; }
  return new THREE.Vector3(s[0][3] / s[0][0], s[1][3] / s[1][1] * 100, s[2][3] / s[2][2] * 1e4);
}

export interface EyeLook { iris?: [number, number, number]; ring?: [number, number, number] }

/** `shut` is how far this eye is closed, 0 to 1: the shade of the upper lid comes down with it */
function material(radius: number, up: THREE.Vector3, low: THREE.Vector3, shut: N, turnBack: N, glint: N, look: EyeLook): THREE.Material {
  const m = new THREE.MeshPhysicalNodeMaterial({ roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, ior: 1.38 });
  const p = positionLocal, n = normalize(p), v = normalize(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(p));
  const plane = Math.sqrt(radius * radius - IRIS * IRIS) - .0006;
  const facing = clamp(dot(v, n), 0, 1), inward = normalize(v.mul(.727).add(n.mul(sqrt(facing.mul(facing).oneMinus().mul(-.5285).add(1)).sub(facing.mul(.727))))).negate(), far = max(p.z.sub(plane), 0).div(max(inward.z.negate(), .2)), hit = p.xy.add(inward.xy.mul(far));
  const out = length(p.xy).div(IRIS), r = length(hit).div(IRIS), a = atan(hit.y, hit.x), round = vec3(sin(a), sin(a.add(1.5708)), 0);
  const fibre = mx_noise_float(round.mul(9).add(vec3(0, 0, r.mul(1.4)))).mul(.6).add(mx_noise_float(round.mul(24).add(vec3(0, 0, r.mul(2.6)))).mul(.55)).mul(.5).add(.5);
  const collar = smoothstep(.62, .46, r).mul(smoothstep(.34, .44, r));
  let iris: N = mix(vec3(...(look.ring ?? [.012, .006, .0035])), vec3(...(look.iris ?? [.062, .027, .011])), clamp(fibre.mul(1.25).mul(smoothstep(1.02, .5, r)).add(collar.mul(.35)), 0, 1));
  iris = iris.mul(smoothstep(1, .82, r).mul(.72).add(.28)).mul(smoothstep(.36, .44, r));
  // light through the cornea gathers on the far side of the iris
  iris = iris.mul(smoothstep(.006, -.006, hit.y).mul(.9).add(.6));
  const across = abs(p.x).div(radius);
  const vein = smoothstep(.60, .74, mx_noise_float(vec3(p.x.mul(420), p.y.mul(1500), p.z.mul(300)).add(mx_noise_float(p.mul(600)))).mul(.5).add(.5)).mul(smoothstep(.45, .85, across));
  let white: N = mix(vec3(.245, .222, .208), vec3(.24, .145, .125), smoothstep(.66, .98, across).mul(.7));
  white = mix(white, vec3(.30, .085, .065), vein.mul(.5));
  // the lids: a deep soft shade under the upper one, a thin one over the lower
  const q = turnBack.mul(vec4(p, 0)).xyz, line = (c: THREE.Vector3): N => float(c.x).add(q.x.mul(c.y)).add(q.x.mul(q.x).mul(c.z));
  const top = mix(line(up), line(low), shut), bottom = line(low);
  const lid = smoothstep(0, .0052, top.sub(q.y)).mul(.86).add(.14).mul(smoothstep(-.0004, .0016, q.y.sub(bottom)).mul(.4).add(.6));
  m.colorNode = mix(white, iris, smoothstep(1.07, .93, out)).mul(lid).mul(smoothstep(1.1, .62, across).mul(.42).add(.58));
  m.specularIntensityNode = lid; m.clearcoatNode = smoothstep(.0002, .0022, top.sub(q.y)).mul(.75).add(.25);
  m.envMapIntensity = 1.0;
  // the light he looks towards, small and sharp on the wet cornea; an eye without one looks dead
  const seen = normalize(transformNormalToView(n)), back = reflect(positionViewDirection.negate(), seen);
  m.emissiveNode = glint.mul(smoothstep(.9955, .9985, dot(back, normalize(vec3(.26, .16, 1)))).add(smoothstep(.93, .99, dot(back, normalize(vec3(-.5, .1, 1)))).mul(.022))).mul(smoothstep(1.25, 1.05, out)).mul(smoothstep(0, .0012, top.sub(q.y)));
  // under the lids there is nothing to see, and a cheek that rises would let the ball through
  m.maskNode = q.y.greaterThan(bottom.sub(.0009)).and(q.y.lessThan(line(up).add(.0016)));
  return m;
}

/** a thread of tears lying where the lower lid meets the ball */
function tears(points: [number, number, number][], centre: [number, number, number], radius: number, size: Size): THREE.BufferGeometry {
  const line = points.map((p) => {
    const v = new THREE.Vector3(p[0] - centre[0], p[1] - centre[1] + .1, 0), r = radius * 1000 + .16;
    v.z = Math.sqrt(Math.max(4, r * r - v.x * v.x - v.y * v.y)); return v.setLength(r).add(new THREE.Vector3(...centre)).divideScalar(1000);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.slice(1, -1)), size === 'close' ? 28 : 8, .00020, size === 'close' ? 5 : 3);
}

/** the flesh in the inner corner, between the lids and the ball: seen from the side one would look past the ball into the head */
function corner(up: [number, number, number][], low: [number, number, number][], centre: [number, number, number], radius: number, size: Size): THREE.BufferGeometry {
  const along = size === 'close' ? 10 : 4, over = size === 'close' ? 6 : 2, place: number[] = [], tint: number[] = [], index: number[] = [], r = radius * 1000 - .12;
  const from = (line: [number, number, number][], s: number): THREE.Vector3 => { // s from 0 in the corner by the nose
    const q = Math.abs(line[0][0]) < Math.abs(line[line.length - 1][0]) ? line : [...line].reverse(), k = s * (q.length - 1), i = Math.min(q.length - 2, Math.floor(k));
    return new THREE.Vector3(...q[i]).lerp(new THREE.Vector3(...q[i + 1]), k - i);
  };
  const tip = from(up, 0).lerp(from(low, 0), .5), cx = Math.abs(tip.x - centre[0]), end = (cx - 6.6) / Math.abs(from(up, 1).x - tip.x); // it ends on the white beside the iris
  for (let i = 0; i <= along; i++) for (let j = 0; j <= over; j++) {
    const s = i / along, k = j / over, p = from(up, s * end).lerp(from(low, s * end), k), dy = p.y - centre[1], ball = centre[2] + Math.sqrt(Math.max(1, r * r - 43 - dy * dy)) - .1;
    p.y += 1.1 * Math.max(0, 1 - 3 * k) - .4 * Math.max(0, 3 * k - 2); // (its edges lie under the lids)
    p.z = Math.min(p.z - .4, tip.z - .6 + (ball - tip.z + .6) * s * (1.5 - .5 * s)); // it slopes down from the corner of the lids to the ball
    place.push(p.x / 1000, p.y / 1000, p.z / 1000);
    const red = Math.max(0, 1 - s / .7), shade = .55 + .45 * Math.min(1, k * 2.2);
    tint.push((.25 + .12 * red) * shade, (.205 - .10 * red) * shade, (.19 - .105 * red) * shade);
    if (i < along && j < over) { const a = i * (over + 1) + j, b = a + over + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  if (tip.x < centre[0]) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; // the other eye is its mirror: both face out
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

export class Eyes {
  readonly group = new THREE.Group();
  private readonly balls: THREE.Mesh[] = [];
  private readonly back: THREE.Matrix4[] = [];
  private readonly shut: { value: number }[] = [];
  readonly triangles: number;
  /** the colour of the small light in them: set it with the light of the place, black in the dark */
  readonly glint = uniform(new THREE.Color(.5, .5, .5));
  constructor(file: HeadFile, look: EyeLook = {}, size: Size = 'close') {
    const g = ball(file.radius / 1000, size), wet = new THREE.MeshPhysicalNodeMaterial({ color: 0x3a2019, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .55 });
    const flesh = new THREE.MeshPhysicalNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .3, clearcoat: .6, clearcoatRoughness: .1 });
    file.eyes.forEach((c, i) => {
      const [up, low] = i === 0 ? file.lids.slice(2) : file.lids.slice(0, 2), back = new THREE.Matrix4(), shut = uniform(0);
      const eye = new THREE.Mesh(g, material(file.radius / 1000, curve(up, c), curve(low, c), shut, uniform(back), this.glint, look));
      eye.position.set(c[0] / 1000, c[1] / 1000, c[2] / 1000); eye.receiveShadow = true;
      this.group.add(eye);
      if (size !== 'far') { const tear = new THREE.Mesh(tears(low, c, file.radius / 1000, size), wet); tear.receiveShadow = true; this.group.add(tear); }
      if (size !== 'far') { const inner = new THREE.Mesh(corner(up, low, c, file.radius / 1000, size), flesh); inner.receiveShadow = true; this.group.add(inner); }
       this.balls.push(eye); this.back.push(back); this.shut.push(shut);
    });
    this.triangles = g.index!.count / 3 * 2 + { close: 28 * 5, play: 8 * 3, far: 0 }[size] * 2 * 2 + { close: 240, play: 32, far: 0 }[size];
  }
  /** turn both eyes: radians up and to his left; they meet a little, as eyes do on something near */
  look(up: number, left: number, meet = .02): void {
    this.balls.forEach((b, i) => { b.rotation.set(-up, left + (i === 0 ? -meet : meet), 0); this.back[i].makeRotationFromEuler(b.rotation); });
  }
  close(left: number, right: number): void { this.shut[0].value = left; this.shut[1].value = right; }
}
