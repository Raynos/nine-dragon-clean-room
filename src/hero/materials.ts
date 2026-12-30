// One lit node material for everything a person wears and is. The `mat`
// vertex attribute picks the row of numbers (cloth, wool, leather, straw,
// metal, skin, eye, hair, sole, glow, face); detail comes from the array
// texture made in textures.ts; rain wets what faces the sky.
import { common, commonList } from '../look/common';
import { wornIn } from '../look/light/wet-clothes';
import * as THREE from 'three/webgpu';
import {
  atan, attribute, cameraViewMatrix, cross, dFdx, dFdy, dot, float, frontFacing, fwidth, int, inverseSqrt, max, mix, mx_noise_float, normalize, normalView, normalWorld,
  positionGeometry, positionView, positionViewDirection, positionWorld, smoothstep, texture, transformNormalToView, uniform, uv, vec2, vec3, vec4, vertexColor, positionLocal, modelWorldMatrix, screenCoordinate,
} from 'three/tsl';
import { LAYER, detailTextures } from './textures';
import armUrl from './arm.webp';
import { brocade } from './brocade';
import { greyHair } from './grey-hair';
import { ClothGPU } from './cloth';
import { fabricAt } from './cloth-light';
import { bootSurface } from './boot-surface';
import { faceRain } from './face-rain';
import { FaceMaterial } from '../faces/own';

//                    cloth  wool  leather straw metal skin  eye   hair  sole  glow  face  polished leather, matt shell, silk, plate, tape
const T = {
  layer:   [LAYER.cloth, LAYER.wool, LAYER.leather, LAYER.straw, LAYER.metal, LAYER.skin, LAYER.rough, LAYER.hair, LAYER.rough, LAYER.rough, LAYER.skin, LAYER.rough, LAYER.rough, LAYER.cloth, LAYER.carrier, LAYER.carrier],
  tiles:   [26,   11,   9,    11.5, 14,   20,   1,    15,   10,   1,    20, 1, 17, 64, 1, 1],
  rough:   [0.86, 0.96, 0.52, 0.72, 0.3,  0.57, 0.19, 0.66, 0.85, 0.4,  0.535, 0.13, 0.5, 0.43, 0.56, 0.38],
  roughV:  [0.1,  0.05, 0.3,  0.2,  0.25, 0.14, 0,    0.25, 0.1,  0,    0.14, 0, 0.22, 0.06, -0.29, -0.31],
  metal:   [0,    0,    0,    0,    1,    0,    0,    0,    0,    0,    0, 0, 0, 0, 0.14, 0.09],
  bump:    [0.64, 0.78, 0.7,  0.94, 0.35, 0.26, 0,    0.59, 0.6,  0,    0.154, 0, 0.14, 0.16, 0.58, 0.46],
  sheen:   [0.2,  0.3,  0,    0.12, 0,    0.18, 0,    0.10, 0,    0,    0.15, 0, 0, 0.55, 0.06, 0.26],
  colV:    [0.16, 0.24, 0.3,  0.55, 0.12, 0.05, 0,    0.35, 0.12, 0,    0.05, 0, 0.14, 0.05, 0.88, 0.98],
  cavity:  [0.3,  0.55, 0.5,  0.6,  0.2,  0.12, 0,    0.5,  0.3,  0,    0.12, 0, 0.2, 0.16, 0.82, 0.66],
  wetDark: [0.62, 0.5,  0.25, 0.35, 0,    0.03, 0,    0.2,  0.3,  0,    0.03, 0, 0.05, 0.5, 0.14, 0.1],
  wetRough:[0.6,  0.7,  0.14, 0.4,  0.12, 0.46, 0.18, 0.4,  0.3,  0.4,  0.47, 0.1, 0.16, 0.3, 0.24, 0.22],
  // how deeply it folds when it hangs: heavy cloth much, knit less, hide a little
  fold:    [1,    0.55, 0.2,  0,    0,    0,    0,    0,    0,    0,    0, 0, 0, 0.8, 0, 0],
};

export interface HeroUniforms { /** the page's wetness (setWet) outside the city */ wet: { value: number }; glow: { value: number }; glowColor: { value: THREE.Color };
  /** 0 young skin .. 1 old: rougher, more mottled. */ age: { value: number };
  /** How much rain reaches skin drawn with this material: 1 bare-headed, near 0 under a hat or hood. */ skinWet: { value: number };
  /** Unused now: each card carries its own fullness. */ hairBody: { value: number };
  /** the painted face, where the head shares its material (`MaterialOpts.shares`) */ face?: THREE.Texture }

/**
 * Default for pages without the city's weather. Zero dry, one soaked.
 */
const WET = common(0);
export const setWet = (v: number): void => { WET.value = Math.min(1, Math.max(0, v)); };
const page = new THREE.Vector4(0, 0, 0, 0);
const COAT = uniform(new THREE.Vector4()).onObjectUpdate(({ scene, object }) => {
  const rain = wornIn(scene);
  return rain ? object?.name === 'umbrella' ? rain.canopy : rain.coat : page.set(WET.value, WET.value, 0, 0);
});
/** The whole and light meshes of a resident carry the same coat. */
export const STREET_WATER = uniform(new THREE.Vector4()).onObjectUpdate(({ object }) =>
  (object?.userData.mine as { water?: THREE.Vector4 } | undefined)?.water ?? page.set(WET.value, WET.value, 0, 0));
const DARK = new THREE.Color(0, 0, 0);
/**
 * A light of somebody's own, added to all of them: a hit's white flash, the glow of a blow that is coming. Asked for anew for
 * every mesh drawn (`mesh.userData.lit`, a Color; Hero.lit sets it), so it works for bodies that share one material too.
 */
