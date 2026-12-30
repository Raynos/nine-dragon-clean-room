// The dark picture (row L3): what the camera and the film do to the light of the city, so that frames land where the
// approved pictures are: 18 to 29% grey on average and 20 to 59% nearly black, with little strong colour.
//
//   eye      a meter in the graphics chip opens the lens in dark places and closes it in bright ones, never by more than
//            1.5 stops, so that the deep stays dark
//   curve    the brightest channel is mapped and the others follow, so that neon keeps its colour until it burns white
//   colour   shadows lean to blue-green and lights to amber; greys keep most of their grey
//   lens     a tight glow on what shines, and darker corners
//   grain    fine, and weaker in the darks, where it would sparkle, and in the brights, where a pale sky would crawl
//
// Order: scene, corner shade, haze, steady edges, glow, then all of the above at the end. Bible 10.1, 10.2, 10.5, 10.6.
import * as THREE from 'three/webgpu';
import {
  Fn, clamp, dot, float, fract, length, log2, luminance, max, min, mix, mrt, normalView, output, packNormalToRGB, pass, pow, sample, screenCoordinate,
  screenUV, sin, smoothstep, texture, uniform, unpackRGBToNormal, uv, vec2, vec3, vec4, velocity,
} from './tsl';
import { exp2, passTexture, select } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { rtt } from 'three/tsl';
import { ExposureClock, response } from './meter';
import { reflectedStreet, Ripples, streetNormal } from './light/reflections';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** the most the eye opens or closes, in stops */
export const EYE = 1.5;
/** middle grey the eye would like to see: far under the usual 0.18, because this city is dark on purpose */
export const KEY = .057;

export const DARK = {
  exposure: 1.32, contrast: .63, saturation: 1.0, glow: .156, glowFrom: 2, corners: .46, grain: 1, eye: .86,
  shadow: [.8, 1.0, 1.16] as const, light: [1.04, 1.0, .95] as const,
};

/** How many stops the eye moves for a picture whose average is `mean`. The shader does the same sum. */
export const stops = (mean: number, share = DARK.eye): number => Math.max(-EYE, Math.min(EYE, Math.log2(KEY / Math.max(1e-4, mean)) * share));

/** The share of its way the eye goes in one step, opening and closing. `held`: 0 as always, 1 keeps the opening it has. Its first
 *  reading is taken whole, held or not: before it, it has none to keep. */
export const eyeRates = (dt: number, first: boolean, held = 0): [open: number, close: number] => { const free = 1 - Math.max(0, Math.min(1, held)); return first ? [1, 1] : [response(dt, false) * .35 * free, response(dt, true) * .35 * free]; };

const W = 16, H = 10;
const small = (w: number, h: number, name: string): THREE.RenderTarget => { const t = new THREE.RenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.name = name; return t; };

