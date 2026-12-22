// A projector (row K19): it throws the picture of a Channel on to whatever it meets, a cloth as big as a block of flats or a
// painted sky, and whoever steps into its light leaves a shadow there. A man of 1.8 m who stands 2.5 m from the lens of a
// cloth 28 m away is 20 m tall on it. Nothing is faked: the lens looks once a frame at whoever is in its light, and what it
// sees is dark on everything behind them.
//
//   const beam = new Beam(channel.picture, { from: [0, 14.5, -28], to: [0, 14.5, 0], wide: 39 });
//   beam.people = [tao.mesh, guard.mesh];     beam.tick(renderer, dt) once a frame, before the picture is drawn
//   scene.add(cloth(beam), shaft(beam));      paint.mul(beam.light(positionWorld))
//
// Cost: the draws of the people in the light once more, into 768 x 432 (3.5 MB with its smaller sizes), and nothing while
// nobody is in it. The cloth and the shaft are 1 draw each.
// The whole test scenes take 4.7 ms a frame (cloth, 47 draws) and 4.0 ms (painted sky, 55): the quickest of two rounds at
// 1600 x 900 on an M5 Pro, in the timing queue. What the beam alone takes of that was not measured.
import * as THREE from 'three/webgpu';
import { interleavedGradientNoise, mx_noise_float as noise, positionLocal as local3, uniform } from 'three/tsl';
import { Fn, abs, cameraPosition, clamp, dot, exp, float, floor, fract, length, max, min, mix, normalize, positionWorld, screenCoordinate, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from '../look/tsl';
import type { V3 } from '../look/parts/shape';
import { HIGH, WIDE } from './channel';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const mx_noise_float = noise as unknown as (p: N) => N, positionLocal: N = local3;
export interface BeamOpts {
  /** the lens, and the middle of what it is meant for */
  from: V3; to: V3;
  /** how wide the picture is there, m. It is 16 to 9 */
  wide: number;
  /** it is watched from the other side, so it is thrown the wrong way round */
  behind?: boolean;
  /** an old film: it weaves, it flickers, it has scratches and hairs, and 16 pictures a second. 0 to 1 */
  old?: number;
  /** light that belongs to no part of the picture, 0 to 1 of white: then even its night is brighter than a shadow */
  astray?: number;
  /** how bright white is where it is meant for, beside a wall of lamps' 6.5 */
  bright?: number;
}
/** how tall the shadow of something `tall` is that stands `near` metres from a lens `far` metres from the cloth */
export const shadowOf = (tall: number, near: number, far: number): number => (tall * far) / near;

export class Beam {
  readonly lens: THREE.PerspectiveCamera; readonly far: number; readonly wide: number; readonly tall: number; readonly from: THREE.Vector3; readonly way: THREE.Vector3;
  /** whoever may stand in the light. Each needs a bounding sphere of its own size, or `reach` counts from its place */
  people: THREE.Mesh[] = [];
  /** 1 it runs, 0 its lamp is out; `stain`: how much blood is on its glass */
  readonly power = uniform(1); readonly stain = uniform(0); readonly time = uniform(0);
  /** how many draws the last frame's look through the lens took */
  draws = 0;
  private readonly seen = new THREE.RenderTarget(WIDE, HIGH, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  private readonly shade = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); private readonly matrix = uniform(new THREE.Matrix4()); private readonly stage = new THREE.Scene(); private empty = false; private state: N;
  constructor(private readonly picture: THREE.Texture, private readonly o: BeamOpts) {
    this.from = new THREE.Vector3(...o.from); const to = new THREE.Vector3(...o.to); this.way = to.clone().sub(this.from).normalize(); this.far = this.from.distanceTo(to); this.wide = o.wide; this.tall = (o.wide * HIGH) / WIDE;
    this.lens = new THREE.PerspectiveCamera(2 * Math.atan(this.tall / 2 / this.far) * 180 / Math.PI, WIDE / HIGH, 0.25, this.far); this.lens.position.copy(this.from); this.lens.lookAt(to);
    this.seen.texture.name = 'Beam • who is in it'; this.shade.name = 'Beam • shade'; this.shade.colorNode = vec4(length(positionWorld.sub(vec3(...o.from))), 1, 0, 1); this.shade.toneMapped = false;
    this.stage.background = null; this.aim();
  }
  private aim(): void { const c = this.lens; c.updateMatrixWorld(true); c.updateProjectionMatrix(); (this.matrix.value as THREE.Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
  /** Once a frame, before the picture is drawn. */
  tick(renderer: THREE.WebGPURenderer, dt: number): void {
    this.time.value = ((this.time.value as number) + dt) % 3600; const who = (this.power.value as number) > 0 ? this.people.filter((m) => m.visible) : []; this.draws = who.length;
    if (!who.length && this.empty) return;
    this.state = THREE.RendererUtils.resetRendererState(renderer, this.state);
    // (they are lent to a bare stage, all in one flat dark coat, and given back)
    const was = who.map((m) => ({ m, material: m.material, home: m.parent })); for (const m of who) { m.material = this.shade; this.stage.children.push(m); m.parent = this.stage; }
    renderer.setRenderTarget(this.seen); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(this.stage, this.lens);
    this.stage.children.length = 0; for (const { m, material, home } of was) { m.material = material; m.parent = home; }
    THREE.RendererUtils.restoreRendererState(renderer, this.state); this.empty = !who.length;
  }

  /** TSL: where a place is in the picture: across, up, and how far from the lens */
  private at(p: N): { uv: N; far: N; ahead: N } { const c: N = (this.matrix as N).mul(vec4(p, 1)); return { uv: vec2(c.x.div(c.w).mul(0.5).add(0.5), c.y.div(c.w).mul(-0.5).add(0.5)), far: length(p.sub(vec3(...this.o.from))), ahead: c.w }; }
  /** TSL: what the film throws at a place of the picture. `soft` picks a smaller size of it */
  private film(s: N, soft: N | null): N {
    const { old = 0, behind } = this.o, t: N = this.time, reel: N = floor(t.mul(16)), die = (k: number, n: N = reel): N => fract(sin(n.mul(12.9898).add(k)).mul(43758.5453));
    let q: N = vec2(behind ? s.x.oneMinus() : s.x, s.y.oneMinus());
    if (old) q = q.add(vec2(sin(t.mul(1.7)).mul(0.0016).add(die(1).sub(0.5).mul(0.0013)), sin(t.mul(2.3)).mul(0.0022).add(die(2).sub(0.5).mul(0.0026))).mul(old));
    const pic: N = texture(this.picture); let c: N = soft ? pic.sample(vec2(q.x, q.y)).level(soft).rgb : pic.sample(q).rgb;
    if (old) {
      // the colour has faded to warm, the lamp flutters, and dust and one long scratch run through
      const grey: N = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(1.16, 0.95, 0.68).mul(grey), 0.42 * old).add(vec3(0.02, 0.013, 0.007).mul(old));
      c = c.mul(die(3).mul(0.13 * old).oneMinus()).mul(smoothstep(0.42, 0.78, length(q.sub(0.5))).mul(0.5 * old).oneMinus());
      if (!soft) {
        const run: N = floor(t.mul(0.6)), x: N = die(5, run).mul(0.8).add(0.1).add(die(6).sub(0.5).mul(0.004)), line: N = smoothstep(0.0011, 0.0003, abs(q.x.sub(x))).mul(step(0.45, die(7, run))).mul(die(8).mul(0.6).add(0.4));
        const speck = (k: number, r: number): N => { const at: N = vec2(die(k), die(k + 1)), d: N = q.sub(at).mul(vec2(WIDE / HIGH, 1)); return smoothstep(r, r * 0.45, length(d).add(mx_noise_float(vec3(q.mul(160), reel)).mul(r * 0.4))).mul(step(0.35, die(k + 2))); };
        c = c.mul(max(line.mul(0.6), min(speck(11, 0.007).add(speck(23, 0.004)).add(speck(31, 0.0035)), 1).mul(0.85)).mul(old).oneMinus());
      }
    }
    // blood on the glass: a splash and the drops it threw, red where the light still comes through
    const splash = (x: number, y: number, r: number): N => smoothstep(r, r * 0.55, length(q.sub(vec2(x, y)).mul(vec2(WIDE / HIGH, 0.82))).add(mx_noise_float(q.mul(26)).mul(r * 0.75)).add(mx_noise_float(q.mul(70)).mul(r * 0.3)));
    const red: N = clamp(splash(0.77, 0.71, 0.085).add(splash(0.838, 0.62, 0.022)).add(splash(0.72, 0.585, 0.014)).add(splash(0.862, 0.78, 0.017)).add(splash(0.69, 0.83, 0.011)), 0, 1).mul(this.stain);
    c = mix(c, c.mul(vec3(0.62, 0.028, 0.02)).add(vec3(0.03, 0.0008, 0.0006)), red);
    // the frame of the film, a little round at its corners
    const e: N = abs(s.sub(0.5)).mul(vec2(WIDE, HIGH)).sub(vec2(WIDE / 2 - 14, HIGH / 2 - 14)).max(0); return c.mul(smoothstep(15, 12, length(e)));
  }
  /** TSL: the light the projector throws on a place, as bright as `bright` where the picture is meant for. `edge`: how soft shadows are, 0 sharp. The lens is no point, so what stands near it has the softer edge */
  light(p: N, edge = 1.6): N {
    const { uv: s, far, ahead } = this.at(p), who: N = texture(this.seen.texture), mask: N = who.sample(s).level(edge).g, deep: N = who.sample(s).level(edge + 1).r.div(max(who.sample(s).level(edge + 1).g, 0.02));
    // (behind somebody it is dark; on them it is light)
    const dark: N = smoothstep(0.18, 0.82, mask).mul(step(deep.add(0.35), far)), fall: N = float(this.far).div(max(far, 1));
    return this.film(s, null).add(this.o.astray ?? 0).mul(dark.oneMinus()).mul(min(fall.mul(fall), 40)).mul(step(0.05, ahead)).mul(this.power).mul(this.o.bright ?? 4);
  }
  /** TSL: the same in the air, for the shaft: soft, and cheap enough to ask for twenty times */
  haze(p: N): N {
    const { uv: s, far } = this.at(p), who: N = (texture(this.seen.texture) as N).sample(s).level(1), dark: N = smoothstep(0.2, 0.8, who.g).mul(step(who.r.div(max(who.g, 0.02)), far));
    return this.film(s, float(3.2)).mul(dark.oneMinus()).mul(this.power);
  }
  dispose(): void { this.seen.dispose(); this.shade.dispose(); }
}

/** The cloth: sheets sewn together, hung by its upper edge, seen from both sides. `air`: TSL, the light of the street at a place (light.grids.air(p).light) */
export function cloth(beam: Beam, o: { over?: number; sheet?: number; air?: (p: N) => N } = {}): THREE.Mesh {
  const { over = 0.7, sheet = 3.4 } = o, wide = beam.wide + over * 2, tall = beam.tall + over * 2, g = new THREE.PlaneGeometry(wide, tall, 56, 32), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), t: N = beam.time;
  // it hangs from its top; the wind leans on it, and its foot moves most
  const s: N = uv(), free: N = s.y.oneMinus(), sway: N = sin(t.mul(0.55).add(s.x.mul(5))).mul(0.32).add(sin(t.mul(0.9).sub(s.x.mul(9)).add(s.y.mul(4))).mul(0.17)).add(sin(t.mul(2.1).add(s.x.mul(21)).add(s.y.mul(9))).mul(0.045)).mul(free.mul(free).mul(0.75).add(free.mul(0.25)));
  m.positionNode = positionLocal.add(vec3(0, abs(s.x.sub(0.5)).mul(2).pow(2).oneMinus().mul(free).mul(-0.16), sway));
  m.colorNode = Fn(() => {
    const p: N = positionWorld, eye: N = normalize(p.sub(cameraPosition)), ray: N = normalize(p.sub(vec3(...beam.from.toArray() as [number, number, number]))), metres: N = s.mul(vec2(wide, tall));
    const cut = (a: N, each: number, w: number): N => { const f: N = fract(a.div(each)); return smoothstep(w / each, 0, min(f, f.oneMinus())); };
    const seams: N = max(cut(metres.x, sheet, 0.035), cut(metres.y.add(1.1), sheet * 1.9, 0.03)), hem: N = smoothstep(0.32, 0.26, min(min(metres.x, float(wide).sub(metres.x)), min(metres.y, float(tall).sub(metres.y)))), sheetNo: N = floor(metres.x.div(sheet)).add(floor(metres.y.add(1.1).div(sheet * 1.9)).mul(7)), own: N = fract(sin(sheetNo.mul(78.23)).mul(43758.5)).mul(0.13).add(0.9);
    const folds: N = mx_noise_float(vec3(s.x.mul(24), s.y.mul(5), t.mul(0.12))).mul(0.05).add(sin(s.x.mul(21).add(t.mul(2.1)).add(s.y.mul(9))).mul(0.045).mul(free)).add(1), weave: N = mx_noise_float(metres.mul(vec2(60, 60))).mul(0.05).add(1);
    // light goes on the way it came, so whoever looks towards the lens sees the brighter spot
    const spot: N = max(dot(eye, ray.negate()), 0).pow(6).mul(0.55).add(0.72);
    // (some of the light goes astray in the lens and the weave: the black of a picture is grey on a cloth, and only a shadow is black)
    const lit: N = beam.light(p), thick: N = seams.mul(0.42).add(hem.mul(0.6)).oneMinus();
    const street: N = o.air ? o.air(p.add(vec3(0, 0, 0.8))) : vec3(0.028, 0.03, 0.036);
    return lit.mul(thick).mul(own).mul(folds).mul(weave).mul(spot).add(street.mul(vec3(0.62, 0.6, 0.55)).mul(own).mul(weave).div(Math.PI));
  })();
  const mesh = new THREE.Mesh(g, m); mesh.name = 'Beam • cloth'; mesh.position.copy(beam.from).addScaledVector(beam.way, beam.far); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beam.way); mesh.frustumCulled = false; return mesh;
}

