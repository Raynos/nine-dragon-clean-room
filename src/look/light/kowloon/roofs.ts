import * as THREE from 'three/webgpu';
import { If } from 'three/tsl';
import { Fn, abs, float, floor, fract, max, min, mix, smoothstep, step, texture, vec2, vec3 } from '../../tsl';
import { gradients } from '../../parts/grad';
import { pictureAt } from '../../pictures';
import sheet from '../../painted/roofyards.ktx2?url';

export async function roofPicture(): Promise<THREE.Texture | undefined> {
  const map = await pictureAt(sheet);
  if (!(map as THREE.CompressedTexture).isCompressedTexture) {
    map.dispose();
    return;
  }
  map.name = 'Roof yards';
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

// One yard per lot. Keep the original metal covers on lift rooms,
// spires, vessels and narrow roofs. Take derivatives before masking
// out the walls. The last few texels fade into the unpainted render
// before a coarse mip can bleed the adjacent yard across the parapet.
export function roofFinish(map: THREE.Texture, plain: N, roof: N, tank: N, part: N, size: N, seed: N, point: N): N {
  return Fn(() => {
    const yard = fract(vec2(11,73).mul(seed));
    const flip = step(.5,fract(vec2(31,59).mul(seed))).mul(2).sub(1);
    const face = point.mul(flip).mul(.5);
    const [dx,dy] = gradients(face);
    const span = abs(dx).add(abs(dy));
    const resolve = smoothstep(.072,.016,max(span.x,span.y));
    const width = smoothstep(8,15,min(size.x,size.y));
    const weight = roof.mul(tank.oneMinus()).mul(step(-.65,part)).mul(step(part,0))
      .mul(resolve).mul(width);
    const coat = vec3(plain).toVar('yardPlaster');
    If(weight.greaterThan(.001), () => {
      const centre = floor(yard.mul(2)).mul(.5).add(.25);
      const sample = texture(map,centre.add(face.mul(.995))).grad(dx,dy).rgb;
      const value = sample.mul(1.23).add(float(.026));
      coat.assign(mix(coat,value,weight.mul(.94)));
    });
    return coat;
  })();
}