/** Reads the picture's average brightness into one pixel that follows it slowly, all on the graphics chip. */
class Eye extends THREE.Node {
  static get type(): string { return 'DarkEye'; }
  private readonly patch = small(W, H, 'Eye • reading'); private last = small(1, 1, 'Eye • last'); private next = small(1, 1, 'Eye • now');
  private readonly rate = uniform(new THREE.Vector2(1, 1)); private readonly before: N = texture(this.last.texture); private readonly result: N = passTexture(this as N, this.next.texture);
  private readonly read = new THREE.NodeMaterial(); private readonly follow = new THREE.NodeMaterial(); private readonly quad = new THREE.QuadMesh(this.read);
  private readonly clock = new ExposureClock(); private state: N; private first = true; held = 0;
  anew(): void { this.first = true; }
  /** seconds of the game not yet seen; null: nobody tells it */ past: number | null = null;
  override dispose(): void { this.patch.dispose(); this.last.dispose(); this.next.dispose(); this.read.dispose(); this.follow.dispose(); super.dispose(); }
  constructor(private readonly scene: N, private readonly base: N) { super('vec4'); this.updateBeforeType = THREE.NodeUpdateType.FRAME; }
  override setup(builder: N): N {
    this.read.fragmentNode = Fn(() => {
      const here: N = uv(), sum = float(0).toVar();
      for (const [x, y] of [[-.34, -.16], [.24, -.31], [-.21, .36], [.31, .18]]) sum.addAssign(log2(clamp(luminance(this.scene.sample(here.add(vec2(x / W, y / H))).rgb).mul(this.base), .0006, 1.2)));
      const weight = float(1).sub(length(here.sub(.5)).mul(.9));
      return vec4(sum.mul(.25).mul(weight), weight, 0, 1);
    })();
    this.follow.fragmentNode = Fn(() => {
      const sum = vec2(0).toVar(), patch: N = texture(this.patch.texture);
      for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) sum.addAssign(patch.sample(vec2(x / W, y / H)).xy);
      // (What is kept here from one picture to the next and is no number would stay for good: after one step of time that was none the square stayed a sixth too dark. Such a value counts as none, and the eye starts anew)
      const reads = float(Math.log2(KEY)).sub(sum.x.div(max(sum.y, .01))).toVar(), want = (select as N)(reads.abs().lessThan(100), reads, float(0)).clamp(-EYE * 2.5, EYE * 2.5).toVar(), had = this.before.sample(vec2(.5)).x.toVar(), old = (select as N)(had.abs().lessThan(100), had, want);
      return vec4(mix(old, want, mix(this.rate.x, this.rate.y, smoothstep(-.1, .1, old.sub(want)))), 0, 0, 1);
    })();
    builder.getNodeProperties(this).source = this.scene;
    return this.result;
  }
  override updateBefore(frame: N): undefined {
    const { renderer } = frame;
    this.state = THREE.RendererUtils.resetRendererState(renderer, this.state);
    const wall = this.clock.read(frame.time, frame.deltaTime ?? 1 / 60), dt = this.past ?? wall; if (this.past !== null) this.past = 0;
    (this.rate.value as THREE.Vector2).set(...eyeRates(dt, this.first, this.held));
    this.before.value = this.last.texture; this.result.value = this.next.texture;
    this.quad.material = this.read; renderer.setRenderTarget(this.patch); this.quad.render(renderer);
    this.quad.material = this.follow; renderer.setRenderTarget(this.next); this.quad.render(renderer);
    [this.last, this.next] = [this.next, this.last]; this.first = false;
    THREE.RendererUtils.restoreRendererState(renderer, this.state);
  }
}

const LUMA = vec3(.2126, .7152, .0722);
/** the ACES fit, one channel or three */
const film = (x: N): N => clamp(x.mul(x.mul(2.51).add(.03)).div(x.mul(x.mul(2.43).add(.59)).add(.14)), 0, 1);

/** Light to picture. `tone` holds the numbers above as uniforms, so that a place may lean them. */
export function darkGrade(light: N, tone: Record<'contrast' | 'saturation' | 'corners' | 'shadow' | 'light', N>): N {
  return Fn(() => {
    const c = light.mul(.62).toVar();
    const peak = max(c.r, max(c.g, c.b));
    c.assign(mix(film(c), c.mul(film(peak).div(max(peak, 1e-4))), .6));
    // contrast by brightness in the darks, so that a dark red stays red and does not go magenta
    const l = dot(c, LUMA), each = c.mul(c).mul(c.mul(-2).add(3)), all = c.mul(l.mul(l.mul(-2).add(3)));
    c.assign(mix(c, mix(all, each, smoothstep(.16, .42, l)), tone.contrast));
    const now = dot(c, LUMA).toVar();
    c.assign(mix(vec3(now), c, tone.saturation));
    c.mulAssign(mix(tone.shadow, tone.light, smoothstep(.02, .42, now)));
    c.mulAssign(max(now.sub(.66), 0).add(1));
    const r = length(screenUV.sub(.5).mul(vec2(1.05, .95)));
    c.mulAssign(float(1).sub(smoothstep(.32, .86, r).mul(tone.corners)));
    return pow(clamp(c, 0, 1), vec3(1 / 2.2));
  })();
}