/** The light in the air between the lens and the cloth (it stops a metre short, for the cloth swings), with the shadows of whoever stands in it streaming out behind them. See-through: hand it to dark.clear(). */
export function shaft(beam: Beam, o: { strength?: number; steps?: number } = {}): THREE.Mesh {
  const { strength = 0.011, steps = 18 } = o, d = beam.far, w = beam.wide / 2, h = beam.tall / 2, k = 0.012, end = 1 - 1.1 / d, g = new THREE.BufferGeometry(), v: number[] = [];
  for (const [z, q] of [[d * k, k], [d * end, end]]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(x * w * q, y * h * q, -z);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 5, 1, 0, 4, 5, 1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4, 0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide }), into = uniform(beam.lens.matrixWorldInverse);
  m.colorNode = Fn(() => {
    const local = (p: N, one: number): N => (into as N).mul(vec4(p, one)).xyz, a: N = local(cameraPosition, 1), way: N = normalize(local(positionWorld, 1).sub(a)), enter: N = length(local(positionWorld, 1).sub(a));
    // where the ray leaves: the nearest of the four sides and the cloth that it goes out through
    let out: N = float(200); const side = (n: N): void => { const f: N = dot(way, n), at: N = dot(a, n).negate().div(f); out = min(out, f.greaterThan(1e-5).select(at, float(200))); };
    const sx = w / d, sy = h / d; side(vec3(1, 0, sx)); side(vec3(-1, 0, sx)); side(vec3(0, 1, sy)); side(vec3(0, -1, sy)); { const at: N = float(-d * end).sub(a.z).div(way.z); out = min(out, way.z.lessThan(-1e-5).select(at, float(200))); }
    const long: N = max(out.sub(enter), 0), jit: N = fract((interleavedGradientNoise(screenCoordinate.xy as N) as N).add(floor(beam.time.mul(60)).mod(64).mul(0.618))), dir: N = normalize(positionWorld.sub(cameraPosition)), one: N = long.div(steps); let sum: N = vec3(0);
    for (let i = 0; i < steps; i++) { const p: N = positionWorld.add(dir.mul(one.mul(jit.add(i)))), far: N = max(length(p.sub(vec3(...beam.from.toArray() as [number, number, number]))), 1.4), smoke: N = mx_noise_float(p.mul(0.55).add(vec3(0, beam.time.mul(-0.12), beam.time.mul(0.2)))).mul(0.45).add(0.75); sum = sum.add(beam.haze(p).mul(smoke).div(far.mul(far))); }
    return sum.mul(one).mul(strength * d * d).mul(exp(enter.mul(-0.012)));
  })();
  const mesh = new THREE.Mesh(g, m); mesh.name = 'Beam • shaft'; mesh.applyMatrix4(beam.lens.matrixWorld); mesh.frustumCulled = false; mesh.renderOrder = 6; return mesh;
}
