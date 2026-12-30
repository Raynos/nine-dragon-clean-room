// Skin. Light travels a little way under it, red furthest, so the edge of a shadow is soft and warm while pores stay
// sharp in the shine. Thin parts (ears, nose wings) let light through from behind. Two layers of shine: skin and oil.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Head } from './file';
import { FaceMaterial, once, own, Pictures, shadowMoves } from './own';
import { workwear } from '../look/light/workwear';
import { festival } from './festival';
import { folds, raised } from './strain';

const { abs, attribute, clamp, diffuseColor, dot, float, floor, fract, length, max, mix, mx_noise_float, normalMap, normalView, normalViewGeometry, normalize, positionGeometry, positionViewDirection, pow, sin, sign, smoothstep, step, vec2, vec3, uniform, PI } = t;

/** how far past the edge of light each colour reaches, and how much of the fine relief it feels */
// (twice as far looked soft beside a lamp, and orange under one: most lamps here hang overhead, and then half the face is the edge of a shadow)
const REACH = [.17, .075, .04], RELIEF = [.72, .48, .28];

/** `thin`: how much light comes through from behind (ears), 0 to 1; `less`: 1 soft skin, 0 none of it. For a head with maps in a layout of its own as well */
export class SkinLight extends THREE.PhysicalLightingModel {
  constructor(private readonly thin: N, private readonly less: N) { super(true); }
  override direct(data: N, builder: N): void {
    super.direct(data, builder);
    const { lightDirection: L, lightColor, reflectedLight } = data;
    const fine = dot(normalView, L), broad = dot(normalViewGeometry, L), w = vec3(...REACH).mul(this.less);
    const facing = mix(vec3(fine), vec3(broad), vec3(...RELIEF).mul(this.less));
    const soft = clamp(facing.add(w), 0, 2).div(w.add(1).mul(w.add(1)));
    reflectedLight.directDiffuse.addAssign(soft.sub(clamp(fine, 0, 1)).mul(lightColor).mul(diffuseColor.rgb).div(PI));
    const behind = pow(clamp(dot(normalize(L.add(normalViewGeometry.mul(.35))).negate(), positionViewDirection), 0, 1), 3).mul(.7).add(.12).mul(clamp(broad.negate().add(.3), 0, 1));
    reflectedLight.directDiffuse.addAssign(lightColor.mul(vec3(.62, .13, .05)).mul(behind.mul(this.thin).mul(.55)));
  }
}

class SkinMaterial extends FaceMaterial {
  thin: N = float(0);
  /** 1 is soft skin; less, and light travels less far under it */
  less: N = float(1);
  override setupLightingModel(): THREE.PhysicalLightingModel { return new SkinLight(this.thin, this.less); }
}

/** what a face can be given on the day: sun, dirt, wet */
export interface Wear { dirt: N; wet: N; sun: N; drops: N; /** the lips are this much more of each colour */ lips: N; /** short of sleep: darker under the eyes */ tired: N }
export const wear = (): Wear => ({ dirt: uniform(.5), wet: uniform(.35), sun: uniform(0), drops: uniform(0), lips: uniform(new THREE.Color(1, 1, 1)), tired: uniform(0) });