export interface DarkOpts { phone?: boolean; shade?: boolean; glow?: boolean; grade?: boolean; steady?: boolean;
  /** haze over the scene: given the light so far and the depth picture, gives the light behind the haze */
  haze?: (light: N, depth: N) => N }

export interface Dark { pipeline: THREE.RenderPipeline; tone: Record<string, N>; scenePass: N; ripples?: Ripples; /** the picture the eye measures by how bright it is; null: it has no eye */ reads: N | null; clear(m: THREE.Material): void; render(): void;
  /** Keeps the eye as open as it is, when a light goes out: else it opens and gives the light back. 1 holds it, 0 lets it go, and
   *  between them it follows slowly, as eyes get used to the dark. Whoever holds it lets it go. Not before the place is
   *  loaded and has been looked at: held on a half-made, dark picture it stays wide open and all burns out. */
  hold(much: number): void;
  /** The next reading is taken whole, like the first. For when what the eye saw until now was no picture: half a place, or none. */
  anew(): void;
  /** Seconds of the game since the last picture, for the eye. Never told, it goes by the clock on the wall, and a still is brighter or darker by how busy the machine was */
  tick(dt: number): void;
  /** The place is closed: every picture made for it goes from the card. three frees none of them by itself */
  /** nobody looks at it for a while: its pictures leave the graphics card (120 MB at 1440 x 900), and are made again with the next one drawn */
  rests(): void;
  dispose(): void }

