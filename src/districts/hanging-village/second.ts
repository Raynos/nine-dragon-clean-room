// The village's second street, over the path's foot: three houses side by side, five floors of them, each with a gallery deep enough to cook on, and a stair
// of its own up from the yards. The first street makes rope; this one feeds it. Measured on the city's own pieces, which stay solid under it.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { doorOf, luck } from './houses';
import type { House } from './where';

/** the three houses of the lowest floor: middle along the cliff, how wide, the middle of the floor. Each floor is 6.25 m higher and stands 375 mm further back */
const COLUMNS = [{ z: -160.01, wide: 6.31, x: -176.05 }, { z: -153.59, wide: 6.43, x: -175.8 }, { z: -147.12, wide: 6.43, x: -175.6 }] as const, FLOOR = 331.25, UP = 6.25, BACK = .3735;
/** (between the fourth floor and the last one there is only rock) */
export const SECOND: readonly House[] = [0, 1, 2, 3, 5].flatMap((k) => COLUMNS.map(({ z, wide, x }, i): House => ({ id: `b${i}h${k}`, x: x - BACK * k, z, wide, turn: 90, row: k, foot: 1.55, y: FLOOR + UP * k, edge: 3.15 })));
/** how high things hang under its eaves */
export const EAVE = 2.42;
/** a place before a house, in the city's metres: `along` its front from the middle, counted away from its door, and `out` from the floor's middle (the wall stands at 1.25, the edge is at 3.15) */
export const before = (h: House, along: number, out: number): V3 => { const away = doorOf(h) < 0 ? 1 : -1; return [h.x + out, h.y! + .03, h.z - away * along]; };
/** its stair: from the yards up to the ninth landing, beside the first house */
const RUNS = [-174.06, -175.31, -174.06, -175.73, -174.48, -176.16, -174.91, -176.63, -175.38], LANDS = [[-175.59, 4.3], [-175.68, 4.5], [-175.94, 5], [-176.15, 4.6], [-176.45, 5.2], [-176.58, 4.6], [-176.94, 5.3], [-177.05, 4.6], [-177.36, 5.2]] as const;
export const STAIR = {
  flights: RUNS.map((x, i) => ({ x, y: 324.92 + 3.125 * i })), turns: { south: -164.57, north: -169.4, wide: 1.15, rise: 3.11, steps: 17 }, id: 'second ',
  landings: LANDS.map(([x, deep], i) => ({ x, z: i % 2 ? -163.94 : -170.03, y: 328.12 + 3.125 * i, deep })),
};
const wood = (k: number): Paint => ({ scan: 'wood-planks', tint: [1.35 * k, 1.08 * k, .82 * k], wet: .35, grime: .45 }), OLD: Paint = { scan: 'wood-dark', tint: [1.15, .9, .7], wet: .3, grime: .45 };
/** what joins it: a step of planks from the stair's landing to each first gallery, boards over the gap between two houses, and a rail where the street ends over the path */
export function secondRow(s: Shape): void {
  for (const h of SECOND) {
    const y = h.y!, edge = h.x + 3.15, i = Number(h.id[1]), k = h.row;
    if (i === 0 && k < 5) for (let n = 0; n < 5; n++) { const c = luck('sill', k * 9 + n); s.box([edge - 1.75 + n * .34, y + .03, -163.75], [edge - 1.42 + n * .34, y + .055, -162.7 + c * .12], wood(.8 + c * .4), { bevel: .008 }); }
    if (i) for (let n = 0; n < 5; n++) { const c = luck('gap', i * 50 + k * 9 + n), z = h.z - h.wide / 2; s.box([edge - 1.8 + n * .35, y + .03, z - .5 + c * .1], [edge - 1.46 + n * .35, y + .05, z + .42 + c * .1], wood(.8 + c * .4), { bevel: .008 }); }
    if (i === 2) { const z = h.z + h.wide / 2 - .08; for (const up of [.5, 1]) s.tube([[edge - 1.85, y + up, z], [edge - .1, y + up - .02, z]], .035, wood(1.1), 6); for (const x of [edge - 1.8, edge - .95, edge - .12]) s.tube([[x, y - .3, z], [x, y + 1.1, z]], .045, OLD, 6, true); }
  }
}
