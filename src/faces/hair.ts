// Hair strips. Each strip shows one column of a picture of locks: locks.webp, or cards.webp for a head with `cards`,
// whose strips carry some fifty painted hairs each. In locks.webp the last column is a single plain hair;
// in the cards' mesh columns six and seven mark the inner layer and the solid brow and lash hairs.
// Light runs along a hair, not off a flat face: one clear streak near the root side and a wider, tinted one past it.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Face } from './own';
import { FaceMaterial, once, own, shadowMoves } from './own';
import { Ground } from './sway';
import { workwear } from '../look/light/workwear';
import { festival } from './festival';

const { attribute, clamp, diffuseColor, dot, float, floor, Fn, fract, max, mix, mx_noise_float, normalView, positionLocal, positionPrevious, positionViewDirection, pow, smoothstep, sqrt, step, tangentLocal, texture, textureLevel, transformNormalToView, varying, vec2, vec3, PI } = t;

class HairLight extends THREE.PhysicalLightingModel {
  /** `hair`: how much of the light this very hair throws back, so that a streak falls apart into threads */
  constructor(private readonly along: N, private readonly shift: N, private readonly wet: N, private readonly open: N, private readonly hair: N, private readonly loose?: N) { super(); }
  override direct(data: N): void {
    const { lightDirection: L, lightColor, reflectedLight } = data;
    const n = normalView, lit = clamp(dot(n, L).add(.35).div(1.35), 0, 1), half = L.add(positionViewDirection).normalize();
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb).mul(lit).div(PI));
    const streak = (by: number, tight: N): N => { const a = this.along.add(n.mul(this.shift.add(by))).normalize(), c = dot(a, half); return pow(sqrt(max(float(1).sub(c.mul(c)), 0)), tight).mul(smoothstep(-1, 0, c)); };
    const back = clamp(dot(L.negate(), positionViewDirection), 0, 1);
    // Only warm backlight narrows the band. Four times the exponent halves its angular width.
    const warmth = lightColor.r.sub(max(lightColor.g, lightColor.b)).div(max(lightColor.r, .0001));
    const lantern = this.loose ? smoothstep(.36, .59, warmth).mul(smoothstep(.01, .14, back)) : float(0);
    const rim = mix(1, smoothstep(.16, .78, t.abs(dot(n, positionViewDirection))).oneMinus(), lantern);
    const shine = streak(-.09, mix(60, 190, this.wet)).mul(mix(.02, .07, this.wet));
    const tinted = streak(.10, mix(26, 104, lantern)).mul(mix(.022, .06, this.wet));
    if (this.loose) {
      const tint = vec3(.19, .10, .095).mul(tinted).mul(lit).mul(this.open);
      const scatter = vec3(1, .61, .42).mul(back.mul(back)).mul(.08);
      reflectedLight.directSpecular.addAssign(lightColor.mul(tint.add(scatter)).mul(rim).mul(this.loose).mul(this.hair));
    }
    const through = pow(back, 6).mul(1.1);
    reflectedLight.directSpecular.addAssign(lightColor.mul(this.hair).mul(vec3(shine).add(diffuseColor.rgb.mul(4).mul(tinted.add(through)))).mul(lit).mul(this.open));
  }
}

class HairMaterial extends FaceMaterial {
  lighting: THREE.LightingModel | null = null;
  override setupLightingModel(): THREE.PhysicalLightingModel { return this.lighting as unknown as THREE.PhysicalLightingModel; }
}

type V3 = [number, number, number];
export interface HairLook { cards?: boolean; /** the colour of the single hairs that have gone grey among dark ones: many in the locks the baker marks, a few in the others */ grey?: V3; /** 0..1: how far the locks share one brightness, so that only the single hairs differ (short hair) */ even?: number; root?: [number, number, number]; tip?: [number, number, number]; /** hair combed to one side: the middle of the skull and the place it is bound (mm) */ bound?: [V3, V3]; /** how dark the shell under the locks is, 1 as bright as they are */ under?: number }

/** Hair finer than a pixel. Where the picture gathers frames (it then asks where each point was before) every pixel is hair or none,
 *  another choice each frame, and the frames make the half tones. A phone's picture gathers none: there that is a scatter of bright
 *  specks, so its four samples a pixel carry the half tone. The picture being drawn decides, not whoever puts the head on. */
