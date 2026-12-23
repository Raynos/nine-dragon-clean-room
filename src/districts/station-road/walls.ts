// What closes Station Road beside the shutters at its ends: the wall of the goods yard, from the arch's shutter to the last house at the cliff, with its iron
// gates shut, and a short wall in the south between the shutter and the corner house. Without them one walks round both shutters over the open ground.
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { painted, turned } from '../../look/things/make';
import { turned as boxTurn } from './plan';

const G = 250.1, HIGH = 3.5, THICK = .32, /** m */ TOP = 8;
export interface Wall { from: readonly [number, number]; to: readonly [number, number]; /** m from its start: the middle of a pair of iron gates in it */ gates?: number }
export const WALLS: readonly Wall[] = [{ from: [143.95, -51], to: [174.7, -36.15], gates: 15.5 }, { from: [204.5, 55.35], to: [205.35, 52.2] }];
const BRICK: Paint = { scan: 'paving-blocks', tint: [.72, .56, .48], wet: .8, grime: 1 }, CAP: Paint = { scan: 'concrete-cast', tint: [.66, .64, .6], wet: .9, grime: 1 }, FOOT: Paint = { scan: 'concrete-stained', tint: [.55, .53, .5], wet: .9, grime: 1 }, LEAF: Paint = { scan: 'metal-green', tint: [.7, .85, .75], wet: .6, grime: 1 }, RUST: Paint = { scan: 'metal-flaking', tint: [.95, .5, .32], wet: .7, grime: 1 }, IRON = painted([.03, .07, .055], { wet: .6 });
const GATE = 2.3;
const run = ({ from: [a, b], to: [c, d] }: Wall): { long: number; turn: number; at: V3 } => ({ long: Math.hypot(c - a, d - b), turn: Math.atan2(-(d - b), c - a) * 180 / Math.PI, at: [a, G, b] });

export function walls(s: Shape, all: readonly Wall[] = WALLS): void {
  for (const w of all) {
    const { long, turn, at } = run(w), h = THICK / 2, mid = w.gates, parts = mid === undefined ? [[0, long]] : [[0, mid - GATE], [mid + GATE, long]];
    s.at(at, turn, () => {
      for (const [x0, x1] of parts as [number, number][]) {
        s.box([x0, -.2, -h - .05], [x1, .42, h + .05], FOOT, { bevel: .02 }); s.box([x0, .42, -h], [x1, HIGH - .14, h], BRICK, { skip: 'yY' }); s.box([x0, HIGH - .14, -h - .07], [x1, HIGH, h + .07], CAP, { bevel: .025 });
        const n = Math.max(1, Math.round((x1 - x0) / 3.8)); for (let i = 0; i <= n; i++) { const x = Math.min(x1 - .24, Math.max(x0 + .24, x0 + (x1 - x0) * i / n)); s.box([x - .24, 0, -h - .12], [x + .24, HIGH + .12, h + .12], BRICK, { skip: 'yY' }); s.box([x - .3, HIGH + .12, -h - .18], [x + .3, HIGH + .26, h + .18], CAP, { bevel: .03 }); s.tube([[x, HIGH + .26, 0], [x, HIGH + .82, 0]], .016, IRON, 5); }
        // three wires over it, from post to post
        for (const y of [.42, .6, .78]) s.tube([[x0 + .24, HIGH + y, 0], [x1 - .24, HIGH + y, 0]], .007, IRON, 3);
      }
      if (mid === undefined) return;
      for (const e of [-1, 1]) s.at([mid + e * GATE, 0, 0], e < 0 ? 0 : 180, () => {
        s.box([.03, .1, -.035], [GATE - .03, 3.1, .035], LEAF, { bevel: .01 }); for (const y of [.12, 1.55, 2.98]) for (const z of [-.06, .06]) s.box([.03, y, z - .02], [GATE - .03, y + .12, z + .02], RUST, { bevel: .008 }); for (const x of [.03, GATE - .15]) for (const z of [-.06, .06]) s.box([x, .12, z - .02], [x + .12, 3.1, z + .02], RUST, { bevel: .008 });
        for (let i = 1; i < 12; i++) s.box([i * GATE / 12 - .01, .24, -.045], [i * GATE / 12 + .01, 2.98, .045], RUST, { skip: 'yY' }); for (let i = 0; i < 9; i++) s.tube([[.16 + i * .25, 3.1, 0], [.16 + i * .25, 3.42, 0]], .012, IRON, 4);
      });
      // a chain where the leaves meet, and a lamp over them
      for (const z of [-.12, .12]) s.tube([[mid - .3, 1.42, z], [mid, 1.24, z * 1.25], [mid + .3, 1.42, z]], .02, IRON, 5, true);
      const side = 1; s.tube([[mid - GATE - .24, 3.3, side * h], [mid - GATE - .24, 3.95, side * .4], [mid - GATE - .24, 3.95, side * .9], [mid - GATE - .24, 3.75, side]], .024, IRON, 6, true); turned(s, [mid - GATE - .24, 3.45, side], [[.3, 0], [.31, .012], [.22, .1], [.07, .2], [.04, .3], [0, .31]], IRON, 14);
      s.lamp({ at: [mid - GATE - .24, 3.3, side], colour: [1, .74, .43], power: 40, reach: 11, kind: 'lamp' });
    });
  }
}
/** they are walls also where the gates are: these stay shut. Unseen they go on above, as the shutters beside them do: nobody climbs over from a lorry */
export const wallSolids = (all: readonly Wall[] = WALLS): Solid[] => all.map((w) => { const { long, turn, at: [x, y, z] } = run(w), t = turn * Math.PI / 180; return { x: x + Math.cos(t) * long / 2, y: y + TOP / 2 - .2, z: z - Math.sin(t) * long / 2, hx: long / 2, hy: TOP / 2, hz: THICK / 2 + .1, rot: boxTurn(turn), tone: 'wall' }; });
