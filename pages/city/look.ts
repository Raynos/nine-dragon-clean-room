// How the grey city is drawn: light walls with a grid of one metre, and much light from the sky, so that a street in the shade shows its
// shape. The plain look of the other test pages (src/page/draw.ts) is made for open ground, and in here its walls are nearly black.
import * as THREE from 'three/webgpu';
import { abs, attribute, color, fract, fwidth, max, mix, normalWorld, positionWorld, select, smoothstep, vec2 } from 'three/tsl';
import type { Look } from '../../src/page/draw';

/** floors, walls, two that only tests have, and bare rock (the order of src/page/cells.ts, TONES, and the ground after them) */
const HEX = [0xa9a69c, 0x9f9b92, 0x7fae86, 0xb5705f, 0x98a086];

export function lightGrey(): Look {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 }), n = abs(normalWorld), p = positionWorld, tone = attribute<'vec4'>('tone', 'vec4').x.mul(255);
  const at = select(n.y.greaterThan(0.5), p.xz, select(n.x.greaterThan(0.5), p.zy, p.xy)), off = abs(fract(at.sub(0.5)).sub(0.5)), w = fwidth(at);
  const line = smoothstep(vec2(0), w.mul(1.5), off).oneMinus().mul(smoothstep(0.12, 0.45, w).oneMinus());
  let c = color(HEX[0]) as unknown as ReturnType<typeof mix>;
  for (let i = 1; i < HEX.length; i++) c = select(tone.greaterThan(i - 0.5), color(HEX[i]), c) as unknown as typeof c;
  // (undersides a little darker, so that a floor overhead is told from a wall)
  const under = smoothstep(-0.9, -0.4, normalWorld.y).mul(0.35).add(0.65);
  m.colorNode = mix(c, c.mul(0.72), max(line.x, line.y)).mul(under);
  return { material: m };
}
/** the sky's light, on the plain fill of the page */
export function brighter(fill: THREE.HemisphereLight): void { fill.color.set(0xdfeaf2); fill.groundColor.set(0xa39c92); fill.intensity = 3; }