function thinned(m: HairMaterial, hard: N, half: N): void {
  const either = (a: N, b: N): N => Fn((builder: N) => (builder.needsPreviousData() ? a : b))();
  m.alphaToCoverage = true; m.maskNode = either(hard, half.greaterThan(0)); m.opacityNode = either(float(1), half);
}

// The painted brow already carries the colour of a mass of hairs. Drawing a
// tenth-of-a-pixel strip across it as one black pixel flickers as he talks.
// strip.x spans one individual hair, so its change is hairs per pixel.
function browCoverage(strip: N, single: N): N {
  const p = t.positionGeometry, front = smoothstep(-.045, -.025, p.z);
  const brow = smoothstep(.005, .011, p.y).mul(smoothstep(.038, .031, p.y)).mul(front);
  return single.mul(brow).mul(smoothstep(2.5, 6, t.fwidth(strip.x))).oneMinus().toVar('browCoverage');
}

// Both hair layouts put the lashes in the solid column with shade zero.
// Their strips are only .1 mm wide. At a fraction of a pixel the unlit
// black strip otherwise crawls down the lower lid as a dotted line.
function lashes(strip: N, solid: N): { roots: N; coverage: N; colour(base: N): N } {
  const p = t.positionGeometry, width = t.fwidth(strip.x);
  const band = smoothstep(-.013, -.008, p.y).mul(smoothstep(.013, .008, p.y)).mul(smoothstep(-.009, -.002, p.z));
  const roots = solid.mul(step(strip.w, .003)).mul(band);
  // The lower hairs are finer. The stored ribbons are broad enough for
  // an upper lash. Resolve a narrower filament within each, widening
  // the edge filter to a pixel as the camera pulls away.
  const lower = smoothstep(.1, -.21, attribute('tangent', 'vec4').y);
  const radius = lower.mul(-.145).add(.443);
  const aa = clamp(width.mul(.46), .03, .43);
  const edge = t.abs(strip.x.sub(.5));
  const fibre = smoothstep(radius.add(aa), radius.sub(aa), edge).toVar('lashFibre');
  const coverage = mix(1, smoothstep(5, 2.6, width).mul(fibre), roots).toVar('lashCoverage');
  // A partly covered sample on the lower lid returns more skin light.
  const through = roots.mul(smoothstep(.24, 1.95, width)).mul(lower.mul(.41).add(.36));
  return { roots, coverage, colour: base => mix(base, vec3(.21, .098, .061), through) };
}