export function darkPicture(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera, o: DarkOpts = {}): Dark {
  const pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputColorTransform = false;
  const tone: Record<string, N> = { exposure: uniform(DARK.exposure), contrast: uniform(DARK.contrast), saturation: uniform(DARK.saturation), corners: uniform(DARK.corners), grain: uniform(DARK.grain), eye: uniform(DARK.eye),
    shadow: uniform(new THREE.Vector3(...DARK.shadow)), light: uniform(new THREE.Vector3(...DARK.light)), time: uniform(0), cap: uniform(0) };
  const steady = o.steady !== false && !o.phone, shade = o.shade !== false && !o.phone;
  const reflects = steady && shade && (camera as THREE.PerspectiveCamera).isPerspectiveCamera;
  const ripples = reflects ? new Ripples() : undefined;
  const deep = renderer.reversedDepthBuffer ? { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) } : {};
  const scenePass: N = pass(scene, camera, steady || shade ? deep : { samples: 4, ...deep });
  let nothing: N = null; const made: N[] = [scenePass];
  if (steady || shade) {
    const outs: Record<string, N> = { output, ...(steady ? { velocity } : {}), ...(shade ? { normal: reflects ? streetNormal() : packNormalToRGB(normalView) } : {}) }, targets: N = mrt(outs), zero: Record<string, N> = {};
    // glow, rain and steam must not write their own slopes over the wall behind them (bible 1.7)
    for (const k of Object.keys(outs)) if (k !== 'output') { targets.setBlendMode(k, new (THREE as N).BlendMode(THREE.MaterialBlending)); zero[k] = vec4(0); }
    zero.output = output;
    nothing = mrt(zero);
    scenePass.setMRT(targets);
  }
  const depth = scenePass.getTextureNode('depth');
  let light: N = scenePass.getTextureNode('output');
  if (shade) {
    const slopes = scenePass.getTextureNode('normal');
    const corner: N = ao(depth, sample((u: N) => unpackRGBToNormal(slopes.sample(u))) as N, camera);
    corner.resolutionScale = .5; corner.samples.value = 8; corner.useTemporalFiltering = steady;
    corner.radius.value = 1.1; corner.thickness.value = 1.4; corner.distanceExponent.value = 1.4;
    if (ripples) {
      tone.reflections = uniform(1);
      light = vec4(reflectedStreet(camera as THREE.PerspectiveCamera, light, depth, slopes, tone.reflections, ripples), 1);
    }
    // what glows casts no shade on itself
    made.push(corner); light = vec4(light.rgb.mul(mix(corner.getTextureNode().r, float(1), smoothstep(.6, 2.4, luminance(light.rgb)))), 1);
  }
  if (o.haze) light = vec4(o.haze(light.rgb, depth), 1);
  // (one runaway dot on a thin wire, and the glow lays white over half the screen. The brightest lamp is about 44: nothing real is above four times that.
  // On a phone nothing smooths over time and swallows what is left, so there it is cut lower)
  tone.cap!.value = steady ? 176 : 64; light = vec4(min(max(light.rgb, 0), tone.cap), 1);
  let still: N = light;
  if (steady) { /* (three would make this picture itself, with a depth nobody reads, and keep it on the card when the place is gone) */ const now: N = rtt(light, null as never, null as never, { depthBuffer: false, type: THREE.HalfFloatType } as never); made.push(now); const over: N = traa(now, depth, scenePass.getTextureNode('velocity'), camera as THREE.PerspectiveCamera); made.push(over); still = over.getTextureNode(); }
  /* (the eye reads its brightness out of a picture. Without haze there was none on a phone: nothing was read, and nobody saw it but in the console) */ else if (o.haze || o.grade !== false) made.push(still = rtt(light, null as never, null as never, { depthBuffer: false, type: THREE.HalfFloatType } as never));
  const halo: N = o.glow === false ? null : bloom(still, DARK.glow, .72, DARK.glowFrom);
  // (in the sun every wall is brighter than `glowFrom`, and the glow of all of them is a veil: such a place starts it higher)
  if (halo) { made.push(halo); tone.glow = halo.strength; tone.glowFrom = halo.threshold; }
  let seen: N = halo ? still.rgb.add(halo.rgb) : still.rgb;
  let eye: Eye | null = null;
  if (o.grade === false) { seen = pow(clamp(seen, 0, 1), vec3(1 / 2.2)); }
  else {
    made.push(eye = new Eye(still, tone.exposure));
    const open = exp2(clamp((eye as N).x.mul(tone.eye), -EYE, EYE));
    seen = darkGrade(seen.mul(tone.exposure).mul(open), tone as never);
    const speck = fract(sin(dot(screenCoordinate.xy.add(fract(tone.time).mul(61)), vec2(12.9898, 78.233))).mul(43758.5453)).sub(.5);
    const l = dot(seen, LUMA);
    const grained = (c: N): N => c.add(speck.mul(l.mul(.05).add(.012)).mul(float(1).sub(smoothstep(.3, .75, l).mul(.85))).mul(tone.grain));
    seen = steady ? grained(seen) : seen;
    if (!steady) { const last: N = rtt(vec4(seen, 1), null as never, null as never, { depthBuffer: false } as never); made.push(last); seen = grained((fxaa(last) as N).rgb); }
  }
  pipeline.outputNode = vec4(seen, 1);
  return { pipeline, tone, scenePass, ripples, reads: eye && still, hold(much) { if (eye) eye.held = much; }, anew() { eye?.anew(); }, tick(dt) { if (eye) eye.past = (eye.past ?? 0) + dt; }, rests() { for (const n of made) if (n !== eye) for (const v of Object.values(n).flat()) if ((v as THREE.RenderTarget | null)?.isRenderTarget) (v as THREE.RenderTarget).dispose(); }, dispose() { for (const n of made) n.dispose(); pipeline.dispose(); }, clear(m) { if (!nothing) return;
      // only while the picture is drawn: a mirror or a sky box has no slopes and speeds to leave alone
      Object.defineProperty(m, 'mrtNode', { configurable: true, get: () => (renderer.getMRT() ? nothing : null) }); }, render() { tone.time.value = (tone.time.value + .37) % 97; pipeline.render(); } };
}