const LIT = uniform(new THREE.Color(0, 0, 0)).onObjectUpdate(({ object }) => (object?.userData.lit as THREE.Color | undefined) ?? DARK);
// The canopy is a metre above the scarf and can be lit from below as a
// lantern crosses between them. Both surfaces share the courier material.
const PAPER = uniform(new THREE.Vector3()).onObjectUpdate(({ scene, object }) => fabricAt(scene, object?.name === 'umbrella').light);
const INCIDENT = uniform(new THREE.Vector4()).onObjectUpdate(({ scene, object }) => fabricAt(scene, object?.name === 'umbrella').axis);
const BURST = uniform(new THREE.Vector3()).onObjectUpdate(({ scene, object }) => fabricAt(scene, object?.name === 'umbrella').burst);
const SOURCE = uniform(new THREE.Vector3()).onObjectUpdate(({ scene, object }) => fabricAt(scene, object?.name === 'umbrella').source);
/**
 * What somebody wears that shines by itself (material `glow`: a visor, a band of light) shines in its own colour, steadily;
 * and this much harder when it flares, 0 to 1 (`mesh.userData.neon`, { value }; Hero.neon). Asked for per mesh, as LIT is.
 */
const NEON = uniform(0).onObjectUpdate(({ object }) => (object?.userData.neon as { value: number } | undefined)?.value ?? 0);
/**
 * How far somebody has gone out of the picture, 0 (here) to 1 (gone): they go dark and thin out grain by grain, as they are,
 * where they are, and never get smaller (`mesh.userData.gone`, { value }; Hero.fade). Asked for per mesh, as LIT is.
 */
const GONE = uniform(0).onObjectUpdate(({ object }) => (object?.userData.gone as { value: number } | undefined)?.value ?? 0);
/** how old somebody's skin is, and how hot his blade glows: asked for per mesh too (`mesh.userData.own`, the `uniforms` heroMaterial gave with the material) */
const own = (object: THREE.Object3D | null | undefined): HeroUniforms | undefined => object?.userData.own as HeroUniforms | undefined;
/** how much rain reaches his face, and his painted face itself: per mesh as well, for heads that share a material */
// Borrowed gear can still be wet after coming in under a roof. Most
// bodies simply carry the page's default (WET).
const CARRIED = uniform(0).onObjectUpdate(({ object }) => own(object)?.wet.value ?? WET.value);
const SKIN_WET = uniform(1).onObjectUpdate(({ object }) => own(object)?.skinWet.value ?? 1);
const AGE = uniform(0).onObjectUpdate(({ object }) => own(object)?.age.value ?? 0), GLOW = uniform(0).onObjectUpdate(({ object }) => own(object)?.glow.value ?? 0);
/** how bright such a thing is beside a sunlit wall (1), steady and at full flare */
const SHINE = 1.6, FLARE = 6;

export interface MaterialOpts { /** a mesh of simulated cloth: it brings its sheet along (`mesh.userData.mine`, ClothGPU.mine) */ cloth?: boolean; courier?: boolean; brim?: number; face?: THREE.Texture; detailSize?: number; /** the mesh carries hair cards (head.ts): cut them into strands */ hair?: boolean; /** with a face: one material for all such heads, and each mesh brings its painted face (`mesh.userData.own`) and its face's moves (`mesh.userData.moves`, src/faces/own.ts) along */ shares?: boolean; /** the skin of a man bare to the waist: his arms carry a painted map (bare.ts writes where), and he sweats */ arm?: boolean;
  /** A whole resident in one draw (crowd/body.ts). */ resident?: boolean }

/** Normal bent by a tangent-space map, with the frame taken from screen derivatives (no tangents needed). */
function perturb(N: any, st: any, mapXY: any, strength: any) {
  const dp1 = dFdx(positionView), dp2 = dFdy(positionView), d1: any = dFdx(st), d2: any = dFdy(st);
  const p2 = cross(dp2, N), p1 = cross(N, dp1);
  const Tn = p2.mul(d1.x).add(p1.mul(d2.x)), Bn = p2.mul(d1.y).add(p1.mul(d2.y));
  const inv = inverseSqrt(max(max(dot(Tn, Tn), dot(Bn, Bn)), 1e-12));
  const m = mapXY.mul(strength);
  return normalize(Tn.mul(m.x.mul(inv)).add(Bn.mul(m.y.mul(inv))).add(N));
}

/** the darkest a cloth or a wool is, as the share of light it sends back: materials' own floor, whatever colour a garment asks
 * for, down to half of this (below that it is raised to twice what it asked) */
export const CLOTH_FLOOR = 0.04;
/** and of straw, in its own warm colour */ const STRAW_FLOOR = .085;
/** how far the map of an arm goes from its lowest to its highest (m), and how dark a hair is */
const ARM = { high: 0.012, hair: 0.5 } as const;
/** cloth's nap, seen along the surface: this much of its own colour more (of a cloth at the floor; less of a brighter one),
 * this much of white, and how late it comes on */
export const NAP = [0.9, 0.012, 1.5];

/** The skin of a worker's arm laid flat (bare.ts says how): red how high it stands (veins, creases), green its hair, blue how red it is. `there` is 0 until it has come */
let armMap: { map: THREE.Texture; there: { value: number } } | null = null;
function armSkin(): { map: THREE.Texture; there: { value: number } } {
  if (armMap) return armMap;
  const there = uniform(0), map = typeof document === 'undefined' ? new THREE.Texture() : new THREE.TextureLoader().load(armUrl, () => { there.value = 1; });
  map.wrapS = THREE.RepeatWrapping; map.colorSpace = THREE.NoColorSpace; map.anisotropy = 4; return (armMap = { map, there });
}