const v3 = (get: (f: Face) => readonly number[]): N => own(new THREE.Vector3(), once((f) => new THREE.Vector3(...get(f)))), n1 = (get: (f: Face) => number): N => own(0, get);
/** how a head's hair looks, read from the head that is drawn (own.ts) */
const look = { grey: v3((f) => f.look.hair?.grey ?? [0, 0, 0]), greys: n1((f) => (f.look.hair?.grey ? 1 : 0)), even: n1((f) => f.look.hair?.even ?? 0), under: n1((f) => f.look.hair?.under ?? .42), bound: n1((f) => (f.look.hair?.bound ? 1 : 0)) };
const LOCKS: { root: V3; tip: V3 } = { root: [.0085, .0066, .0058], tip: [.021, .0145, .011] }, CARDS: { root: V3; tip: V3 } = { root: [.0095, .007, .0074], tip: [.0155, .0108, .011] };
const all = new Map<THREE.Texture, THREE.Material>();
/** the hair of every head whose locks are cut from the same picture. Only one that lies on clothes of its own (`over`) has a material to itself */
export function hairMaterial(sheet: THREE.Texture, cards: boolean, over: Ground | null = null): THREE.Material {
  if (over) return makeHair(sheet, cards, over);
  let m = all.get(sheet); if (!m) all.set(sheet, (m = makeHair(sheet, cards, null))); return m;
}
function makeHair(sheet: THREE.Texture, cards: boolean, over: Ground | null): THREE.Material {
  const wet = n1((f) => f.today.wet.value + (workwear(f.group?.parent)?.brow ?? 0));
  const m = new HairMaterial({ side: THREE.DoubleSide, metalness: 0 }), strip = attribute('strip', 'vec4'); m.name = cards ? 'head: hair' : 'head: older hair';
  const along = transformNormalToView(varying(tangentLocal)).normalize();
  m.emissiveNode = festival('hair', along);
  if (over) { // no point of it goes under the clothes it lies on
    const lifted = (p: N): N => vec3(p.x, max(p.y, textureLevel(over.picture(), p.xz.sub(vec2(over.x0, over.z0)).div(over.cell).add(.5).div(vec2(over.wide, over.deep)), 0).r.add(Ground.CLEAR)), p.z);
    m.positionNode = Fn((builder: N) => {
      // and where it was one frame ago, or a picture that gathers frames mixes it with the wrong place
      if (builder.needsPreviousData()) positionPrevious.assign(lifted(positionPrevious.toVar()));
      return lifted(positionLocal);
    })();
  }
  if (cards) {
    dressCards(m, strip, along, sheet, wet); m.castShadowPositionNode = shadowMoves(m.positionNode as N);
    return m;
  }
  const column = floor(strip.z.mul(7).add(.5)), one = smoothstep(6.4, 6.6, column);
  const lock = texture(sheet, vec2(column.add(mix(strip.x.mul(.94).add(.03), .5, one)).div(8), strip.y.mul(.98).add(.01)));
  const shade = strip.w, lash = lashes(strip, one);
  let bright: N = lock.r, deep: N = lock.g;
  // the shell under the locks (the only plain piece with no shade of its own) shows hair combed the same way, if it is bound
  const comb = once((f) => { const [m0, m1] = f.look.hair?.bound ?? [[0, 18, -88], [0, 76, -152]], mid = new THREE.Vector3(...m0), to = new THREE.Vector3(...m1).sub(mid).normalize(), a = new THREE.Vector3(0, 1, 0).cross(to).normalize(); return { mid, to, a, b: to.clone().cross(a) }; }), way = (k: 'mid' | 'to' | 'a' | 'b'): N => own(new THREE.Vector3(), (f) => comb(f)[k]);
  const d = attribute('position', 'vec3').mul(1000).sub(way('mid')), round = vec2(dot(d, way('a')), dot(d, way('b'))).add(1e-6).normalize(), on = one.mul(step(shade, .003)).mul(look.bound).mul(lash.roots.oneMinus()), slow = dot(d, way('to')).mul(.012);
  const fine = mx_noise_float(vec3(round.mul(150), slow)).mul(.6).add(mx_noise_float(vec3(round.mul(48), slow)).mul(.6)).add(.5).clamp(0, 1);
  bright = mix(bright, fine.mul(.85).add(.1), on); deep = mix(deep, smoothstep(.1, .6, fine).mul(.75).add(.1), on);
  // its edge along the brow is no edge: it thins out hair by hair
  const thread = mx_noise_float(vec3(round.mul(210), slow.mul(.35))).mul(.5).add(.5), cover0 = mix(1, .28, on), cover = mix(1, smoothstep(-.12, .12, strip.y.mul(1.25).sub(thread.mul(.95)).sub(.06)), on);
  const colour = mix(v3((f) => f.look.hair?.root ?? LOCKS.root), v3((f) => f.look.hair?.tip ?? LOCKS.tip), smoothstep(.1, 1, strip.y).mul(.6).add(shade.mul(.4)));
  const under = mix(1, look.under, on); // the shell lies in the shadow of the locks
  m.colorNode = lash.colour(colour.mul(under).mul(bright.mul(bright).mul(.85).add(.06)).mul(deep.mul(.75).add(.25)));
  const there = mix(lock.a, cover, one), brow = browCoverage(strip, one).mul(lash.coverage);
  thinned(m, there.mul(brow).greaterThan(.42), smoothstep(.08, t.fwidth(there).add(.0801), there).mul(brow));
  m.roughnessNode = mix(.62, .4, wet);
  m.specularIntensityNode = float(.25);
  m.aoNode = deep.mul(.5).add(.5);
  // no even sheen: each lock is as wet as it happens to be, and shines at its own height
  const damp = wet.mul(smoothstep(.35, .95, fract(shade.mul(7.13).add(column.mul(.37)))).mul(.85).add(.15)).mul(under);
  m.lighting = new HairLight(along, bright.sub(.5).mul(.30).add(shade.sub(.5).mul(.26)), damp, deep.mul(.7).add(.3).mul(cover0), pow(bright.clamp(0, 1), 2.6).mul(2.6).add(.05)) as unknown as THREE.LightingModel; m.castShadowPositionNode = shadowMoves(m.positionNode as N);
  return m;
}


