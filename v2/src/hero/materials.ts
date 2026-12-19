// One lit node material for everything a person wears and is. The `mat`
// vertex attribute picks the row of numbers (cloth, wool, leather, straw,
// metal, skin, eye, hair, sole, glow, face); detail comes from the array
// texture made in textures.ts; rain wets what faces the sky.
import * as THREE from 'three/webgpu';
import {
  attribute, cross, dFdx, dFdy, dot, float, frontFacing, int, inverseSqrt, max, mix, mx_noise_float, normalize, normalView, normalWorld,
  positionView, positionWorld, smoothstep, texture, transformNormalToView, uniform, uniformArray, uv, vec2, vec3, vec4, vertexColor, positionLocal, modelWorldMatrix,
} from 'three/tsl';
import { LAYER, detailTextures } from './textures';
import type { ClothGPU } from './cloth';

//                    cloth  wool  leather straw metal skin  eye   hair  sole  glow  face
const T = {
  layer:   [LAYER.cloth, LAYER.wool, LAYER.leather, LAYER.straw, LAYER.metal, LAYER.skin, LAYER.rough, LAYER.hair, LAYER.rough, LAYER.rough, LAYER.skin],
  tiles:   [26,   11,   9,    11.5, 14,   20,   1,    15,   10,   1,    20],
  rough:   [0.86, 0.96, 0.52, 0.72, 0.3,  0.6,  0.16, 0.62, 0.85, 0.4,  0.58],
  roughV:  [0.1,  0.05, 0.3,  0.2,  0.25, 0.14, 0,    0.25, 0.1,  0,    0.14],
  metal:   [0,    0,    0,    0,    1,    0,    0,    0,    0,    0,    0],
  bump:    [0.7,  1.1,  0.8,  1.2,  0.35, 0.3,  0,    0.9,  0.6,  0,    0.3],
  sheen:   [0.2,  0.3,  0,    0.12, 0,    0,    0,    0.15, 0,    0,    0],
  colV:    [0.16, 0.24, 0.3,  0.55, 0.12, 0.05, 0,    0.35, 0.12, 0,    0.05],
  cavity:  [0.3,  0.55, 0.5,  0.6,  0.2,  0.12, 0,    0.5,  0.3,  0,    0.12],
  wetDark: [0.45, 0.4,  0.25, 0.35, 0,    0.03, 0,    0.2,  0.3,  0,    0.03],
  wetRough:[0.6,  0.7,  0.14, 0.4,  0.12, 0.4,  0.16, 0.2,  0.3,  0.4,  0.46],
};

export interface HeroUniforms { wet: { value: number }; glow: { value: number }; glowColor: { value: THREE.Color } }

export interface MaterialOpts { cloth?: ClothGPU; face?: THREE.Texture; detailSize?: number }

/** Normal bent by a tangent-space map, with the frame taken from screen derivatives (no tangents needed). */
function perturb(N: any, st: any, mapXY: any, strength: any) {
  const dp1 = dFdx(positionView), dp2 = dFdy(positionView), d1: any = dFdx(st), d2: any = dFdy(st);
  const p2 = cross(dp2, N), p1 = cross(N, dp1);
  const Tn = p2.mul(d1.x).add(p1.mul(d2.x)), Bn = p2.mul(d1.y).add(p1.mul(d2.y));
  const inv = inverseSqrt(max(max(dot(Tn, Tn), dot(Bn, Bn)), 1e-12));
  const m = mapXY.mul(strength);
  return normalize(Tn.mul(m.x.mul(inv)).add(Bn.mul(m.y.mul(inv))).add(N));
}

export function heroMaterial(o: MaterialOpts = {}): { material: THREE.MeshPhysicalNodeMaterial; uniforms: HeroUniforms } {
  const m = new THREE.MeshPhysicalNodeMaterial();
  const wet = uniform(0.7), glow = uniform(0), glowColor = uniform(new THREE.Color(1, 0.35, 0.12));
  const id = int(attribute('mat', 'float').add(0.5));
  // the table rides in three vec4 arrays: one uniform buffer each (a stage may hold only 12)
  const keys = Object.keys(T) as (keyof typeof T)[];
  const packs = [0, 1, 2].map((k) => uniformArray(T.layer.map((_v, i) => new THREE.Vector4(...[0, 1, 2, 3].map((c) => (T[keys[k * 4 + c]] ?? T.layer)[i]))), 'vec4').element(id) as any);
  const tab = (k: keyof typeof T): any => { const i = keys.indexOf(k); return float(packs[i >> 2]['xyzw'[i & 3]]); };
  const vc = vertexColor();
  const st: any = uv().mul(tab('tiles'));
  const d = texture(detailTextures(o.detailSize ?? 256), st).depth(int(tab('layer')));
  const isFace = smoothstep(9.5, 9.9, attribute('mat', 'float'));
  const isGlow = smoothstep(8.5, 8.9, attribute('mat', 'float')).mul(isFace.oneMinus());

  let N: any = normalView, Nw: any = normalWorld; // the world normal says what the rain reaches
  if (o.cloth) {
    m.positionNode = o.cloth.positionNode;
    N = normalize(transformNormalToView(o.cloth.normalNode));
    Nw = normalize(modelWorldMatrix.mul(vec4(o.cloth.normalNode, 0)).xyz);
  }
  const blotch = mx_noise_float(positionLocal.mul(9)).mul(0.5).add(0.5);
  const rain = wet.mul(smoothstep(-0.35, 0.75, Nw.y)).mul(blotch.mul(0.5).add(0.5));

  let base: any = vc.rgb;
  if (o.face) base = mix(base, base.mul(texture(o.face, attribute('uv1', 'vec2')).rgb), isFace);
  const variation = d.a.sub(0.5).mul(2).mul(tab('colV')).add(1);
  const cavity = mix(float(1), d.b.mul(0.9).add(0.25).min(1), tab('cavity'));
  // seen through an open mouth, the inside of the skull must be dark, not a lit wall
  const inside: any = o.face ? float(frontFacing.select(1, 0.02)) : float(1);
  m.colorNode = base.mul(variation).mul(cavity).mul(vc.a.mul(0.6).add(0.4)).mul(rain.mul(tab('wetDark')).oneMinus()).mul(inside);
  const r0 = tab('rough').add(d.a.sub(0.5).mul(tab('roughV'))).add(d.b.oneMinus().mul(0.12));
  m.roughnessNode = mix(float(1), mix(r0, tab('wetRough'), rain).clamp(0.03, 1), inside);
  m.metalnessNode = tab('metal');
  m.normalNode = perturb(N, st, d.xy.mul(2).sub(1), tab('bump'));
  m.sheenNode = base.mul(1.5).add(0.05).mul(tab('sheen')).mul(rain.mul(0.7).oneMinus());
  m.sheenRoughnessNode = float(0.5);
  m.emissiveNode = glowColor.mul(glow).mul(isGlow).mul(8);
  void vec2; void vec3;
  return { material: m, uniforms: { wet, glow, glowColor } as unknown as HeroUniforms };
}