const at3 = (get: (h: Head['file']) => readonly number[]): N => own(new THREE.Vector3(), once((f) => new THREE.Vector3(...get(f.head.file))));
const day = { dirt: own(0, (f) => f.today.dirt.value), wet: own(0, (f) => f.today.wet.value + (workwear(f.group?.parent)?.brow ?? 0)), sun: own(0, (f) => f.today.sun.value), drops: own(0, (f) => f.today.drops.value + (workwear(f.group?.parent)?.brow ?? 0)), tired: own(0, (f) => f.today.tired.value), lips: own(new THREE.Color(), (f) => f.today.lips.value) };
let skin: THREE.Material | null = null, plain: THREE.Material | null = null;
/** the skin of every head (own.ts). `clay` shows the shape alone */
export const skinMaterial = (clay = false): THREE.Material => clay ? (plain ??= makeSkin(true)) : (skin ??= makeSkin(false));
function makeSkin(clay: boolean): THREE.Material {
  // `grain`, 0 to 1: clean, even skin has neither dirt nor stubble to break up the light, and looks like wax without this
  const m = new SkinMaterial(); m.name = 'head: skin';
  const pictures = new Pictures(), painted = pictures.add((f) => f.head.color, true), fine = pictures.add((f) => f.head.detail), mask = pictures.add((f) => f.head.mask), p = positionGeometry.mul(1000), today = day, grain = own(0, (f) => f.look.grain ?? 0), shut = own(new THREE.Vector2(), (f) => f.shut.value);
  const eyes = [at3((h) => h.eyes[0]), at3((h) => h.eyes[1])], seam = at3((h) => h.lips.seam), chin = at3((h) => h.lips.chin);
  const open = attribute('shade', 'float');
  let colour: N = painted.rgb;
  // blood under the skin: nose, cheeks, ears; dirt gathers where the skin is folded
  const blotch = mx_noise_float(p.mul(.055)).mul(.6).add(mx_noise_float(p.mul(.16)).mul(.4));
  colour = colour.mul(mix(vec3(1), vec3(1.05, .965, .95), smoothstep(-.3, .6, blotch)));
  // one face is not one colour: blood stands in the cheeks, the nose and the chin; the brow is yellower, the jaw and the hollow of the temple cooler
  const at = eyes[0], spot = (x: N, y: N, wide: number, high: number): N => smoothstep(1, .15, length(vec2(abs(p.x).sub(x).div(wide), p.y.sub(y).div(high)))).mul(smoothstep(-55, -25, p.z));
  const between = at.y.add(seam.y).div(2), blood = max(spot(at.x.add(8), between, 26, 22), spot(0, between.sub(5), 17, 18), spot(0, chin.y.add(8), 17, 14).mul(.6)), cool = smoothstep(at.x.add(14), at.x.add(40), abs(p.x)).mul(smoothstep(-70, -45, p.z)).mul(smoothstep(chin.y.sub(25), chin.y, p.y));
  colour = colour.mul(mix(vec3(1), vec3(1.07, .93, .90), blood.mul(blotch.mul(.28).add(.55)))).mul(mix(vec3(1), vec3(1.03, 1.01, .93), spot(0, at.y.add(42), 48, 26).mul(.7))).mul(mix(vec3(1), vec3(.93, .97, 1.0), cool.mul(.8)));
  // A pore is about half a millimetre across. Average each band as soon as it
  // gets smaller than a pixel, including on the cheek turning away from us.
  // The colour and oil must agree or the highlights still crawl as we move.
  const mm = max(length(t.dFdx(p)), length(t.dFdy(p))).toVar('skinFootprint');
  const pores = smoothstep(.16, .72, mm).oneMinus(), specks = smoothstep(.45, 1.8, mm).oneMinus(), veins = smoothstep(1.2, 4.8, mm).oneMinus();
  const grain1 = mx_noise_float(p.mul(vec3(1.7, 1.5, 1.7))), grain2 = mx_noise_float(p.mul(.62).add(4));
  const small = grain1.mul(pores), next = grain2.mul(specks), vessels = mx_noise_float(p.mul(.24).add(17));
  colour = colour.mul(small.mul(.11).add(next.mul(.09)).mul(grain).add(1)).mul(mix(vec3(1), vec3(1.05, .94, .92), smoothstep(-.25, .55, vessels).mul(grain).mul(veins)));
  const coarse = small.mul(.10).add(next.mul(.07)).add(.07).mul(grain); m.less = grain.mul(.5).oneMinus();
  const grime = smoothstep(.05, .75, mx_noise_float(p.mul(vec3(.05, .032, .05)).add(9)).mul(.55).add(mx_noise_float(p.mul(.21)).mul(.3)).add(float(1).sub(open).mul(.8))).mul(today.dirt);
  colour = mix(colour, colour.mul(vec3(.60, .49, .40)), grime.mul(.62));
  colour = colour.mul(mix(vec3(1), vec3(.97, .90, .74), today.sun));
  const mouth = smoothstep(1, .75, length(vec2(p.x.sub(seam.x).div(33), p.y.sub(seam.y).div(15)))).mul(smoothstep(1.55, 1.95, colour.r.div(max(colour.g, .004)))).mul(step(-30, p.z)); // (and not on the nape, which lies right behind them)
  colour = colour.mul(mix(vec3(1), today.lips, mouth));
  // a closed lid is painted from a sliver of skin: take its tone from the skin round it, a little darker and redder
  const soft = own(6, (f) => /* (as soft in a picture of half the size) */ Math.log2(((f.head.color.image as { width?: number } | undefined)?.width ?? 2048) / 32));
  for (const [i, c] of eyes.entries()) {
    const low = vec2(p.x.sub(c.x).div(17), p.y.sub(c.y.sub(14)).add(p.x.sub(c.x).mul(p.x.sub(c.x)).mul(-.012)).div(6.5));
    colour = colour.mul(mix(vec3(1), vec3(.80, .70, .74), smoothstep(1, .2, length(low)).mul(today.tired)));
    const off = p.sub(c).div(vec3(17, 10, 30)), on = smoothstep(1, .55, length(vec3(off.x, off.y.sub(.1), off.z.sub(.5).mul(.6)))).mul(i ? shut.y : shut.x);
    colour = mix(colour, painted.level(soft).rgb.mul(vec3(.80, .70, .66)).mul(blotch.mul(.12).add(1)), on.mul(.82));
  }
  const skin = folds(p, eyes, shut, seam, at3(h => h.lips['under nose']), blotch, today.tired);
  // Compression gathers colour and breaks up the wet reflection. A small
  // ribbon of oil remains on the projecting rim either side of the fold.
  const pocket = skin.pocket.mul(veins), oil = skin.oil.mul(veins);
  colour = colour.mul(mix(vec3(1), vec3(.92, .83, .81), pocket));
  // Under the straw hat only loose locks are separate geometry. The
  // swept roots meet the same hairline on the 2k and 20k heads. Anchor
  // the comb in millimetres so it also crosses the scalp's UV seam.
  // A negative height marks a tilted hard hat. It shades the forehead
  // but leaves the wearer's own fringe in place.
  const brim = own(0, f => f.look.hat ? f.look.hat.up * 1000 : -(workwear(f.group?.parent)?.peak ?? 0));
  const hard = step(brim, -.01), rim = abs(brim).add(p.x.mul(.13).mul(hard));
  const under = step(.01, abs(brim)).mul(smoothstep(rim.sub(85), rim.add(18), p.y)).toVar('underBrim');
  const side = smoothstep(31, 64, abs(p.x)), sweep = p.x.add(p.z.mul(.16)).sub(p.y.mul(.09));
  const lock = sin(sweep.mul(.54).add(blotch.mul(1.7))).mul(.6).add(sin(sweep.mul(.97)).mul(.4));
  const thread = sin(sweep.mul(8.3).add(lock.mul(3.1)).add(next)).mul(smoothstep(.56, .15, mm));
  const edge = p.y.sub(brim).add(side.mul(24)).add(lock.mul(2.4)).add(thread.mul(1.7)).add(blotch.mul(4));
  const roots = smoothstep(-3, 8, edge).mul(step(.01, brim)).toVar('wetRoots');
  // Above the winding the hair stays dry. Keep the pale reflection of
  // the exposed temples out of the small gap between the splints.
  const crown = roots.mul(smoothstep(brim.sub(6), brim.add(17), p.y)).toVar('boundRoots');
  const hairy = max(mask.b, roots);
  const black = vec3(.011, .0085, .0076).mul(lock.mul(.34).add(thread.mul(.19)).add(1));
  colour = mix(colour, black, roots);
  // The solid visor intercepts the ceiling tubes. The exposed cheek
  // still sees them, and the cut is soft across the socket.
  const shadow = smoothstep(rim.sub(42), rim.add(5), p.y).mul(hard).mul(smoothstep(-27, 0, p.z));
  colour = colour.mul(mix(vec3(1), vec3(.52, .48, .45), shadow));
  m.colorNode = pictures.use(clay ? vec3(.42, .39, .37) : colour.mul(own(new THREE.Color(), (f) => f.tint))); m.castShadowPositionNode = shadowMoves();
  // rain and sweat lie on the brow and the ridge of the nose
  const x = abs(p.x), brow = smoothstep(14, 30, p.y).mul(smoothstep(52, 30, x)), ridge = smoothstep(15, 6, x).mul(smoothstep(-52, -44, p.y)).mul(smoothstep(12, 0, p.y)), damp = max(brow, ridge).mul(max(today.wet.sub(.35), 0)).mul(1.6);
  // single drops standing on the skin, a few on the brow and the cheeks
  const cell = floor(p.xy.div(7.5)), any = (k: number): N => fract(sin(cell.x.mul(12.99).add(cell.y.mul(78.23)).add(k)).mul(4375.85)), away = p.xy.div(7.5).sub(cell).sub(vec2(any(1).mul(.6).add(.2), any(2).mul(.6).add(.2))).mul(7.5).mul(vec2(1, .8)), big = any(3).mul(.55).add(.5);
  const drop = smoothstep(1, .72, length(away).div(big)).mul(step(.62, any(4))).mul(smoothstep(-5, 8, p.z)).mul(smoothstep(-75, -55, p.y)).mul(smoothstep(10, 22, abs(p.y.add(8)))).mul(today.drops).mul(specks);
  const pearl = mix(.4, smoothstep(.52, .60, mx_noise_float(p.mul(vec3(.9, .55, .9))).mul(.5).add(.5)), specks);
  // The missing normal variation spreads the specular lobe at a distance.
  const spread = specks.oneMinus().mul(.035);
  m.roughnessNode = max(crown.mul(.79), clamp(fine.b.add(coarse).add(spread).add(pocket.mul(.085)).sub(oil.mul(.13)).sub(today.wet.mul(.10)).add(grime.mul(.12)).sub(damp.mul(.12)).sub(max(brow, ridge).mul(.07)).add(cool.mul(.05)).sub(drop.mul(.5)), .08, 1));
  m.metalness = 0; m.ior = 1.4;
  const slope = fine.rg.sub(.5).div(.7).mul(mix(.72, 1, specks)).mul(drop.oneMinus()).sub(away.div(big).mul(drop).mul(.75).mul(vec2(1, -1)));
  const fineNormal = normalMap(vec3(slope.negate(), 1).mul(.5).add(.5));
  const poreHeight = grain1.mul(.016).add(grain2.mul(.021)).mul(grain.mul(.64).add(.36)).toVar('skinPores');
  m.normalNode = raised(fineNormal, skin.height, veins, poreHeight, pores.mul(drop.oneMinus()).mul(hairy.oneMinus()));
  // A smaller patch of sky reaches the brow than the jaw. Keep the
  // direct sun and the strip admitted by a cut in the rim independent.
  const shade = max(open, .08).mul(under.mul(.48).oneMinus()).mul(crown.mul(.87).oneMinus());
  m.specularIntensityNode = shade.mul(hairy.mul(.55).oneMinus());
  m.clearcoatNode = today.wet.mul(mix(.45, 1, pearl)).add(damp.mul(.8)).add(drop).add(oil.mul(.32)).mul(smoothstep(.62, .34, fine.b)).mul(shade).mul(hairy.mul(.8).oneMinus());
  m.clearcoatRoughnessNode = mix(mix(.26, .17, damp).add(spread), .05, drop);
  m.aoNode = pow(shade, 1.15).mul(roots.mul(.47).oneMinus());
  // light comes through the ears alone. The mask also calls lids, lips and cheeks thin, since the hollows of the eyes and the mouth
  // lie behind them; but behind those is the rest of the head, and no lamp shines through that
  // (and a trace through the wings of the nose, which are as thin, for a light from the side: with more of it, a lamp at somebody's back burned like two coals in a dark face)
  const wing = length(p.sub(at3((h) => [0, (h.eyes[0][1] + h.eyes[1][1] + 2 * h.lips.seam[1]) / 4 - 4, Math.max(...h.eyes.map((e) => e[2])) + 21])).sub(vec3(sign(p.x).mul(16), 0, 0)).div(vec3(9, 9, 13)));
  m.thin = mask.g.mul(smoothstep(-28, -46, p.z)).mul(smoothstep(40, 52, x)).add(smoothstep(1, .35, wing).mul(.02));
  if (!clay) m.emissiveNode = festival('skin');
  return m;
}