// Turn each loose hair across the view after skinning. Give the rasterizer a pixel
// of width and carry the fraction it actually covers into the temporal cut.
function spreadSingles(m: HairMaterial, strip: N): N {
  const area = t.varyingProperty('float'), grounded = m.positionNode;
  m.positionNode = Fn((builder: N) => {
    const p = (grounded ?? positionLocal).toVar();
    area.assign(1);
    t.If(strip.z.mul(255).greaterThan(159.5), () => {
      const view = t.modelViewMatrix, projection = t.cameraProjectionMatrix;
      const eye = view.mul(t.vec4(p, 1));
      const focal = t.abs(projection.element(1).y).mul(t.screenSize.y).mul(.5);
      const scale = t.length(view.element(0).xyz);
      const pixel = t.abs(projection.mul(eye).w).div(max(focal.mul(scale), .0001));
      const radius = strip.x.mul(255).sub(128).div(640000);
      const width = t.abs(radius).mul(2).div(max(pixel, .0000001));
      area.assign(smoothstep(.10, .26, width).mul(clamp(width, 0, 1)));
      const sight = builder.camera.isOrthographicCamera ? vec3(0, 0, 1) : eye.xyz.negate().normalize();
      const local = t.vec4(sight, 0).mul(view).xyz.normalize();
      const side = t.cross(tangentLocal, local);
      const across = side.div(max(t.length(side), .0001));
      const original = t.cross(tangentLocal, t.normalLocal).mul(radius);
      const delta = across.mul(max(t.abs(radius), pixel.mul(.5)).mul(t.sign(radius))).sub(original);
      p.addAssign(delta);
      if (builder.needsPreviousData()) positionPrevious.addAssign(delta);
    });
    return p;
  })();
  return area;
}