/** One material for all bodies of a kind, for as long as the page lives: three.js writes a shader for every material built, though each of them says the same. What is one person's own is asked for mesh by mesh */
const made = new Map<string, THREE.MeshPhysicalNodeMaterial>();
/** The material, and the numbers that are this person's own: put them on every mesh that wears it, `mesh.userData.own = uniforms`. A painted face has a material of its own unless it `shares`: the street's crowd (src/crowd/body.ts) changes the one it gets.
 *  Until 24 December 2026 no head shared: 19 of the 63 shaders made in his first 16 s in the Night Market were heads, 15 to 36 ms each, all the same */
export function heroMaterial(o: MaterialOpts = {}): { material: THREE.MeshPhysicalNodeMaterial; uniforms: HeroUniforms } {
  if (o.resident || (o.face && !o.shares)) return build(o);
  const name = [o.cloth ? 'cloth' : o.face ? 'head' : 'body', ...(o.courier ? ['courier'] : []), ...(o.arm ? ['bare arms'] : [])].join(', '), key = `${name} ${o.detailSize ?? 256} ${o.hair ?? ''} ${o.brim ?? ''}`;
  let m = made.get(key); if (!m) { m = build(o).material; m.name = name; made.set(key, m); }
  return { material: m, uniforms: { wet: WET, glow: { value: 0 }, glowColor: { value: EMBER }, age: { value: 0 }, skinWet: { value: 1 }, hairBody: { value: 1 }, face: o.face } as unknown as HeroUniforms };
}
const EMBER = new THREE.Color(1, 0.35, 0.12);
function build(o: MaterialOpts): { material: THREE.MeshPhysicalNodeMaterial; uniforms: HeroUniforms } {
  const m = o.shares ? new FaceMaterial() : new THREE.MeshPhysicalNodeMaterial(); m.name = 'head';
  const alone = !!o.face && !o.shares, glow: any = alone ? uniform(0) : GLOW, glowColor = uniform(EMBER), age: any = alone ? uniform(0) : AGE, skinWet: any = o.shares ? SKIN_WET : uniform(1), hairBody = uniform(1);
  const id = int(attribute('mat', 'float').add(0.5));
  // the table rides in three vec4 arrays: one uniform buffer each (a stage may hold only 12)
  const keys = Object.keys(T) as (keyof typeof T)[];
  const packs = [0, 1, 2].map((k) => commonList(T.layer.map((_v, i) => new THREE.Vector4(...[0, 1, 2, 3].map((c) => (T[keys[k * 4 + c]] ?? T.layer)[i]))), 'vec4').element(id) as any);
  const tab = (k: keyof typeof T): any => { const i = keys.indexOf(k); return float(packs[i >> 2]['xyzw'[i & 3]]); };
  const vc = vertexColor();
  const st: any = uv().mul(tab('tiles'));
  const isFace = smoothstep(9.5, 9.9, attribute('mat', 'float')).mul(smoothstep(10.9, 10.5, attribute('mat', 'float')));
  const isGlow = smoothstep(8.5, 8.9, attribute('mat', 'float')).mul(smoothstep(9.9, 9.5, attribute('mat', 'float')));
  const matF = attribute('mat', 'float');
  /** skin of the body and of the face */
  const isSkin: any = smoothstep(4.5, 4.9, matF).mul(smoothstep(5.5, 5.1, matF)).add(isFace).min(1);
  // The courier's bare hands have a second UV below zero. Read
  // their ridges and calluses in the existing body detail sample.
  const hand = o.courier && !o.cloth && !o.face ? smoothstep(-.18,-.36,attribute('uv1','vec2').x).mul(isSkin) : null;
  const layer = hand ? mix(tab('layer'),float(LAYER.hand),hand) : tab('layer');
  const d = texture(detailTextures(o.detailSize ?? 256), st).depth(int(layer));
  const water = o.resident ? STREET_WATER : o.courier || o.brim !== undefined ? COAT : null;
  const wet: any = water ? mix(water.x, water.y, isSkin) : CARRIED;

  let N: any = normalView, Nw: any = normalWorld; // the world normal says what the rain reaches
  if (o.cloth) {
    const sheet = ClothGPU.anybody();
    m.positionNode = sheet.positionNode;
    N = normalize(transformNormalToView(sheet.normalNode));
    Nw = normalize(modelWorldMatrix.mul(vec4(sheet.normalNode, 0)).xyz);
  }
  // (for the light along his outline, look/light/light.ts: it goes by the body's roundness. A sheet of cloth keeps its own)
  if (o.cloth) (m as unknown as { smoothNode: unknown }).smoothNode = N;
  // Noise rides the body as it was built, so it does not swim when a limb bends.
  const P0: any = positionGeometry;
  const blotch = mx_noise_float(P0.mul(9)).mul(0.5).add(0.5);
  // Skin is wet in beads and runs, and only where the sky can see it: a brim or a hood keeps a face dry.
  const bead = smoothstep(0.1, 0.45, mx_noise_float(P0.mul(vec3(260, 90, 260))));
  const reach = mix(float(1), skinWet.mul(bead.mul(0.75).add(0.25)), isSkin);
  // Cloth soaks: what the rain lands on, and below that the water runs down in streaks from the shoulders.
  const soak = smoothstep(1.0, 1.45, P0.y).mul(smoothstep(-0.1, 0.5, mx_noise_float(P0.mul(vec3(34, 2.6, 34))))).mul(0.55).mul(tab('fold').min(1));
  const rain = wet.mul(smoothstep(-0.35, 0.75, Nw.y).mul(blotch.mul(0.5).add(0.5)).max(soak)).mul(reach);
  const drops = water && o.face ? faceRain(water, isFace, skinWet, Nw.y) : null;
  const uvEye: any = attribute('uv1', 'vec2');
  const painted: any = o.face ? texture(o.face, uvEye) : null;
  if (o.face && o.shares) { painted.mergeable = false; painted.onObjectUpdate(({ object }: { object: THREE.Object3D | null }) => own(object)?.face ?? o.face); }
  // The street painter leaves the depth of the fine cuts in alpha, in
  // millimetres. They ride the eyelids and lips as the performer moves.
  const recess = o.resident && painted ? painted.a.oneMinus().mul(isFace).toVar('residentCrease') : null;
  // Folds: long ridges that run down hanging cloth and wander. They bend the light (below) and shade their own valleys.
  const fq: any = P0.mul(vec3(19, 3, 19));
  // (smooth swells, not creases: a crease's sudden turn shows the screen's own grain)
  const swell = (n: any): any => smoothstep(-0.55, 0.55, n);
  const foldH: any = swell(mx_noise_float(fq)).mul(0.7).add(swell(mx_noise_float(fq.mul(2.1).add(vec3(7.1, 3.3, 1.7)))).mul(0.3));
  const foldK: any = tab('fold');
  const boot = o.courier && !o.cloth && !o.face ? bootSurface(matF, d.a) : null;
  {
    // (shallow: under a sun every swell has a lit side and a dark one, and deep ones make a plain coat look patched)
    const height = foldH.mul(foldK).mul(.008);
    const surface: any = boot ? height.add(boot.height) : drops ? height.add(drops.height) : height;
    const h: any = recess ? surface.sub(recess.mul(.001)) : surface, sx = dFdx(positionView), sy = dFdy(positionView);
    const r1 = cross(sy, N), r2 = cross(N, sx), det: any = dot(sx, r1);
    const grad = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(det.sign());
    N = normalize(N.mul(det.abs()).sub(grad));
  }
  // Wear: the lower a cloth hangs the more street is in it: paler, dustier, in patches; and its folds' crests rub pale.
  const wear = smoothstep(0.75, 0.3, P0.y).mul(mx_noise_float(P0.mul(vec3(17, 9, 17))).mul(0.5).add(0.6)).add(foldH.mul(0.18)).mul(foldK.min(1)).clamp(0, 1);
  // Living skin is not one colour: red and sallow patches a centimetre or two across, finer mottle inside them, more with age.
  const patch: any = mx_noise_float(P0.mul(46)), mottle: any = mx_noise_float(P0.mul(210)), fine: any = mx_noise_float(P0.mul(900));
  // (the big patches come with years: on a young face one of them on a cheek is a dab of rouge)
  const skinVar = patch.mul(0.6).mul(age.mul(0.75).add(0.25)).add(mottle.mul(0.4)).mul(age.mul(0.7).add(0.75));
  const skinTint = vec3(1.015, 0.997, 0.99).add(vec3(0.075, -0.024, -0.047).mul(skinVar)).mul(fine.mul(0.026).add(1));

  let base: any = vc.rgb;
  if (hand) base = base.mul(vec3(.32,.52,.69).mul(d.a.sub(.5).mul(hand)).add(1));
  let silk: any = float(0);
  if (o.courier && o.cloth) {
    const panel: any = attribute('panel', 'vec2'), scarf = smoothstep(0.2, 0.8, matF);
    const x = mix(panel.x.mul(0.838).add(0.005), panel.x.mul(0.127).add(0.864), scarf);
    const b: any = texture(brocade(), vec2(x, panel.y));
    // The lining is turned in and dark. The outer thread catches rain.
    const right = mix(smoothstep(-0.6, 0.6, attribute('aSlope', 'vec3').z), 1, scarf);
    silk = b.r.mul(right);
    const rib = base.mul(b.g.mul(-0.61).add(1)).mul(b.a.mul(0.77).add(0.63));
    const bias = mix(rib, vec3(0.24, 0.041, 0.021), b.b);
    base = mix(bias.mul(right.mul(0.45).add(0.55)), vec3(0.77, 0.439, 0.143), silk);
  }
  // Cloth has a floor: the blackest dyed cloth still sends back a twenty-fifth of the light, and its hue with it. Below that
  // a coat in shade is a hole in the picture. (No more than twice as bright, whatever it asks: along the rim of a sheet seen
  // edge-on a pixel's colour is read from beyond its triangle and can be nearly nothing in all but one channel, and that
  // one, raised to the floor, burned like a lamp on the Courier's red hem.)
  const isCloth: any = smoothstep(1.5, 1.1, matF);
  {
    const luma: any = dot(base, vec3(0.2126, 0.7152, 0.0722)).max(1e-4);
    base = mix(base, base.mul(max(float(1), float(CLOTH_FLOOR).div(luma)).min(2)), isCloth);
  }
  // Straw too: the gaps of its weave went down to nothing, and the hat was a black disc wherever no lamp stood over it. They stay the darkest of it, and are dark straw
  {
    const isStraw: any = smoothstep(.5, .1, matF.sub(3).abs()), luma: any = dot(base, vec3(0.2126, 0.7152, 0.0722));
    base = mix(base, max(base, mix(vec3(STRAW_FLOOR).mul(vec3(1.25, .98, .55)), base, smoothstep(STRAW_FLOOR * 2, STRAW_FLOOR * 6, luma).mul(.5))), isStraw);
  }
  let lip: any = float(0);
  if (o.face) {
    base = mix(base, base.mul(painted.rgb).mul(vec3(0.89, 0.84, 0.79)), isFace);
    if (recess) base = base.mul(vec3(.41, .61, .59).mul(recess).oneMinus());
    const chin = uvEye.x.sub(0.5).abs();
    lip = smoothstep(0.096, 0.045, chin).mul(smoothstep(0.022, 0.005, uvEye.y.sub(0.312).abs())).mul(isFace);
    base = base.mul(mix(vec3(1), vec3(1.09, 0.98, 0.99), lip));
    // Radial fibres underneath the cornea turn with the eye. The limbal ring
    // stays dark and the pupil keeps its own reflection of the window.
    const eye = smoothstep(5.5, 5.9, matF).mul(smoothstep(6.5, 6.1, matF));
    const r: any = uvEye.length(), a: any = atan(uvEye.y, uvEye.x.add(0.00001));
    const rays = a.mul(42).add(a.mul(19).sin().mul(1.7)).add(r.mul(5)).sin().mul(0.29)
      .add(a.mul(27).sub(r.mul(8)).sin().mul(0.19));
    const iris = smoothstep(0.187, 0.211, r).mul(smoothstep(0.467, 0.417, r)).mul(eye);
    const inner = smoothstep(0.35, 0.19, r);
    base = base.add(vec3(0.051, 0.024, 0.007).mul(inner).add(base.mul(rays).mul(smoothstep(0.09, 0.024, fwidth(r)))).mul(iris));
    // The limbus is curved even on the light head with ten sides to an
    // eyeball. Warm the corners and shade the white below the upper lid.
    const width = fwidth(r).mul(.45).add(.008);
    const white = smoothstep(float(.486).sub(width), width.add(.503), r);
    const corner = smoothstep(.51, .91, r).add(mottle.mul(.044)).clamp(0, 1);
    const lid = smoothstep(-.034, .37, uvEye.y).mul(.49).oneMinus();
    const sclera = mix(vec3(.33, .299, .273), vec3(.206, .132, .117), corner).mul(lid);
    const border = vec3(.023, .014, .009).mul(rays.mul(.52).add(1));
    const clear = smoothstep(.149, .057, width).mul(smoothstep(.382, .444, r)).mul(eye);
    base = mix(base, mix(border, sclera, white), clear);
  }
  base = mix(base, base.mul(skinTint), isSkin);
  let nail: any = float(0);
  // A close resident has the face map and the hands and luggage in the
  // same draw. Their second UV still carries nail beds and stitches.
  if ((!o.face || o.resident) && !o.cloth) {
    // The second UV set on the collar, placket and bag strap measures a run
    // of actual stitches. Fade the thread before it becomes subpixel noise.
    const seam: any = attribute('uv1', 'vec2');
    if (o.courier) {
      // A matching, stitched end of the scarf is tucked under the collar.
      // It shares the same map as the end that flies behind the wearer.
      const wrap: any = texture(brocade(), vec2(seam.x.sub(6).mul(0.127).add(0.864), seam.y));
      const cord = base.mul(wrap.g.mul(-0.64).add(1)).mul(wrap.a.mul(0.79).add(0.64));
      base = mix(base, mix(cord, vec3(0.71, 0.331, 0.093), wrap.r), smoothstep(5.8, 5.95, seam.x));
    }
    if (boot) base = boot.dye(base);
    const edge = seam.x.sub(2.8).abs().sub(0.8).abs();
    const edgeAA: any = fwidth(edge).mul(0.5).add(0.005);
    const ink = smoothstep(edgeAA.add(0.039), float(0.032).sub(edgeAA), edge)
      .mul(smoothstep(0.45, 0.23, seam.y.fract().sub(0.5).abs())).mul(smoothstep(0.88, 0.23, fwidth(seam.y))).mul(isSkin.oneMinus());
    base = mix(base, base.mul(1.6).add(vec3(0.09, 0.07, 0.044)), ink);
    // The negative half of this UV set belongs to the fingers. A shallow
    // oval at the tip catches the light, with a fine rim and a darker fold.
    const digit = smoothstep(-0.6, -0.9, seam.x).mul(isSkin);
    const bed = seam.y.sub(0.338).mul(3.96);
    const oval = seam.x.add(3).mul(2.86).add(bed.mul(bed));
    const fade = smoothstep(0.25, 0.04, fwidth(seam.y)).mul(digit);
    nail = smoothstep(1.07, 0.78, oval).mul(fade);
    const fold = smoothstep(1.39, 1.03, oval).mul(fade).sub(nail);
    const rim = smoothstep(0.18, 0.102, seam.y);
    base = mix(base.mul(fold.mul(-0.25).add(1)), base.mul(vec3(1.07, 1.05, 1.14)).add(vec3(0.038, 0.013, 0.015)).add(rim.mul(0.133)), nail);
  }
  base = mix(base, base.mul(1.25).add(vec3(0.016, 0.014, 0.011)), wear.mul(0.55));
  base = base.mul(foldH.oneMinus().mul(foldK).mul(0.1).oneMinus());
  const variation = d.a.sub(0.5).mul(2).mul(tab('colV')).add(1);
  const depth = hand ? tab('cavity').add(hand.mul(.52)) : tab('cavity');
  const cavity = mix(float(1), d.b.mul(0.9).add(0.25).min(1), depth);
  // seen through an open mouth, the inside of the skull must be dark, not a lit wall
  const isHair: any = smoothstep(6.5, 6.9, matF).mul(smoothstep(7.5, 7.1, matF));
  /** a hair card keeps its strands' fullness in the colour's alpha, where other things keep how hollow they are */
  const isCardAll: any = o.hair ? isHair.mul(smoothstep(0.4, 0.6, attribute('uv1', 'vec2').x)) : float(0);
  // (the edge light, rides/edge-light.ts, leaves out what lies inside: no sky reaches the lining of a collar)
  (m as unknown as { openNode: unknown }).openNode = mix(smoothstep(0.35, 0.8, vc.a), float(1), isCardAll);
  const inside: any = o.face ? mix(float(frontFacing.select(1, 0.02)), float(1), isHair) : float(1);
  if (o.hair) {
    // A card is cut into strands: each has its own width, starts a little way in and stops where it likes, sooner at the
    // card's edges. Far off, where a strand is thinner than a pixel, the card is one soft-edged lock.
    const c1: any = attribute('uv1', 'vec2'), isCard = isHair.mul(smoothstep(0.4, 0.6, c1.x));
    const v: any = c1.y, card = c1.x.floor();
    // strands wander a little across the card as they go, so no two cards comb alike
    const s: any = c1.x.fract().mul(23).add(v.mul(5).add(card.mul(1.7)).sin().mul(0.67).mul(v)).add(card.mul(23)), si = s.floor(), f = s.fract().sub(0.5).abs().mul(2);
    const h = (k: number): any => si.add(k).mul(12.9898).sin().mul(43758.5453).fract();
    const edge = c1.x.fract().sub(0.5).abs().mul(2).mul(smoothstep(63, 64, card));
    const end = h(0).mul(0.5).add(0.5).mul(edge.mul(edge).mul(0.4).oneMinus()), start = h(5.1).mul(h(2.3)).mul(0.3);
    // one strand in six is missing
    const wide = h(9.7).mul(0.6).add(0.45).mul(smoothstep(0.14, 0.2, h(3.9))).mul(vc.a).mul(smoothstep(start, start.add(0.14), v).mul(0.55).add(0.45)).mul(smoothstep(end, end.sub(0.35), v));
    const aa = fwidth(s).mul(0.83).add(0.02);
    const fine = smoothstep(wide.add(aa), wide.sub(aa), f).mul(smoothstep(start.sub(0.01), start.add(0.01), v));
    // Keep tuft tips feathery when individual fibres go below one pixel.
    const teeth = d.a.sub(0.52).mul(0.28).add(d.b.sub(0.43).mul(0.064));
    const lump = smoothstep(float(0.92).sub(edge.mul(edge).mul(0.32)), float(0.57).sub(edge.mul(edge).mul(0.32)), v.add(teeth))
      .mul(vc.a.mul(0.67).add(mix(float(0.143), float(0.37), smoothstep(42, 64, card)))).mul(smoothstep(1.04, 0.64, edge));
    let tips = smoothstep(1, 0.79, v);
    if (o.brim !== undefined) {
      const root = smoothstep(-.035, .189, v.add(teeth.mul(.61)));
      tips = tips.mul(mix(float(1), root, smoothstep(63, 64, card)));
    }
    // At the edge of the undercoat, follow the texture's combed grain.
    // Let the roots emerge at different heights instead of a straight band.
    const shell = isHair.mul(smoothstep(-0.5, -0.92, c1.x));
    const roots = v.add(d.a.sub(0.49).mul(0.015)).add(d.b.sub(0.5).mul(0.005));
    const cover = smoothstep(0.0005, 0.0084, roots);
    m.opacityNode = mix(mix(float(1), cover, shell), mix(fine, lump, smoothstep(0.72, 2.31, fwidth(s))).mul(tips), isCard);
    base = base.mul(mix(float(1), h(2.33).mul(0.48).add(0.77), isCard.mul(smoothstep(0.93, 0.43, fwidth(s)))));
    base = base.mul(mix(float(1), d.a.sub(0.5).mul(0.38).add(1), isHair));
    m.alphaTest = 0.4; m.alphaToCoverage = true; m.side = THREE.DoubleSide;
  }
  // Cloth is not a wall. Its nap stands off it, and seen along the surface there is more lit thread and less dark weave: cloth
  // is paler where it turns from the eye. That is what gives a dark coat its roundness and its folds under a sky with no sun
  // in it, where every side of it is lit alike. It is colour, not light: in the dark it is as dark as the rest.
  if (o.brim !== undefined) {
    // Cast shade under the brim even in diffuse light. This follows the
    // forehead through expressions and leaves the mouth in the bounce.
    const shade = smoothstep(o.brim - 0.105, o.brim + 0.021, P0.y);
    base = base.mul(shade.mul(-0.39).add(1));
  }
  const strength = hand ? tab('bump').add(hand.mul(.28)) : tab('bump');
  const bump = boot ? strength.mul(boot.wax.mul(-.59).add(1)) : strength;
  let Nf: any = perturb(N, st, d.xy.mul(2).sub(1), bump), sweat: any = float(0);
  if (o.arm) {
    const { map, there } = armSkin(), at: any = attribute('uv1', 'vec2'), on: any = smoothstep(0.4, 0.6, at.x).mul(isSkin).mul(there as any), look = (du: number, dv: number): any => texture(map, vec2(at.x.add(du), at.y.oneMinus().sub(dv)));
    // (once round the arm is 35 cm, its length 60; a vein stands out two millimetres)
    const e = 1 / 512, flat: any = look(0, 0), hu = look(e, 0).r.sub(flat.r).mul(ARM.high / (e * 0.35)), hv = look(0, e).r.sub(flat.r).mul(ARM.high / (e * 0.6));
    Nf = perturb(Nf, at.mul(vec2(0.35, 0.6)), vec2(hu.negate(), hv.negate()).mul(on), float(1));
    const sun: any = flat.b.sub(0.5).mul(2).mul(on), vein: any = smoothstep(0.55, 0.75, flat.r).mul(on);
    base = base.mul(vec3(0.16, -0.12, -0.2).mul(sun).add(1)).mul(vec3(-0.11, -0.02, 0.03).mul(vein).add(1)).mul(flat.g.mul(on).mul(ARM.hair).oneMinus());
    // sweat: a film in patches, thickest where it is hottest
    sweat = smoothstep(0.05, 0.5, mx_noise_float(P0.mul(vec3(13, 7, 13)))).mul(smoothstep(-0.3, 0.35, mx_noise_float(P0.mul(vec3(320, 150, 320)))).mul(0.6).add(0.4)).mul(isSkin);
  }
  const turn: any = dot(Nf, positionViewDirection).abs().oneMinus().clamp(0, 1);
  if (o.face) {
    // Side bounce from the shop window. Keep the half of the head that
    // looks down and away from it cool, even when the sky fills the lane.
    const bounce = smoothstep(-0.72, 0.89, dot(Nf, vec3(-0.647, 0.706, 0.284)));
    const falloff = turn.mul(turn).mul(0.295).oneMinus();
    const wrap = mix(vec3(0.63, 0.604, 0.63), vec3(1.139, 1.123, 1.104), bounce).mul(falloff);
    base = base.mul(mix(vec3(1), wrap, isFace));
    if (drops) base = drops.focus(base, Nf, positionViewDirection, fine);
    // The shop window crosses the sweep of the locks. The strand map
    // breaks up each reflected band without more texture fetches.
    const comb = d.a.sub(0.5);
    const tilt = Nf.y.add(Nf.x.mul(0.236)).add(comb.mul(0.34));
    const crest = smoothstep(0.181, 0.011, tilt.sub(0.48).abs());
    const streak = smoothstep(0.159, 0.016, tilt.sub(0.69).abs());
    const streaks = crest.mul(0.59).add(streak.mul(0.27)).add(turn.pow(2).mul(0.39));
    const fibres = comb.mul(1.34).add(0.65).max(0).mul(isHair);
    base = base.add(vec3(0.032, 0.035, 0.042).mul(streaks).mul(fibres));
  }
  // (as much as a dark cloth's own colour again, and no more than that on a bright one: a red hem that doubled in the sun
  // burned like a lamp)
  const napK: any = float(CLOTH_FLOOR).div(dot(base, vec3(0.2126, 0.7152, 0.0722)).max(CLOTH_FLOOR));
  base = base.add(base.mul(napK.mul(NAP[0])).add(NAP[1]).mul(turn.pow(NAP[2])).mul(isCloth).mul(rain.mul(0.8).oneMinus()));
  if (o.hair) { const { colour, open } = greyHair(base, isHair); base = colour; m.aoNode = open; }
  // (a light is its own colour by what it gives out: lit by the sun as well it would be white)
  const here: any = GONE.mul(0.85).oneMinus();
  m.colorNode = base.mul(variation).mul(cavity).mul(mix(vc.a.mul(0.6).add(0.4), float(1), isCardAll)).mul(rain.mul(tab('wetDark')).oneMinus()).mul(inside).mul(isGlow.mul(0.85).oneMinus()).mul(here);
  // (a grain that stays where it is on the screen: the body thins out, it does not boil)
  const grain: any = float(52.9829189).mul(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)).fract()).fract();
  m.maskNode = grain.mul(0.98).add(0.01).greaterThan(GONE);
  // pores and patches break the shine up; a hollow is duller than a ridge; old skin is drier
  const skinR = mottle.mul(0.043).add(fine.mul(0.037)).add(age.mul(0.082)).add(vc.a.oneMinus().mul(0.25)).sub(lip.mul(0.125));
  const dryRough = boot ? tab('rough').sub(boot.wax.mul(.19)) : tab('rough');
  const skinOil = recess ? skinR.add(recess.mul(.22)) : skinR;
  const r0 = dryRough.add(d.a.sub(0.5).mul(tab('roughV'))).add(d.b.oneMinus().mul(0.12)).add(skinOil.mul(isSkin));
  const roughness = mix(mix(r0.sub(sweat.mul(0.2)), float(0.31), nail), tab('wetRough'), rain);
  m.roughnessNode = mix(float(1), (drops ? mix(roughness, .083, drops.film) : roughness).clamp(0.03, 1), inside);
  m.metalnessNode = o.courier ? mix(tab('metal').mul(0.68), 0.22, silk) : tab('metal');
  // Keep broad reflected light on dry cheeks below the eye glints. Bring
  // some of that response back on the wet lower lip and in beaded rain.
  const dry = (drops ? rain.max(drops.film) : rain).mul(0.64).oneMinus();
  m.specularIntensityNode = float(1).sub(isSkin.mul(0.47).sub(lip.mul(0.34)).add(isHair.mul(0.47)).mul(dry));
  m.normalNode = Nf;
  // on skin the sheen stands in for light that gets under it: warm, and widest where the light only grazes
  const sheenCol = mix(base.mul(1.5).add(0.05), base.mul(vec3(2.6, 1.1, 0.8)).add(vec3(0.03, 0.008, 0.004)), isSkin);
  m.sheenNode = sheenCol.mul(tab('sheen')).mul(rain.mul(0.7).oneMinus());
  m.sheenRoughnessNode = mix(float(0.5), float(0.75), isSkin);
  // The spare U on a weapon or a gauntlet is -1 at the striking edge,
  // zero elsewhere. Only an attack lights it. A hit flash stays even.
  const edge = o.face || o.cloth ? float(0) : attribute('uv1', 'vec2').x.negate().clamp(0, 1);
  const intent = LIT.mul(mix(float(1), edge.mul(0.54).add(0.15), NEON.mul(18).clamp(0, 1)));
  m.emissiveNode = glowColor.mul(glow).mul(isGlow).mul(8).add(vc.rgb.mul(isGlow).mul(NEON.mul(FLARE - SHINE).add(SHINE))).add(intent).mul(here);
  if (o.courier) {
    // Very broad bounce from the wet ground. Brass, hide and the turned
    // cloth edge pick up the long light above a shop front. Use the actual
    // surface normal and current water film so the highlights move when
    // the wrist, hem or brim turns under the lens.
    const sky: any = smoothstep(-0.66, 0.86, Nw.y);
    const plate: any = tab('metal').max(silk);
    const hide: any = smoothstep(1.41, 1.98, matF).mul(smoothstep(2.57, 2.07, matF));
    const exposed = isSkin.oneMinus().mul(isGlow.oneMinus());
    const shine = plate.mul(0.72).add(hide.mul(0.19)).add(turn.pow(3).mul(0.22));
    const reflected: any = Nf.y.mul(dot(Nf, positionViewDirection)).mul(2).sub(positionViewDirection.y);
    const shop = smoothstep(0.29, 0.03, reflected.sub(0.42).abs());
    const bounce = mix(vec3(0.195, 0.166, 0.135), vec3(0.118, 0.158, 0.218), sky);
    const trim = base.mul(bounce).mul(wet.mul(0.37).add(0.72)).mul(blotch.mul(0.37).add(0.79));
    const strip = mix(vec3(0.78, 0.5, 0.28), vec3(0.62, 0.78, 1), sky).mul(shop.mul(0.56).add(0.061))
      .mul(shine).mul(rain.mul(0.65).add(0.66));
    // Broad reflected paper light on the weave and a little transmission
    // through the back. Preserve the dye in shadow and pick up a narrow
    // wet sheen on the side facing the lanterns.
    const facing = dot(Nw, INCIDENT.xyz), front = facing.max(0);
    const weave = base.mul(.74).add(.022).mul(front.mul(.81).add(facing.negate().max(0).mul(.17)).add(.23));
    const film = front.mul(turn.mul(turn).mul(.079).add(.018)).mul(wet.mul(.65).add(.55));
    const thin = isCloth.max(INCIDENT.w);
    const spill = PAPER.mul(weave.add(film)).mul(thin);
    // Shells hang much higher than the moving lanterns. Preserve their
    // direction through the folds, a wet reflection on the lacquer and a
    // wider forward-scattering rim where the light slips through fabric.
    const ray = cameraViewMatrix.mul(vec4(SOURCE, 0)).xyz;
    const side = dot(Nf, ray), direct = side.max(0);
    const returnRay = Nf.mul(dot(Nf, positionViewDirection).mul(2)).sub(positionViewDirection);
    const glint = dot(returnRay, ray).clamp(0, 1).pow(16).mul(direct).mul(shine.add(rain.mul(.36)).add(.057));
    const rim = turn.pow(2).mul(smoothstep(-.51, .36, side)).mul(thin.mul(.091).add(.061));
    const back = thin.mul(side.negate().max(0)).mul(.24);
    const light = base.mul(direct.mul(.72).add(back).add(.053)).add(rim).add(glint);
    const flash = BURST.mul(light);
    const road = boot ? trim.add(boot.returnLight) : trim;
    m.emissiveNode = (m.emissiveNode as any).add(road.add(strip).add(spill).add(flash).mul(exposed).mul(cavity).mul(here));
  }
  if (o.face) {
    // Reflection of a high window and small warm counter-light on the cornea.
    // These move across the eye with its normal and are covered by the lids.
    const eye: any = smoothstep(5.5, 5.9, matF).mul(smoothstep(6.5, 6.1, matF));
    // (an eye of a few pixels lost its light between them. From some metres off the two lights are wider, up to twice, and lie in the eye's colour: there
    // whatever shines on him lights them, and in the dark no eye glows. The courier's stay)
    const off: any = o.brim !== undefined ? float(0) : smoothstep(0.03, 0.22, fwidth(attribute('uv1', 'vec2').length())), small = off.add(1);
    const glint = (x: number, y: number, w: number, h: number, by: any = float(1)) => {
      const p: any = Nf.xy.sub(vec2(x, y)).div(vec2(w, h).mul(by));
      return smoothstep(1, 0.12, dot(p, p));
    };
    const sky = o.brim !== undefined ? glint(-.147, .106, .116, .11) : glint(-.147, .133, .104, .091, small);
    const warm = glint(0.229, 0.074, 0.061, 0.051, small);
    const window = glint(-0.13, 0.19, 0.33, 0.117);
    if (o.brim === undefined) m.colorNode = mix(m.colorNode as any, vec3(0.92, 0.94, 0.96), sky.add(warm.mul(0.4)).min(1).mul(off).mul(eye));
    // A small warm return from the ground rounds the skin on the shadow
    // side of a face. Keep the mouth, sockets and deep folds in shadow.
    const low = Nf.y.mul(-0.33).add(0.55).add(turn.mul(0.46));
    const tissue = base.mul(vec3(0.211, 0.122, 0.095)).mul(low).mul(vc.a).mul(inside).mul(isFace);
    const lower = glint(0.125, -0.209, 0.247, 0.163);
    m.emissiveNode = (m.emissiveNode as any).add(vec3(1.55, 1.72, 1.96).mul(sky).add(vec3(0.77, 0.57, 0.35).mul(warm)).mul(off.mul(0.85).oneMinus())
      .add(vec3(0.094, 0.111, 0.132).mul(window)).add(vec3(0.032, 0.014, 0.005).mul(lower))
      .mul(eye).add(tissue).mul(here));
  }
  void vec2; void vec3;
  return { material: m, uniforms: { wet: WET, glow, glowColor, age, skinWet, hairBody } as unknown as HeroUniforms };
}

/** The lids' shade on the eyes (head.ts): black, see-through by the vertex colour's alpha. */
let lids: THREE.MeshBasicNodeMaterial | null = null;
export function shadeMaterial(): THREE.MeshBasicNodeMaterial {
  if (lids) return lids; const m = lids = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.name = 'eye shade';
  const vc = vertexColor();
  m.colorNode = vc.rgb; m.opacityNode = vc.a;
  return m;
}
