// Skin. Light travels a little way under it, red furthest, so the edge of a shadow is soft and warm while pores stay
// sharp in the shine. Thin parts (ears, nose wings) let light through from behind. Two layers of shine: skin and oil.
import * as THREE from 'three/webgpu';
import { t, type N } from './tsl';
import type { Head } from './file';

const { abs, attribute, clamp, diffuseColor, dot, float, floor, fract, length, max, mix, mx_noise_float, normalMap, normalView, normalViewGeometry, normalize, positionGeometry, positionViewDirection, pow, sin, smoothstep, step, texture, vec2, vec3, uniform, PI } = t;

/** how far past the edge of light each colour reaches, and how much of the fine relief it feels */
const REACH = [.34, .15, .08], RELIEF = [.72, .48, .28];

class SkinLight extends THREE.PhysicalLightingModel {
  constructor(private readonly thin: N, private readonly less: number) { super(true); }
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

/** Any face can have this light: give it its own colour, normal and roughness, and in `thin` where light comes through. */
export class SkinMaterial extends THREE.MeshPhysicalNodeMaterial {
  thin: N = float(0);
  /** 1 is soft skin; less, and light travels less far under it */
  less = 1;
  override setupLightingModel(): THREE.PhysicalLightingModel { return new SkinLight(this.thin, this.less); }
}

/** what a face can be given on the day: sun, dirt, wet */
export interface Wear { dirt: N; wet: N; sun: N; drops: N; /** the lips are this much more of each colour */ lips: N; /** short of sleep: darker under the eyes */ tired: N }
export const wear = (): Wear => ({ dirt: uniform(.5), wet: uniform(.35), sun: uniform(0), drops: uniform(0), lips: uniform(new THREE.Color(1, 1, 1)), tired: uniform(0) });

/** `grain`, 0 to 1: clean, even skin has neither dirt nor stubble to break up the light, and looks like wax without this */
export function skinMaterial(head: Head, today: Wear, shut: N, clay = false, grain = 0): THREE.Material {
  const m = new SkinMaterial(), fine = texture(head.detail), mask = texture(head.mask), p = positionGeometry.mul(1000);
  const open = attribute('shade', 'float'), hairy = mask.b;
  let colour: N = texture(head.color).rgb;
  // blood under the skin: nose, cheeks, ears; dirt gathers where the skin is folded
  const blotch = mx_noise_float(p.mul(.055)).mul(.6).add(mx_noise_float(p.mul(.16)).mul(.4));
  colour = colour.mul(mix(vec3(1), vec3(1.05, .965, .95), smoothstep(-.3, .6, blotch)));
  let coarse: N = float(0);
  if (grain) { // pores and small vessels: tone and shine change from one millimetre to the next
    const small = mx_noise_float(p.mul(vec3(1.7, 1.5, 1.7))), next = mx_noise_float(p.mul(.62).add(4)), vessels = mx_noise_float(p.mul(.24).add(17));
    colour = colour.mul(small.mul(.11).add(next.mul(.09)).mul(grain).add(1)).mul(mix(vec3(1), vec3(1.05, .94, .92), smoothstep(-.25, .55, vessels).mul(grain)));
    coarse = small.mul(.10).add(next.mul(.07)).add(.07).mul(grain); m.less = 1 - .5 * grain;
  }
  const grime = smoothstep(.05, .75, mx_noise_float(p.mul(vec3(.05, .032, .05)).add(9)).mul(.55).add(mx_noise_float(p.mul(.21)).mul(.3)).add(float(1).sub(open).mul(.8))).mul(today.dirt);
  colour = mix(colour, colour.mul(vec3(.60, .49, .40)), grime.mul(.62));
  colour = colour.mul(mix(vec3(1), vec3(.97, .90, .74), today.sun));
  const seam = head.file.lips.seam, mouth = smoothstep(1, .75, length(vec2(p.x.sub(seam[0]).div(33), p.y.sub(seam[1]).div(15)))).mul(smoothstep(1.55, 1.95, colour.r.div(max(colour.g, .004)))).mul(step(-30, p.z)); // (and not on the nape, which lies right behind them)
  colour = colour.mul(mix(vec3(1), today.lips, mouth));
  // a closed lid is painted from a sliver of skin: take its tone from the skin round it, a little darker and redder
  for (const [i, c] of head.file.eyes.entries()) {
    const low = vec2(p.x.sub(c[0]).div(17), p.y.sub(c[1] - 14).add(p.x.sub(c[0]).mul(p.x.sub(c[0])).mul(-.012)).div(6.5));
    colour = colour.mul(mix(vec3(1), vec3(.80, .70, .74), smoothstep(1, .2, length(low)).mul(today.tired)));
    const off = p.sub(vec3(...c)).div(vec3(17, 10, 30)), on = smoothstep(1, .55, length(vec3(off.x, off.y.sub(.1), off.z.sub(.5).mul(.6)))).mul(i ? shut.y : shut.x);
    colour = mix(colour, texture(head.color).level(/* (as soft in a picture of half the size) */ Math.log2(((head.color.image as { width?: number } | undefined)?.width ?? 2048) / 32)).rgb.mul(vec3(.80, .70, .66)).mul(blotch.mul(.12).add(1)), on.mul(.82));
  }
  m.colorNode = clay ? vec3(.42, .39, .37) : colour;
  // rain and sweat lie on the brow and the ridge of the nose
  const x = abs(p.x), brow = smoothstep(14, 30, p.y).mul(smoothstep(52, 30, x)), ridge = smoothstep(15, 6, x).mul(smoothstep(-52, -44, p.y)).mul(smoothstep(12, 0, p.y)), damp = max(brow, ridge).mul(max(today.wet.sub(.35), 0)).mul(1.6);
  // single drops standing on the skin, a few on the brow and the cheeks
  const cell = floor(p.xy.div(7.5)), any = (k: number): N => fract(sin(cell.x.mul(12.99).add(cell.y.mul(78.23)).add(k)).mul(4375.85)), away = p.xy.div(7.5).sub(cell).sub(vec2(any(1).mul(.6).add(.2), any(2).mul(.6).add(.2))).mul(7.5).mul(vec2(1, .8)), big = any(3).mul(.55).add(.5);
  const drop = smoothstep(1, .72, length(away).div(big)).mul(step(.62, any(4))).mul(smoothstep(-5, 8, p.z)).mul(smoothstep(-75, -55, p.y)).mul(smoothstep(10, 22, abs(p.y.add(8)))).mul(today.drops);
  const pearl = smoothstep(.52, .60, mx_noise_float(p.mul(vec3(.9, .55, .9))).mul(.5).add(.5));
  m.roughnessNode = clamp(fine.b.add(coarse).sub(today.wet.mul(.10)).add(grime.mul(.12)).sub(damp.mul(.12)).sub(drop.mul(.5)), .08, 1);
  m.metalness = 0; m.ior = 1.4;
  const slope = fine.rg.sub(.5).div(.7).mul(drop.oneMinus()).sub(away.div(big).mul(drop).mul(.75).mul(vec2(1, -1)));
  m.normalNode = normalMap(vec3(slope.negate(), 1).mul(.5).add(.5));
  const shade = max(open, .08);
  m.specularIntensityNode = shade.mul(hairy.mul(.55).oneMinus());
  m.clearcoatNode = today.wet.mul(mix(.45, 1, pearl)).add(damp.mul(.8)).add(drop).mul(smoothstep(.62, .34, fine.b)).mul(shade).mul(hairy.mul(.8).oneMinus());
  m.clearcoatRoughnessNode = mix(mix(.26, .17, damp), .05, drop);
  m.aoNode = pow(shade, 1.15);
  // light comes through the ears alone. The mask also calls lids, lips and cheeks thin, since the hollows of the eyes and the mouth
  // lie behind them; but behind those is the rest of the head, and no lamp shines through that
  m.thin = mask.g.mul(smoothstep(-28, -46, p.z)).mul(smoothstep(40, 52, x));
  return m;
}

/** `open` is how far the lips are apart, 0 to 1: behind closed lips it is dark */
export function teethMaterial(head: Head, open: N): THREE.Material {
  const m = new THREE.MeshPhysicalNodeMaterial({ roughness: .28, metalness: 0, side: THREE.DoubleSide }), z = positionGeometry.z.mul(1000);
  // the deeper in the mouth, the darker: no light gets there
  const c = texture(head.teeth).rgb, gum = smoothstep(.08, .30, c.r.sub(c.g));
  m.colorNode = c.mul(mix(vec3(.82, .76, .66), vec3(.30, .22, .22), gum)).mul(smoothstep(-22, 10, z).mul(.72).add(.03));
  m.colorNode = mix(vec3(.075, .022, .018), m.colorNode as N, open); // lips that touch have a soft red shadow between them, not a slit
  m.specularIntensityNode = open.mul(.5); m.aoNode = max(open, .55);
  m.envMapIntensity = .3;
  return m;
}