/** Wet enamel diffuses part of the light across the crown. On the play mesh
 * the crown is a handful of triangles, otherwise lit in black and white. */
class ToothLight extends THREE.PhysicalLightingModel {
  override direct(data: N, builder: N): void {
    super.direct(data, builder);
    const facing = dot(normalView, data.lightDirection);
    const soft = clamp(facing.add(.62).div(1.62), 0, 1).mul(.82);
    data.reflectedLight.directDiffuse.addAssign(soft.sub(clamp(facing, 0, 1)).mul(data.lightColor).mul(diffuseColor.rgb).div(PI));
  }
}
class Teeth extends FaceMaterial {
  override setupLightingModel(): THREE.PhysicalLightingModel { return new ToothLight(); }
}
let teeth: THREE.Material | null = null;
/** the teeth of every head (own.ts) */
export const teethMaterial = (): THREE.Material => (teeth ??= makeTeeth());
function makeTeeth(): THREE.Material {
  // `open` is how far the lips are apart, 0 to 1: behind closed lips it is dark
  const m = new Teeth({ roughness: .43, metalness: 0, side: THREE.DoubleSide, name: 'head: teeth' }), z = positionGeometry.z.mul(1000), pictures = new Pictures(), open = own(0, (f) => f.mouth.value);
  // There is black between the individual teeth on the sheet. When one
  // incisor is three pixels across, the mip covers it and the black beside
  // it. Keep the ivory tint and soften its reflection under the lip.
  const c = pictures.add((f) => f.head.teeth, true).rgb, gum = smoothstep(.22, .53, c.r.sub(c.g).div(max(.016, c.r)));
  const small = smoothstep(.35, 1.5, max(length(t.dFdx(positionGeometry)), length(t.dFdy(positionGeometry))).mul(1000));
  const enamel = mix(c.mul(vec3(.72, .67, .61)), vec3(.26, .235, .204), small.mul(.82)).toVar('enamel');
  const front = smoothstep(-22, 10, z).mul(.78).add(.05), colour = mix(enamel, c.mul(vec3(.34, .23, .21)), gum);
  m.colorNode = pictures.use(mix(vec3(.075, .022, .018), colour.mul(front), open)); m.castShadowPositionNode = shadowMoves(); // lips that touch have a soft red shadow between them, not a slit
  m.specularIntensityNode = open.mul(front).mul(.18); m.aoNode = max(open, .55);
  m.envMapIntensity = .3;
  return m;
}
