// Eyes. One ball with a raised cornea; the iris lies behind it and is seen through it, bent, so it turns with depth.
// The lids shade the ball, the corners are pink, and a thread of tears along the lower lid catches the light.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { HeadFile } from './file';
import { once, own } from './own';
import { ceiling } from './ceiling';
import { festival, squeeze } from './festival';

const { abs, acos, atan, cameraPosition, clamp, dot, float, length, max, mix, modelWorldMatrixInverse, mx_noise_float, normalize, positionLocal, positionView, positionViewDirection, reflect, sin, smoothstep, sqrt, transformNormalToView, uniform, vec3, vec4 } = t;

/** The ring of the iris and anterior radius at the apex (m).
 *  Mean anterior curvature from https://pubmed.ncbi.nlm.nih.gov/12190779/ */
const IRIS = .0059, CORNEA = .00787;

/** how finely a thing is cut: close up, at play size, or on a figure seen whole */
export type Size = 'close' | 'play' | 'far';

function ball(radius: number, size: Size): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), place: number[] = [], index: number[] = [], round = { close: 32, play: 14, far: 9 }[size], deep = { close: 15, play: 8, far: 5 }[size];
  // Add just enough curvature at the pole to fit the cornea of each
  // head. Both lift and slope go to zero where it meets the sclera.
  const height = (1 / CORNEA - 1 / radius) * IRIS ** 2 / 3;
  for (let i = 0; i <= deep; i++) {
    const s = i / deep, a = (s * s * .4 + s * .6) * Math.PI * .58;
    const r = radius * Math.sin(a), lift = height * Math.max(0, 1 - (r / IRIS) ** 2) ** 1.5;
    for (let j = 0; j <= round; j++) { const b = j / round * 2 * Math.PI; place.push(r * Math.cos(b), r * Math.sin(b), radius * Math.cos(a) + lift); }
  }
  for (let i = 0; i < deep; i++) for (let j = 0; j < round; j++) { const a = i * (round + 1) + j, b = a + round + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** height of a lid's edge over the ball as a curve in x: a + b x + c x² (m) */
export function curve(points: [number, number, number][], centre: [number, number, number]): THREE.Vector3 {
  const s = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
  for (const p of points) {
    const x = (p[0] - centre[0]) / 1000, y = (p[1] - centre[1]) / 1000, v = [1, x * 100, x * x * 1e4];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) s[i][j] += v[i] * v[j]; s[i][3] += v[i] * y; }
  }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = s[k][i] / s[i][i]; for (let j = i; j < 4; j++) s[k][j] -= f * s[i][j]; }
  return new THREE.Vector3(s[0][3] / s[0][0], s[1][3] / s[1][1] * 100, s[2][3] / s[2][2] * 1e4);
}

/** Every lamp that shines on an eye stands in it as a small light, between where he looks and where it would lie on a plain ball, so that it is on the
 *  iris of whoever looks past the lamp as well. It grows with the distance: a true one is less than a pixel wide from three steps away */
class EyeLight extends THREE.PhysicalLightingModel {
  constructor(private readonly ahead: N, private readonly round: N, private readonly free: N, private readonly panes: N,
    private readonly radial: N, private readonly rim: N) { super(true); }
  override direct(data: N, builder: N): void {
    super.direct(data, builder);
    const { lightDirection: L, lightColor, reflectedLight } = data, at = normalize(this.ahead.add(normalize(L.add(positionViewDirection)).mul(.55)));
    const wide = clamp(positionView.z.negate().mul(.022).add(.055), .06, .14), off = acos(clamp(dot(this.round, at), -1, .99999));
    const facing = smoothstep(0, .45, dot(this.ahead, L));
    reflectedLight.directSpecular.addAssign(lightColor.mul(smoothstep(wide, wide.mul(.55), off)).mul(facing).mul(this.free).mul(.8));
    // A source shining through glass below the brow still reaches a
    // shaded iris. Reflect that source only inside the actual openings
    // of the moving car. The bright core and the wide pane travel apart
    // as the eye turns, including under the sergeant's peak.
    const ray = reflect(positionViewDirection.negate(), this.round);
    const gleam = smoothstep(.973, .999, dot(ray, L)).mul(.23).add(.022);
    reflectedLight.directSpecular.addAssign(lightColor.mul(this.panes).mul(gleam.mul(facing)));
    // Refraction gathers the incident light on the far side of the
    // pupil. A little of it travels across to the opposite limbus too.
    // Approximate the two as one radial profile, driven by each lamp.
    const across = clamp(dot(this.radial, L).mul(-1.26).sub(.08), 0, 1);
    reflectedLight.directDiffuse.addAssign(lightColor.mul(this.rim).mul(facing.mul(across).mul(across)));
  }
  override indirectSpecular(builder: N): void {
    super.indirectSpecular(builder);
    // The opening transmits the same light as its surroundings. The
    // broad reflection changes with the street outside the moving car.
    const { radiance, irradiance, reflectedLight } = builder.context;
    const outside = t.min(vec3(.16), radiance.mul(.18).add(irradiance.mul(.05)));
    reflectedLight.indirectSpecular.addAssign(outside.mul(this.panes));
  }
}
class EyeMaterial extends THREE.MeshPhysicalNodeMaterial {
  ahead: N = vec3(0, 0, 1); round: N = vec3(0, 0, 1); free: N = float(1); panes: N = float(0);
  radial: N = vec3(0, 1, 0); rim: N = vec3(0);
  override setupLightingModel(): THREE.PhysicalLightingModel { return new EyeLight(this.ahead, this.round, this.free, this.panes, this.radial, this.rim); }
}

