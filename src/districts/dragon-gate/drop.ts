// Beside the bridge to West Market the terrace ends over the gorge, and from the lane, the terrace and the bridge one looks down there. The city has
// bare rock in that place and, under the bridge, a pier with smooth sides, 62 m high. Here the rock gets its face, with roots over its edge, and people
// have built their homes on the pier, close under the planks. City metres; nobody gets down there, so nothing of it is solid.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { FLOOR } from './plan';

const KERB: Paint = { scan: 'paving-granite', tint: [.86, .8, .72], wet: .85, grime: .45 }, BEAM: Paint = { scan: 'wood-dark', tint: [1.2, .9, .7], wet: .6, grime: .7 }, MOSS: Paint = { scan: 'rock-dark', tint: [.8, .95, .7], wet: .7, grime: 1 }, DAMP: Paint = { scan: 'concrete-stained', tint: [.62, .6, .56], wet: .9, grime: 1 };
/** the rock's edge at the terrace's height, from the bridge to under the houses: x, z */
const EDGE = [[-32.9, 147.5], [-30.6, 144], [-25.6, 138.7]] as const;
/** the pier's side that looks at the square's houses: its end at the rock, and the one over the gorge */
const NEAR = [-32.43, 147.65] as const, FAR = [-45.86, 138] as const;

export function drop(b: Block): void {
  const s = b.walls, y = FLOOR;
  EDGE.slice(1).forEach(([x1, z1], i) => {
    // (1.1 m out: its hollows go back .7 m, and nowhere may the city's bare rock come through)
    const [x0, z0] = EDGE[i]!, long = Math.hypot(x1 - x0, z1 - z0), ox = (z1 - z0) / long, oz = -(x1 - x0) / long, high = 26, top = i ? y - 1.3 : y - .5;
    b.draw('rock', [(x0 + x1) / 2 + ox * 1.1, top - high, (z0 + z1) / 2 + oz * 1.1], Math.atan2(ox, oz) * 180 / Math.PI, { seed: 43 + i * 6, wide: long + 1.6, high });
  });
  // a kerb under the rail that ends the terrace: nothing juts out over the drop
  s.at([-30.75, y, 145.6], 60, () => { s.box([-1.1, -.55, -.24], [1.1, .035, .5], KERB, { bevel: .02 }); });
  // and from the kerb to the rock's edge: stone with moss, which slopes away over the edge; two pots stand on it
  { const up = y + .012, over = y - .75; type P = readonly [number, number]; const A: P = [-30.15, 143], B: P = [-30.1, 144.9], C: P = [-31.5, 146.9], D: P = [-33, 146.8], E: P = [-32.4, 145.8], F: P = [-30.95, 143.7];
    for (const [p, q, u, v] of [[F, E, B, A], [E, D, C, B]] as const) s.quad([p[0], up, p[1]], [q[0], up, q[1]], [u[0], up, u[1]], [v[0], up, v[1]], MOSS);
    s.quad([-32, over, 143], [-33.5, over, 145.1], [E[0], up, E[1]], [F[0], up, F[1]], MOSS); s.quad([-31.1, over, 142.1], [-32, over, 143], [F[0], up, F[1]], [A[0], up, A[1]], MOSS);
    b.draw('pot', [-31.25, up, 144.85], 30, { seed: 45, high: .8 }); b.draw('pot', [-31.95, up, 145.75], 110, { seed: 48, high: .55 }); }
  s.quad([-30.9, y + .015, 145.3], [-31.6, y + .015, 147], [-29.6, y + .015, 149], [-29.8, y + .015, 145.2], { ...KERB, scan: 'paving-slabs' });
  // the homes on the pier: a beam under them, three storeys, damp stone below. `put`: metres along from the rock, metres out from the pier
  const [ax, az] = NEAR, [bx, bz] = FAR, long = Math.hypot(bx - ax, bz - az), ox = -(bz - az) / long, oz = (bx - ax) / long, low = y - 11.4;
  const put = (d: number, out: number): [number, number] => [ax + (bx - ax) * d / long + ox * out, az + (bz - az) * d / long + oz * out];
  b.distant = true; facade(b, { left: put(0, .06), right: put(long, .06), from: low, top: y - 1.2, seed: 1531, reach: .9 }); b.distant = false;
  const [px, pz] = put(0, .05), [qx, qz] = put(long, .05); s.quad([px, y - 24, pz], [qx, y - 24, qz], [qx, low, qz], [px, low, pz], DAMP);
  s.at([(ax + bx) / 2, 0, (az + bz) / 2], Math.atan2(ox, oz) * 180 / Math.PI, () => {
    s.box([-long / 2, low - .3, 0], [long / 2, low, .7], BEAM, { bevel: .02 });
    for (let i = 0; i < 6; i++) { const u = -long / 2 + (i + .5) * long / 6; s.tube([[u, low - .3, .6], [u, low - 1.7, .06]], .06, BEAM, 5); }
  });
  const [lx, lz] = put(2, .7), [mx, mz] = put(long - 3, .7); lanterns(s, [lx, y - 4.4, lz], [mx, y - 4.4, mz], { seed: 77, count: 5 });
  for (const d of [4, 10]) { const [x, z] = put(d, 1.6); s.lamp({ at: [x, y - 4.9, z], colour: [1, .62, .3], power: 34, reach: 9, kind: 'lamp' }); }
}
