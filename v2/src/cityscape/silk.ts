import * as THREE from 'three/webgpu';
import { SILK_SPAN } from '../core/canvas-roof';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, float, mix, normalWorldGeometry, positionGeometry, sin, texture, uniform, vec2, vec3 } from '../look/tsl';
import { BOLTS, clothY } from '../places/stack/market';
import { silkPrint } from './silk-print';
import { AMBER, BOTH, STEEL } from './hoist';

// The two richest sets of fish flank the steps to the live tanks.
// Elsewhere, the same dyes run thinner on sun-bleached bolts.
const lengths = [
  [0x94232d, 1, .84], [0x30476a, 0, .44], [0xd48732, 1, .35],
  [0x236e71, 0, .96], [0x98182a, 0, 1], [0x385d47, 1, .81],
  [0x2a4265, 0, .87], [0xc34f39, 1, .49], [0xcd9552, 0, .58],
] as const;

// Only these two-sided panels use the ink shader. Keep cords, the brass
// pole shoes and the stalls together in the existing workshop pass.
export function silkPanels(g: Geo, fittings: Geo, phone: boolean) {
  const { left, width } = SILK_SPAN;
  for (const [index, bolt] of BOLTS.entries()) {
    const base = clothY(bolt), [dye, panel, strength] = lengths[index];
    const point = (u: number, v: number, p: THREE.Vector3) => p.set(left + width*u,
      base + SILK_SPAN.rise(bolt, u, v), SILK_SPAN.z(bolt, u, v));
    const start = g.face.length, cols = phone ? 10 : 16;
    g.hex(dye).surf(S.cloth).grid(cols, phone ? 12 : 20, point, 1, 1, true);
    for (let k = start; k < g.face.length; k += 4) {
      // The material consumes local UV, print number and dye strength.
      const u = g.face[k], v = g.face[k+1];
      g.face[k] = index % 2 ? u : 1-u;
      g.face[k+2] = panel;
      g.face[k+3] = strength;
      const fold = 1 + .135 * Math.sin(bolt + 1.84*u + 13.7*v) + .045 * Math.sin(24*u - 9*v);
      for (let ch = 0; ch < 3; ch++) g.col[k+ch] *= fold;
    }
    for (const v of [0, 1]) {
      const hem = Array.from({length: cols+1}, (_, i) => point(i/cols, v, V3(0,0,0)));
      fittings.hex(AMBER).tube(hem, .024, 4);
      for (const end of [0, cols]) {
        const {x,y,z} = hem[end], side = end ? -1 : 1;
        fittings.hex(STEEL).box(.097, .386, .186, x, y, z);
        fittings.hex(AMBER).cyl(.074, .074, .239, 6, x - (end ? .209 : .03), y, z, 'x');
        fittings.hex(0x67311e).tube([V3(x,y-.13,z), V3(x+.52*side,y-.194,z), V3(x,y+.13,z)], .026, 5);
      }
    }
    // The side rails keep the cloth tight between the four supports.
    for (const side of BOTH) {
      const u = (side+1)/2, a = point(u, 0, V3(0,0,0)), b = point(u, 1, V3(0,0,0));
      fittings.hex(STEEL).tube([a,b], .038, 5);
    }
  }
}

export function silkMaterial(t: ReturnType<typeof uniform>, phone: boolean) {
  const m = new THREE.MeshStandardNodeMaterial();
  m.name = 'West Market • printed silk';
  if (typeof document === 'undefined') return m;
  const f = attribute('aFace', 'vec4'), dye = attribute('aCol', 'vec4').rgb;
  const uv = vec2(f.x.mul(.992).add(.004), float(.996).sub(f.z.mul(.5)).sub(f.y.mul(.492)));
  const print = texture(silkPrint(phone), uv);
  const ink = print.a.mul(f.w);
  const p = positionGeometry, wind = sin(p.z.mul(2.75).add(p.x.mul(1.84)).sub(t.mul(2.45)));
  // Both long hems and both wall ties stay fixed. A passing gust never
  // shifts the open strip of sky between lengths or the map of shelter.
  const billow = sin(f.x.mul(Math.PI)).mul(sin(f.y.mul(Math.PI))).mul(wind);
  m.positionNode = p.add(vec3(0, billow.mul(.065), 0));
  const fabric = mix(dye, print.rgb, ink);
  const crease = abs(normalWorldGeometry.z).mul(.28);
  m.colorNode = fabric;
  m.emissiveNode = fabric.mul(crease.add(.275).add(billow.mul(.041)));
  m.roughnessNode = float(.79).sub(ink.mul(.3));
  m.metalnessNode = ink.mul(.16);
  return m;
}