export interface EyeLook { iris?: [number, number, number]; ring?: [number, number, number]; /** sine of elevation to the brim */ brim?: number }

/** what the material reads from one eye (`userData.eye`): `shut` is how far it is closed, 0 to 1, and the shade of the upper lid comes down with it */
interface Eye { up: THREE.Vector3; low: THREE.Vector3; shut: number; back: THREE.Matrix4; glint: { value: THREE.Color }; room: THREE.Vector4 }
const eye = (first: unknown, get: (e: Eye) => unknown): N => own(first, (_f, o) => get(o.userData.eye as Eye)), three = (v: readonly number[]): THREE.Vector3 => new THREE.Vector3(...v);
let ofAll: THREE.Material | null = null;
/** the eyeballs of every head (own.ts) */
function material(): THREE.Material {
  if (ofAll) return ofAll;
  const radius = own(.014, (f) => f.head.file.radius / 1000), up = eye(new THREE.Vector3(), (e) => e.up), low = eye(new THREE.Vector3(), (e) => e.low), shut = eye(0, (e) => e.shut), turnBack = eye(new THREE.Matrix4(), (e) => e.back), glint = eye(new THREE.Color(), (e) => e.glint.value);
  const ring = own(new THREE.Vector3(), once((f) => three(f.look.eyes?.ring ?? [.012, .006, .0035]))), tone = own(new THREE.Vector3(), once((f) => three(f.look.eyes?.iris ?? [.062, .027, .011])));
  const m = new EyeMaterial({ roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, ior: 1.38, name: 'head: eye' });
  const p = positionLocal, v = normalize(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(p));
  // Differentiate the same cap for both refraction and reflection,
  // even on a play head whose whole cornea spans three rings.
  const out = length(p.xy).div(IRIS), cap = max(0, out.mul(out).oneMinus());
  const bend = float(1 / CORNEA).sub(float(1).div(radius)).mul(sqrt(cap));
  const base = p.z.sub(bend.mul(cap).mul(IRIS ** 2 / 3));
  const n = normalize(vec3(p.xy.mul(base.mul(bend).add(1)), base));
  const seen = normalize(transformNormalToView(n));
  m.normalNode = m.clearcoatNormalNode = seen;
  const plane = own(.01, (f) => Math.sqrt((f.head.file.radius / 1000) ** 2 - IRIS * IRIS) - .0006);
  const facing = clamp(dot(v, n), 0, 1), inward = normalize(v.mul(.727).add(n.mul(sqrt(facing.mul(facing).oneMinus().mul(-.5285).add(1)).sub(facing.mul(.727))))).negate(), far = max(p.z.sub(plane), 0).div(max(inward.z.negate(), .2)), hit = p.xy.add(inward.xy.mul(far));
  // The fibres stretch into the space left by the contracting pupil.
  // Keep both the outer ring and the reflection on the cornea fixed.
  const pupil = squeeze.mul(-.109).add(.40);
  const r = length(hit).div(IRIS).sub(pupil).mul(.6).div(pupil.oneMinus()).add(.40);
  const a = atan(hit.y, hit.x), round = vec3(sin(a), sin(a.add(1.5708)), 0);
  const fibre = mx_noise_float(round.mul(9).add(vec3(0, 0, r.mul(1.4)))).mul(.6).add(mx_noise_float(round.mul(24).add(vec3(0, 0, r.mul(2.6)))).mul(.55)).mul(.5).add(.5);
  const collar = smoothstep(.62, .46, r).mul(smoothstep(.34, .44, r));
  let iris: N = mix(ring, tone, clamp(fibre.mul(1.25).mul(smoothstep(1.02, .5, r)).add(collar.mul(.35)), 0, 1));
  iris = iris.mul(smoothstep(1, .82, r).mul(.72).add(.28)).mul(smoothstep(.36, .44, r));
  // At speaking distance a pixel can cover the entire limbus.
  const pixel = clamp(length(t.fwidth(p.xy)).div(IRIS).mul(.36), .018, .27).toVar('eyePixel');
  const boundary = pixel.add(.064);
  const pigment = smoothstep(boundary.add(1), boundary.oneMinus(), out);
  const irisEdge = max(0, abs(out.sub(.98)).sub(pixel.mul(.26)));
  const scatter = smoothstep(pixel.add(.12), .008, irisEdge).mul(float(.12).div(pixel.add(.12)));
  m.radial = normalize(transformNormalToView(vec3(hit, .00003)));
  const across = abs(p.x).div(radius);
  const vein = smoothstep(.60, .74, mx_noise_float(vec3(p.x.mul(420), p.y.mul(1500), p.z.mul(300)).add(mx_noise_float(p.mul(600)))).mul(.5).add(.5)).mul(smoothstep(.45, .85, across));
  let white: N = mix(vec3(.295, .270, .258), vec3(.278, .154, .142), smoothstep(.56, .97, across).mul(.81));
  white = mix(white, vec3(.30, .085, .065), vein.mul(.5));
  // the lids: a deep soft shade under the upper one, a thin one over the lower
  const q = turnBack.mul(vec4(p, 0)).xyz, line = (c: N): N => c.x.add(q.x.mul(c.y)).add(q.x.mul(q.x).mul(c.z));
  const top = mix(line(up), line(low), shut), bottom = line(low);
  const lid = smoothstep(0, .0052, top.sub(q.y)).mul(.86).add(.14).mul(smoothstep(-.0004, .0016, q.y.sub(bottom)).mul(.4).add(.6));
  m.colorNode = mix(white, iris, pigment).mul(lid).mul(smoothstep(1.1, .62, across).mul(.46).add(.54));
  const caustic = iris.mul(smoothstep(.41, .73, r).mul(pigment).mul(.66));
  m.rim = caustic.add(vec3(.048, .032, .023).mul(scatter)).mul(lid).toVar('irisCaustic');
  m.specularIntensityNode = lid; m.clearcoatNode = smoothstep(.0002, .0022, top.sub(q.y)).mul(.75).add(.25);
  m.envMapIntensity = 1.0;
  const room = own(new THREE.Vector4(), (_f, o) => ceiling.seen(o.matrixWorld, (o.userData.eye as Eye).room));
  const brim = own(.74, f => f.look.eyes?.brim ?? (f.look.hat ? .3 : f.look.cap ? .38 : .74));
  m.ahead = normalize(transformNormalToView(vec3(0, 0, 1))); m.round = seen; m.free = smoothstep(1.25, 1.05, out).mul(smoothstep(0, .0009, top.sub(q.y))).mul(room.w.mul(.94).oneMinus());
  // the light he looks towards, small and sharp on the wet cornea; an eye without one looks dead
  const back = reflect(positionViewDirection.negate(), seen);
  const front = glint.mul(smoothstep(.9955, .9985, dot(back, normalize(vec3(.26, .16, 1)))).add(smoothstep(.93, .99, dot(back, normalize(vec3(-.5, .1, 1)))).mul(.022)));
  // In the car replace the fixed catchlight and most of each point
  // lamp's glint with the filaments actually visible under the brim.
  const ray = reflect(v.negate(), n), brow = turnBack.mul(vec4(ray, 0)).y;
  const { tubes, windows } = ceiling.glint(room, ray, brow, brim);
  // A tube or an opening in the car also reflects off the tear film
  // over the whites. Only the small response to a distant lamp lives
  // entirely on the raised cornea.
  const clear = smoothstep(0, .0012, top.sub(q.y)).mul(smoothstep(-.0004, .00045, q.y.sub(bottom)))
    .mul(smoothstep(.94, .72, across)).toVar('clearSclera');
  m.panes = windows.mul(clear).mul(smoothstep(brim.add(.1), brim.sub(.05), brow)).toVar('underPeak');
  const high = smoothstep(1.25, 1.05, out);
  m.emissiveNode = front.mul(room.w.oneMinus()).add(festival('eyes')).mul(high).add(tubes).mul(clear);
  // under the lids there is nothing to see, and a cheek that rises would let the ball through
  m.maskNode = q.y.greaterThan(bottom.sub(.0009)).and(q.y.lessThan(line(up).add(.0016)));
  return (ofAll = m);
}

