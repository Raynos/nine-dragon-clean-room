// The covered way from the walk behind the stalls to the White Wards, 37 m long and 4.3 m wide. Whoever visits the sick goes through here: green steel ribs, boards
// up to the hip, and over them open wire, through which the gorge is seen. The lamps are warm at our end and white at theirs.
// Its walls, floor and roof are the city's bodies; this is what one sees of them.
import * as THREE from 'three/webgpu';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { dyed, p, plain } from '../../look/things/make';
import { wind } from './blown';
import { COVERED, DECK } from './where';

const RIB: Paint = p('metal-flaking', [.34, .62, .54], { wet: .3, grime: .55 }), BOARD: Paint = p('wood-planks', [.72, .95, .82], { turn: true, grime: .55 }), RAIL: Paint = p('wood-planks', [1.15, .8, .5], { grime: .4 }), ROOF: Paint = p('roof-tin', [.5, .56, .54], { grime: .7 }), FLOOR: Paint = p('metal-sheet', [.5, .52, .5], { wet: .3, grime: .7 }), WIRE: Paint = p('metal-flaking', [.62, .64, .6], { grime: .4 }), IRON: Paint = p('metal-flaking', [.4, .44, .42], { grime: .6 });
const { x0, x1, z0, z1, high } = COVERED, MIDDLE = (x0 + x1) / 2, N = 20, STEP = (z1 - z0) / N, SLIT = .1;
type RGB = [number, number, number];
/** 0 at our end, 1 at the White Wards' */
const over = (z: number): number => (z1 - z) / (z1 - z0), mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export function coveredWay(b: Block): void {
  const s = b.walls, r = dice(1908), top = DECK + high;
  for (let i = 0; i < N; i++) {
    const a = z0 + i * STEP + SLIT, e = z0 + (i + 1) * STEP - SLIT, long = e - a, k = over((a + e) / 2), shade = .85 + r() * .3;
    s.quad([x0, DECK + .012, e], [x1, DECK + .012, e], [x1, DECK + .012, a], [x0, DECK + .012, a], { ...FLOOR, tint: [.5 * shade, .52 * shade, .5 * shade] }, { u0: 0, v0: a });
    s.quad([x0, top, a], [x1, top, a], [x1, top, e], [x0, top, e], ROOF, { u0: 0, v0: a });
    for (const [x, side] of [[x0, 1], [x1, -1]] as const) {
      // boards to the hip, a rail worn by hands, and wire, mended here and there with tin
      const n = 8, w = long / n; for (let j = 0; j < n; j++) { const c = .8 + r() * .35; s.box([Math.min(x, x + side * .05), DECK + .02, a + j * w + .006], [Math.max(x, x + side * .05), DECK + .98, a + (j + 1) * w - .006], { ...BOARD, tint: [.72 * c, .95 * c, .82 * c] }, { bevel: .006 }); }
      s.tube([[x + side * .13, DECK + 1.02, a], [x + side * .13, DECK + 1.02, e]], .032, RAIL, 8, true); for (const z of [a + .2, e - .2]) s.tube([[x + side * .02, DECK + .93, z], [x + side * .13, DECK + 1, z]], .014, IRON, 5);
      for (let j = 0; j < 2; j++) { const q0 = a + j * long / 2 + .03, wide = long / 2 - .06, mended = r() < .12;
        if (mended) s.box([Math.min(x, x + side * .03), DECK + 1.12, q0], [Math.max(x, x + side * .03), DECK + 2.62, q0 + wide], IRON, { bevel: .006 });
        // open wire: one hears the wind here, and looks down into the gorge
        else { const c = x + side * .015; for (let k = 1; k < 9; k++) s.box([c - .003, DECK + 1.12, q0 + wide * k / 9 - .003], [c + .003, DECK + 2.62, q0 + wide * k / 9 + .003], WIRE, { skip: 'yY' }); for (let k = 0; k <= 12; k++) s.box([c - .003, DECK + 1.12 + k * .125 - .003, q0], [c + .003, DECK + 1.12 + k * .125 + .003, q0 + wide], WIRE, { skip: 'zZ' }); }
        for (const y of [1.62, 2.12]) s.box([Math.min(x, x + side * .03), DECK + y - .014, q0], [Math.max(x, x + side * .03), DECK + y + .014, q0 + wide], RIB); }
      s.box([Math.min(x, x + side * .08), DECK + 2.62, a], [Math.max(x, x + side * .08), DECK + 2.74, e], RIB, { bevel: .01 }); s.box([Math.min(x, x + side * .06), DECK + 2.74, a], [Math.max(x, x + side * .06), top, e], BOARD);
    }
  }
  // a rib at each slit, half as wide as it, so that the evening comes in beside it
  for (let i = 0; i <= N; i++) { const z = z0 + i * STEP; for (const [x, side] of [[x0, 1], [x1, -1]] as const) { s.box([x + side * .02 - .06, DECK, z - .05], [x + side * .02 + .06, top, z + .05], RIB, { bevel: .01 }); const c = x + side * .08; s.tube([[c, top - .7, z], [c + side * .7, top - .05, z]], .035, RIB, 6); } s.box([x0, top - .13, z - .05], [x1, top - .01, z + .05], RIB, { bevel: .01 }); }
  // the lamps, from the bridge's yellow to the wards' white
  for (let i = 1; i < N; i += 3) { const z = z0 + (i + .5) * STEP, k = over(z), c = mix([1, .64, .32], [.8, .94, 1], k); s.tube([[MIDDLE, top, z], [MIDDLE, top - .3, z]], .012, IRON, 4); s.box([MIDDLE - .1, top - .42, z - .42], [MIDDLE + .1, top - .3, z + .42], IRON, { bevel: .02 }); s.box([MIDDLE - .05, top - .45, z - .38], [MIDDLE + .05, top - .41, z + .38], plain(c, { glow: .9 })); s.lamp({ at: [MIDDLE, top - .62, z], colour: c, power: 46, reach: 8.5, kind: 'lamp' }); }
  // what visitors leave on the shelf along the west side: flowers in tins, a thermos, oranges. More of it nearer to the wards
  const shelf = x0 + .3; for (let i = 0; i < N; i++) { const z = z0 + (i + .5) * STEP; if (r() > .25 + over(z) * .6) continue; s.box([x0 + .05, DECK + 1.06, z - .55], [x0 + .4, DECK + 1.1, z + .55], RAIL, { bevel: .008 });
    const at = z - .3 + r() * .5; if (r() < .6) { s.tube([[shelf, DECK + 1.1, at], [shelf, DECK + 1.24, at]], .05, IRON, 9, true); for (let j = 0; j < 5; j++) { const t = j * 1.26 + i, h: V3 = [shelf + Math.sin(t) * .09, DECK + 1.42 + (j % 3) * .05, at + Math.cos(t) * .09]; s.tube([[shelf, DECK + 1.22, at], h], .005, dyed([.08, .2, .07]), 4); s.box([h[0] - .032, h[1] - .02, h[2] - .032], [h[0] + .032, h[1] + .03, h[2] + .032], plain(j % 2 ? [.82, .78, .7] : [.8, .5, .12]), { bevel: .014 }); } }
    else { s.tube([[shelf, DECK + 1.1, at], [shelf, DECK + 1.38, at]], .055, dyed([.5, .08, .06]), 10, true); s.tube([[shelf, DECK + 1.38, at], [shelf, DECK + 1.44, at]], .035, plain([.7, .7, .66]), 9, true); } }
}
/** cloths over the way at our end and in its middle: whoever comes through pushes them aside, and between two people the wind does */
const CLOTHS = [z1 - .25, z1 - 14.8] as const, STRIPS = 5;
const euler = new THREE.Euler();
export const curtains = (): { shape: Shape; at(s: number, m: THREE.Matrix4): void }[] => CLOTHS.flatMap((z, k) => Array.from({ length: STRIPS }, (_, i) => {
  const s = new Shape(), w = (x1 - x0 - .3) / STRIPS, drop = .78, x = x0 + .15 + w * (i + .5), c: RGB = k ? [.5, .54, .5] : [.07, .2, .34], n = 5;
  for (let j = 0; j < n; j++) { const y0 = -drop * (j + 1) / n, y1 = -drop * j / n, f = (q: number): number => Math.sin(q * 3) * .02, paint = dyed(c.map((v) => v * (.9 + (j % 2) * .12)) as RGB, { grime: .4 }), h = w / 2 - .01; s.quad([-h, y0, f(j + 1)], [h, y0, f(j + 1)], [h, y1, f(j)], [-h, y1, f(j)], paint); s.quad([h, y0, f(j + 1)], [-h, y0, f(j + 1)], [-h, y1, f(j)], [h, y1, f(j)], paint); }
  return { shape: s, at: (t: number, m: THREE.Matrix4): void => { const g = wind(t, i * 3) * (k ? .35 : 1); m.makeRotationFromEuler(euler.set(g * .5 + Math.sin(t * 3.1 + i) * .07 * g, 0, 0, 'YXZ')).setPosition(x, DECK + high - .16, z); } };
}));
