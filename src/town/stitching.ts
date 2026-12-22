// Four repeating cloth designs in one mipmapped sample. Each old bolt
// has a scale in metres, shared across the fitted sleeves and loose hem.
import * as THREE from 'three/webgpu';
import { attribute, dot, float, mix, normalView, positionViewDirection, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl';
import type { LookId } from './looks';

let sample: THREE.DataTexture | undefined;
const size = 256;
export function swatches(): THREE.DataTexture {
  if (sample) return sample;
  const data = new Uint8Array(size * size * 4),
    tau = Math.PI * 2;
  const wrap = (v: number) => v - Math.round(v);
  const ink = (x: number, w: number) => Math.max(0, 1 - Math.abs(x) / w);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size,
        k = 4 * (j * size + i);
      const x = wrap(u * 2 + 0.5 * Math.round(v * 2)),
        y = wrap(v * 2);
      const radius = Math.hypot(x, y),
        angle = Math.atan2(y, x);
      // Plum blossom, leaf tips and stamens in staggered rows.
      const petal = radius - 0.143 - 0.061 * Math.cos(5 * angle + 0.45);
      const tip = ink(radius - 0.32 - 0.06 * Math.sin(angle * 3), 0.021) * Math.max(0, Math.sin(3 * angle));
      const flower = ink(petal, 0.029) + 0.42 * ink(petal + 0.052, 0.05) + 0.79 * ink(radius - 0.042, 0.026) + tip;
      // Fine checked cotton. The two directions have unequal spacing.
      const warp = ink(wrap(u * 4), 0.081),
        weft = ink(wrap(v * 3), 0.055);
      const check = 0.68 * warp + 0.47 * weft + 0.24 * ink(wrap(u * 4 - 0.14), 0.041);
      // Linked lozenges, shared edges and a single contrasting seed.
      const a = Math.abs(wrap(2 * u)) + Math.abs(wrap(2 * v));
      const lattice = ink(a - 0.5, 0.041) + 0.53 * ink(Math.abs(a - 0.5) - 0.085, 0.036) + ink(a - 0.108, 0.044);
      // A plain herringbone with deeper pairs of ribs.
      const fold = wrap(v * 18 + Math.abs(wrap(u * 8)) * 1.25);
      const twill = 0.36 * ink(fold, 0.21) + 0.28 * ink(wrap(u * 8), 0.077) + 0.41 * ink(wrap(v * 2), 0.018);
      const grain = 0.94 + 0.06 * Math.sin(tau * (i * 0.25 + j * 0.5));
      data[k] = Math.min(255, 255 * flower * grain);
      data[k + 1] = Math.min(255, 255 * check * grain);
      data[k + 2] = Math.min(255, 255 * lattice * grain);
      data[k + 3] = Math.min(255, 255 * twill * grain);
    }
  const t = new THREE.DataTexture(data, size, size);
  t.name = 'Street cotton';
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  sample = t;
  return t;
}

// The dye and cut already distinguish owners, so use the weave as a
// small-scale accent. Keep named cast close to their original palette.
const weave: Record<LookId, readonly [number, number, number, number]> = {
  shop: [0.41, 0, 0.18, 0.27],
  porter: [0, 0.51, 0, 0.18],
  granny: [0.72, 0, 0, 0.22],
  bun: [0, 0.29, 0.06, 0.1],
  tiles: [0, 0, 0.57, 0.17],
  skewer: [0, 0.35, 0, 0.34],
  child: [0.2, 0.26, 0.24, 0],
};
export const threads = (look: LookId | null) => new THREE.Vector4(...(look ? weave[look] : ([0, 0, 0.09, 0.39] as const)));

/* eslint-disable @typescript-eslint/no-explicit-any */
/** the same flowers and checks as a darker print on light cloth, and no light of its own: for people who stand in a real sun */
export function sunPrint(material: THREE.Material) {
  const m = material as THREE.MeshPhysicalNodeMaterial, fallback = threads(null);
  const u: any = uniform(fallback).onObjectUpdate(({ object }) => object?.userData.mine?.threads ?? fallback);
  const cloth: any = smoothstep(1.5, 1.1, attribute('mat', 'float')), weave: any = dot(texture(swatches(), uv().mul(3.1)) as any, u).clamp(0, 1), base: any = m.colorNode;
  // (what was cut with a print of its own, crowd/near.ts, says so in its second uv: 1 flowers, 2 a check, 3 stripes. The rest only keeps its weave)
  const cut: any = attribute('uv1', 'vec2').y, small: any = texture(swatches(), uv().mul(6.4)), pale: any = texture(swatches(), uv().mul(8.3).add(0.37)), flowers = smoothstep(0.6, 0.9, cut).mul(smoothstep(1.4, 1.1, cut)), check = smoothstep(1.6, 1.9, cut).mul(smoothstep(2.4, 2.1, cut)), stripes = smoothstep(2.6, 2.9, cut);
  const print = mix(vec3(1), vec3(0.5, 0.27, 0.36), small.x.mul(1.9).clamp(0, 1).mul(flowers)).mul(mix(vec3(1), vec3(1.3, 1.45, 1.35), pale.x.mul(1.9).clamp(0, 1).mul(flowers))).mul(mix(vec3(1), vec3(0.3, 0.4, 0.56), small.y.mul(1.3).clamp(0, 1).mul(check))).mul(mix(vec3(1), vec3(0.36, 0.47, 0.6), smoothstep(0.1, 0.5, uv().x.mul(150).sin()).mul(stripes)));
  m.colorNode = mix(base, base.mul(mix(vec3(1), vec3(0.42, 0.5, 0.6), weave.mul(0.45))).mul(print), cloth);
}
export function tailorLight(material: THREE.Material) {
  const m = material as THREE.MeshPhysicalNodeMaterial;
  const fallback = threads(null);
  const u: any = uniform(fallback).onObjectUpdate(({ object }) => object?.userData.mine?.threads ?? fallback);
  const pattern: any = texture(swatches(), uv().mul(5.85));
  const cloth: any = smoothstep(1.5, 1.1, attribute('mat', 'float'));
  const base: any = m.colorNode;
  const tint = dot(pattern, u);
  const bounce = smoothstep(-0.64, 0.96, dot(normalView, vec3(-0.52, 0.819, 0.23)));
  const rim: any = dot(normalView, positionViewDirection).abs().oneMinus();
  const lit = mix(vec3(0.54, 0.53, 0.57), vec3(1.02, 1.005, 0.999), bounce);
  const thread = tint.mul(float(1.09).add(rim.mul(0.21)));
  const dyed = base
    .mul(lit)
    .mul(thread.mul(0.47).add(0.91))
    .add(vec3(0.109, 0.076, 0.043).mul(thread));
  m.colorNode = mix(base, dyed, cloth);
}
