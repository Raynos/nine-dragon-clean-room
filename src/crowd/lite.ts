// What people wear and are, seen from ten metres and more: the hero kit's shader (hero/materials.ts) without what nobody can see from there.
// Up close it works out ten clouds of noise for every pixel: pores, beads of rain, threads. Here is only what those come to on average, and the
// folds are in the colours of the points already (cut.ts, valleys). It has to be the same person: whoever walks nearer changes from this to that.
import * as THREE from 'three/webgpu';
import { attribute, dot, float, frontFacing, int, mix, normalView, normalWorld, positionGeometry, positionViewDirection, smoothstep, texture, uniformArray, vec3, vertexColor } from 'three/tsl';

import { greyHair } from '../hero/grey-hair';

//               cloth wool  hide  straw metal skin  eye   hair  sole  glow  face
const ROUGH    = [0.88, 0.97, 0.56, 0.75, 0.33, 0.6,  0.19, 0.7,  0.87, 0.4,  0.57],
  WET_ROUGH    = [0.6,  0.7,  0.14, 0.4,  0.12, 0.46, 0.18, 0.4,  0.3,  0.4,  0.47],
  WET_DARK     = [0.62, 0.5,  0.25, 0.35, 0,    0.03, 0,    0.2,  0.3,  0,    0.03],
  /** what the small hollows of its weave take away on average */
  HOLLOW       = [0.93, 0.87, 0.88, 0.86, 0.95, 0.97, 1,    0.88, 0.93, 1,    0.97];

/* eslint-disable @typescript-eslint/no-explicit-any */
/** `wet`: how wet their coat and skin are; `skinWet`: the protection of a hat; `face`: their painted face */
export function liteMaterial({ face, wet, skinWet }: { face: THREE.Texture; wet: any; skinWet: any }): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), made: any = attribute('mat', 'float'), /* (polish, the twelfth, is plain hide from here) */ kind: any = mix(made, float(2), smoothstep(10.5, 10.9, made)), vc: any = vertexColor(), uv1: any = attribute('uv1', 'vec2');
  const row: any = (uniformArray(ROUGH.map((r, i) => new THREE.Vector4(r, WET_ROUGH[i], WET_DARK[i], HOLLOW[i])), 'vec4') as any).element(int(kind.add(0.5))).toVar();
  const isFace: any = smoothstep(9.5, 9.9, kind), isSkin: any = smoothstep(4.5, 4.9, kind).mul(smoothstep(5.5, 5.1, kind)).add(isFace).min(1), isCloth: any = smoothstep(1.5, 1.1, kind), isHair: any = smoothstep(6.5, 6.9, kind).mul(smoothstep(7.5, 7.1, kind));
  const isCard: any = isHair.mul(smoothstep(0.4, 0.6, uv1.x)), isMetal: any = smoothstep(3.5, 3.9, kind).mul(smoothstep(4.5, 4.1, kind)), light = vec3(0.2126, 0.7152, 0.0722);
  const rain: any = mix(wet.x, wet.y, isSkin).mul(smoothstep(-0.35, 0.75, (normalWorld as any).y)).mul(mix(float(0.75), skinWet.mul(0.4), isSkin));
  let base: any = vc.rgb;
  base = mix(base, base.mul(float(0.04).div(dot(base, light).max(1e-4)).max(1).min(2)), isCloth);
  base = mix(base, base.mul((texture(face, uv1) as any).rgb).mul(vec3(0.89, 0.84, 0.79)), isFace);
  // (the street's dust on what hangs low)
  base = mix(base, base.mul(1.25).add(vec3(0.016, 0.014, 0.011)), smoothstep(0.75, 0.3, (positionGeometry as any).y).mul(0.6).add(0.09).mul(isCloth).mul(0.55));
  base = base.mul(isCloth.mul(0.05).oneMinus());
  const N: any = normalView, turn: any = dot(N, positionViewDirection as any).abs().oneMinus().clamp(0, 1);
  const round = mix(vec3(0.63, 0.604, 0.63), vec3(1.139, 1.123, 1.104), smoothstep(-0.72, 0.89, dot(N, vec3(-0.647, 0.706, 0.284)))).mul(turn.mul(turn).mul(0.295).oneMinus());
  base = base.mul(mix(vec3(1), round, isFace));
  // cloth is paler where it turns from the eye; and what the close shader gives as sheen, all over
  const nap: any = float(0.04).div(dot(base, light).max(0.04));
  base = base.add(base.mul(nap.mul(0.9)).add(0.012).mul(turn.pow(1.5)).mul(isCloth).mul(rain.mul(0.8).oneMinus()));
  const { colour, open } = greyHair(base, isHair); base = colour; m.aoNode = open;
  // (the inside of cloth and skull is dark)
  const inside: any = mix((frontFacing as any).select(1, 0.02), 1, isHair);
  m.colorNode = base.mul(row.w).mul(mix(vc.a.mul(0.6).add(0.4), 1, isCard)).mul(rain.mul(row.z).oneMinus()).mul(inside);
  m.roughnessNode = mix(float(1), mix(row.x.add(vc.a.oneMinus().mul(0.25).mul(isSkin)), row.y, rain).clamp(0.03, 1), inside); m.metalnessNode = isMetal;
  m.emissiveNode = base.mul(vec3(0.211, 0.122, 0.095)).mul(N.y.mul(-0.33).add(0.55).add(turn.mul(0.46))).mul(vc.a).mul(inside).mul(isFace);
  // a lock of hair is one soft-edged piece, as the close shader has it where a strand is thinner than a pixel
  const v: any = uv1.y, card: any = uv1.x.floor(), edge: any = uv1.x.fract().sub(0.5).abs().mul(2).mul(smoothstep(63, 64, card)), less: any = edge.mul(edge).mul(0.32);
  const lock: any = smoothstep(float(0.92).sub(less), float(0.57).sub(less), v).mul(vc.a.mul(0.67).add(mix(0.143, 0.37, smoothstep(42, 64, card)))).mul(smoothstep(1.04, 0.64, edge)).mul(smoothstep(1, 0.79, v));
  m.opacityNode = mix(float(1), lock, isCard); m.alphaTest = 0.4; m.alphaToCoverage = true;
  return m;
}
