// Grey hair. It is the palest, most colourless thing on anybody in the street, so it takes on whatever colour falls on it: under an evening sky it
// stood there bright blue. Real grey hair is a little yellow, and between its strands the light of the open sky gets lost; the lamps and the sun, which
// come from one side, light it as before. For every shader that draws the hair of the bodies (materials.ts, crowd/lite.ts).
import { dot, mix, smoothstep, vec3 } from 'three/tsl';

/** grey hair gives back this much of each colour */
const WARM = [1.04, 0.87, 0.64] as const;
/** the same as plain numbers, for a figure far away whose points carry their colour: nothing tells its hair which light comes from the sky, so it is a little darker instead */
export function greyTone(c: readonly number[]): number[] {
  const x = Math.max(0, Math.min(1, (c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722 - 0.06) / 0.14)), k = x * x * (3 - 2 * x);
  return c.map((v, i) => v * (1 + (WARM[i] * 0.8 - 1) * k));
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** `open`: how much of the light from all round reaches it (a material's aoNode); black and brown hair stays as it is */
export function greyHair(base: any, isHair: any): { colour: any; open: any } {
  const grey: any = smoothstep(0.06, 0.2, dot(base, vec3(0.2126, 0.7152, 0.0722))).mul(isHair);
  return { colour: base.mul(mix(vec3(1), vec3(...WARM), grey)), open: grey.mul(-0.42).add(1) };
}