/** A wet lip between globe and lashes. The distance from skin to white
 * differs by several mm from one face to the next. Both its cut edges
 * tuck under the adjacent surface. Same triangles as the round thread. */
function tears(low: [number, number, number][], centre: [number, number, number], radius: number, size: Size): THREE.BufferGeometry {
  const steps = size === 'close' ? 28 : 8, rows = size === 'close' ? 6 : 4;
  const g = new THREE.BufferGeometry(), place: number[] = [], color: number[] = [], index: number[] = [];
  const edge = new THREE.CatmullRomCurve3(low.map(q => new THREE.Vector3(...q)));
  const p = new THREE.Vector3(), inset = 1 / (low.length - 1);
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    edge.getPoint(inset + s * (1 - inset * 2), p);
    const x = p.x - centre[0], y = p.y - centre[1], r = radius * 1000;
    const globe = centre[2] + Math.sqrt(Math.max(2, r * r - x * x - y * y)), thickness = p.z - globe;
    const rise = Math.min(1, 6 * s, 6 - 6 * s), red = .048 * (i === 0 || i === steps ? 1 : 0);
    const put = (dy: number, z: number, light: number): void => {
      place.push(p.x * .001, (p.y + dy * rise - .37 * (1 - rise)) * .001, z * .001);
      color.push((.23 + red) * light, .087 * light, .071 * light);
    };
    put(.18, globe - (size === 'close' ? .54 : .91), .56);
    put(.29, globe + thickness * .09, .71);
    if (size === 'close') {
      put(.13, globe + thickness * .28, .41);
      put(.08, globe + thickness * .72, .56);
    }
    put(.21, p.z - Math.min(.35, thickness * .16), 1);
    put(-.43, p.z - .024, .68);
    if (i < steps) for (let k = 0; k < rows - 1; k++) {
      const a = i * rows + k, b = a + rows;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** the flesh in the inner corner, between the lids and the ball: seen from the side one would look past the ball into the head */
function corner(up: [number, number, number][], low: [number, number, number][], centre: [number, number, number], radius: number, size: Size): THREE.BufferGeometry {
  const along = size === 'close' ? 10 : 4, over = size === 'close' ? 6 : 2, place: number[] = [], tint: number[] = [], index: number[] = [], r = radius * 1000 - .76;
  const from = (line: [number, number, number][], s: number): THREE.Vector3 => { // s from 0 in the corner by the nose
    const q = Math.abs(line[0][0]) < Math.abs(line[line.length - 1][0]) ? line : [...line].reverse(), k = s * (q.length - 1), i = Math.min(q.length - 2, Math.floor(k));
    return new THREE.Vector3(...q[i]).lerp(new THREE.Vector3(...q[i + 1]), k - i);
  };
  const tip = from(up, 0).lerp(from(low, 0), .5), cx = Math.abs(tip.x - centre[0]), span = Math.abs(from(up, 1).x - tip.x);
  for (let i = 0; i <= along; i++) for (let j = 0; j <= over; j++) {
    const s = i / along, k = j / over, round = 4 * k * (1 - k);
    // The pale fold at the caruncle curves towards the iris halfway
    // between the lids. Bury its whole rim under the faceted sclera.
    const inset = Math.min(1.6, (cx - 6.8) * .38) * (1 - round);
    const reach = s * (cx - 6.8 - inset), p = from(up, reach / span).lerp(from(low, reach / span), k);
    p.x = tip.x + Math.sign(centre[0] - tip.x) * reach;
    p.y += 1.1 * Math.max(0, 1 - 3 * k) - .4 * Math.max(0, 3 * k - 2); // (its edges lie under the lids)
    const dx = p.x - centre[0], dy = p.y - centre[1], ball = centre[2] + Math.sqrt(Math.max(1, r * r - dx * dx - dy * dy));
    const curve = s * s * (3 - 2 * s);
    p.z = Math.min(p.z - .4, tip.z - .6 + (ball - tip.z + .6) * curve + round * s * (1 - s));
    place.push(p.x / 1000, p.y / 1000, p.z / 1000);
    const red = Math.max(0, 1 - s / .86), shade = .32 + .46 * round + .1 * k;
    tint.push((.21 + .10 * red) * shade, (.165 - .098 * red) * shade, (.146 - .092 * red) * shade);
    if (i < along && j < over) { const a = i * (over + 1) + j, b = a + over + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  if (tip.x < centre[0]) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; // the other eye is its mirror: both face out
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

/** the tears and the flesh in the corner, the same for everybody */
let WET: THREE.Material | null = null, FLESH: THREE.Material | null = null;

export class Eyes {
  readonly group = new THREE.Group();
  private readonly balls: THREE.Mesh[] = [];
  private readonly each: Eye[] = [];
  private readonly rims: THREE.Mesh[] = [];
  private readonly rest: number[] = [];
  private readonly narrows: boolean;
  private readonly cheeks: boolean;
  /** where one of them is, in the head */ get at(): THREE.Vector3 { return this.balls[0]!.position; }
  readonly triangles: number;
  /** the colour of the small light in them: set it with the light of the place, black in the dark */
  readonly glint = uniform(new THREE.Color(.5, .5, .5));
  constructor(file: HeadFile, size: Size = 'close') {
    this.narrows = file.moves.includes('eyeSquintLeft');
    this.cheeks = file.moves.includes('cheekSquintLeft');
    const g = ball(file.radius / 1000, size), wet = (WET ??= new THREE.MeshPhysicalNodeMaterial({ vertexColors: true, roughness: .28, clearcoat: .82, clearcoatRoughness: .12, transparent: true, opacity: .62, name: 'head: tears' }));
    const flesh = (FLESH ??= new THREE.MeshPhysicalNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .3, clearcoat: .6, clearcoatRoughness: .1, name: 'head: corner of the eye' }));
    file.eyes.forEach((c, i) => {
      const [up, low] = i === 0 ? file.lids.slice(2) : file.lids.slice(0, 2), one: Eye = { up: curve(up, c), low: curve(low, c), shut: 0, back: new THREE.Matrix4(), glint: this.glint, room: new THREE.Vector4() };
      const eye = new THREE.Mesh(g, material()); eye.userData.eye = one;
      eye.position.set(c[0] / 1000, c[1] / 1000, c[2] / 1000); eye.receiveShadow = true;
      this.group.add(eye);
      if (size !== 'far') { const tear = new THREE.Mesh(tears(low, c, file.radius / 1000, size), wet); tear.receiveShadow = true; this.group.add(tear); this.rims.push(tear); }
      if (size !== 'far') { const inner = new THREE.Mesh(corner(up, low, c, file.radius / 1000, size), flesh); inner.receiveShadow = true; this.group.add(inner); }
      this.balls.push(eye); this.each.push(one); this.rest.push(one.low.x);
    });
    this.triangles = g.index!.count / 3 * 2 + { close: 28 * 5, play: 8 * 3, far: 0 }[size] * 2 * 2 + { close: 240, play: 32, far: 0 }[size];
  }
  /** turn both eyes: radians up and to his left; they meet a little, as eyes do on something near */
  look(up: number, left: number, meet = .02): void {
    this.balls.forEach((b, i) => { b.rotation.set(-up, left + (i === 0 ? -meet : meet), 0, 'YXZ'); this.each[i].back.makeRotationFromEuler(b.rotation); });
  }
  /** The acting body's focus is in metres. The distance between eyes
   * belongs to the fitted head and scales with the body. */
  focus(up: number, left: number, inverse: number, size: number): void {
    const span = this.balls[0]!.position.x - this.balls[1]!.position.x;
    this.look(up, left, Math.min(.062, Math.atan(.5 * span * size * inverse)));
  }
  close(left: number, right: number, moves?: Record<string, number>, paired = false): void {
    // The six-move speakers share the lower lid shape in diction.ts.
    // Else only follow shapes present on this head. Keep the contact
    // shadow at the same height, even on the cut without wet geometry.
    const l = moves?.eyeSquintLeft ?? 0, r = moves?.eyeSquintRight ?? 0;
    for (let i = 0; i < 2; i++) {
      const e = this.each[i], rim = this.rims[i];
      const squeeze = paired ? (l + r) * .5 : this.narrows ? (i ? r : l) : 0;
      const cheek = this.cheeks ? (i ? moves?.cheekSquintRight : moves?.cheekSquintLeft) ?? 0 : 0;
      const smile = (i ? moves?.mouthSmileRight : moves?.mouthSmileLeft) ?? 0;
      const rise = .0028 * squeeze + .00088 * cheek + .0002 * smile;
      e.shut = i ? right : left;
      e.low.x = this.rest[i] + rise;
      if (rim) rim.position.set(0, rise, rise * .38 - .0011 * e.shut * e.shut);
    }
  }
}