function dressCards(m: HairMaterial, strip: N, along: N, atlas: THREE.Texture, wet: N): void {
  const code = strip.z.mul(255).add(.5), column = floor(code.div(16)), shade = strip.w, tone = mix(shade, .55, look.even);
  const gone = mix(smoothstep(.84, .92, shade), .55, look.even); // how grey the lock is
  const density = clamp(code.sub(column.mul(16)).sub(.5).div(15), 0, 1);
  const is = (id: number): N => step(t.abs(column.sub(id)), .5);
  const fill = is(6), solid = is(7), lock = is(8), baby = is(9), thread = step(8.5, column);
  const uv = vec2(t.min(column, 6).add(strip.x).div(7), strip.y);
  // Keep the filter inside the column's padding.
  const limit = (d: N): N => d.div(max(1, t.length(d).mul(56)));
  const dx = t.dFdx(uv), dy = t.dFdy(uv);
  const texel = texture(atlas, uv).grad(limit(dx), limit(dy));
  const root = mix(1, smoothstep(.04, .35, strip.y), is(5));
  const area = texel.a.mul(root).mul(density);
  const alpha = mix(area, smoothstep(0, 1, strip.y).mul(density), fill);
  const width = clamp(t.fwidth(alpha).mul(.48), .085, .32);
  const cut = mix(.46, .31, smoothstep(2, 4, column)).add(fill.mul(.15));
  const sharp = smoothstep(cut.sub(width), cut.add(width), alpha);
  // As hairs become smaller than a pixel preserve the area measured by the mip filter.
  const footprint = t.length(vec2(dx.x, dy.x)).mul(1792);
  const unresolved = smoothstep(3, 19, footprint).mul(fill.oneMinus());
  const areaWeight = mix(.08, 1, unresolved);
  const covered = mix(mix(sharp, alpha, areaWeight), 1, solid.add(thread));
  const lash = lashes(strip, solid);
  const coverage = covered.mul(spreadSingles(m, strip)).mul(browCoverage(strip, solid)).mul(lash.coverage);
  const pixel = t.screenCoordinate.xy;
  const grid = pixel.add(vec2(pixel.y, pixel.x.negate()).mul(shade));
  const noise = t.interleavedGradientNoise(grid.add(vec2(shade.mul(157), shade.mul(391))));
  // Visit every eighth in eight frames, then shift within each eighth over the TRAA cycle.
  const phase = float(t.frameId.mod(t.uint(32)));
  const frame = phase.mod(8), cycle = floor(phase.div(8));
  const stride = mix(3, 5, step(.5, fract(shade.mul(23.17))));
  const turn = floor(fract(shade.mul(15.17)).mul(4)).mul(2);
  const bin = floor(noise.mul(8)).add(frame.mul(stride)).add(cycle.mul(turn)).mod(8);
  const offset = t.interleavedGradientNoise(grid.add(bin.mul(5.588238)).add(shade.mul(77)));
  const jitter = fract(offset.add(cycle.mul(.25)));
  const residual = noise.sub(.5).mul(.25);
  thinned(m, coverage.greaterThan(bin.add(jitter).mul(.125)), mix(clamp(coverage.add(residual), 0, 1), coverage, step(1, coverage)).mul(step(.0001, coverage)));
  m.maskShadowNode = coverage.greaterThan(noise);

  const { even } = look, value = mix(mix(texel.r, even.mul(.09).add(.46), fill), .7, solid);
  const glint = mix(texel.g, shade, thread);
  const fibre = mix(mix(texel.b, shade, thread), .7, solid);
  const dark = mix(v3((f) => f.look.hair?.root ?? CARDS.root), v3((f) => f.look.hair?.tip ?? CARDS.tip), smoothstep(.1, 1, strip.y).mul(.6).add(tone.mul(.4)));
  const colour = mix(dark, look.grey, smoothstep(0, .22, fibre.sub(mix(.66, .30, gone))).mul(mix(.55, 1, gone)).mul(solid.add(fill).oneMinus()).mul(look.greys));
  // white hair passes the light on: less dark between the locks, and its fine hairs are white as well
  const light = ([r, g, b]: V3 = [0, 0, 0]): number => r * .3 + g * .59 + b * .11, paler = (f: Face): number => Math.max(0, Math.min(1, (light(f.look.hair?.root) - .15) / .4)), pale = n1(paler);
  const deep = mix(float(.52).add(tone.mul(.48)), even.mul(.22).add(.5), fill), depth = mix(deep, 1, pale.mul(.55));
  const black = mix(value.mul(value).mul(.98).add(.17).mul(depth), .4765, solid), bright = mix(black, mix(value.mul(.55).add(.38).mul(depth), .75, solid), pale);
  const strand = mix(colour.mul(bright), colour.mul(.41), thread);
  // (evenly grey hair has grey fine hairs along its edge too, long before it is white)
  const grown = n1((f) => (f.look.hair?.even ? Math.max(paler(f), Math.min(1, (light(f.look.hair.root) - .03) / .1)) : paler(f)));
  const fine = mix(vec3(.039, .020, .014), v3((f) => f.look.hair?.root ?? [0, 0, 0]).mul(.62), grown).mul(tone.mul(.8).add(.6));
  const tips = smoothstep(.38, .98, strip.y).mul(lock.add(is(10))).mul(own(1, (_f, o) => (o.userData.play ? 0 : 1)));
  m.colorNode = lash.colour(mix(mix(strand, fine, baby), fine.mul(1.4), tips));
  m.aoNode = mix(depth, 1, solid.add(baby));
  m.specularIntensityNode = mix(depth.mul(.17), .25, solid);
  m.roughnessNode = mix(.62, .4, wet);

  const shift = fibre.sub(.5).mul(mix(.31, .30, solid)).add(shade.sub(.5).mul(mix(.18, .26, solid)));
  const gloss = mix(pow(glint, 3).mul(3.2).add(.055), .7 ** 2.6 * 2.6 + .05, solid);
  const damp = wet.mul(smoothstep(.35, .95, fract(shade.mul(7.13).add(column.mul(.37)))).mul(.85).add(.15));
  const loose = mix(.5, 1, smoothstep(1.5, 3.5, column)).mul(fill.add(solid).oneMinus());
  const open = mix(mix(depth, even.mul(.4).add(.025), fill), 1, solid);
  m.lighting = new HairLight(along, shift, damp, open, gloss, loose) as unknown as THREE.LightingModel;
}
