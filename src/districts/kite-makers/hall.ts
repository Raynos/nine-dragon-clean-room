// What only this part has: the kite makers' hall with its red pillars, the climb of drying floors up to the roof over the yard, washing from house to house, the deck under the flying ground; and
// all that is of paper, cane and string, out of the Kite Roofs' own set.
import type { Solid } from '../../core/place';
import { KITE_ROOFS, type KiteRoofsName } from '../../look/catalogue/kite-roofs';
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { GOLD, KERB, RED, STONE, WARM } from '../quarter';
import { COVER, GROUND, HALL, Y, rim } from './plan';
import { sailCourt } from './sail-court';

const CANE: Paint = { scan: 'wood-planks', tint: [1.05, .82, .5], wet: .4, grime: .5 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.8, .66, .5], wet: .4, grime: .7 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.6, .58, .55], wet: .6, grime: 1 };
/** Four floors of cane where paper dries, each a step higher, before the south side of the yard's roof: from the last one he is on it. Their middle, half their size and their top */
export const STEPS = [[187.2, -183.6, 1, 1, 1.25], [189.3, -183.9, 1, 1, 2.5], [191.4, -184.2, 1, 1, 3.75], [193.5, -184.5, 1, 1, 5]].map(([x, z, hx, hz, up]) => ({ x: x!, z: z!, hx: hx!, hz: hz!, top: Y + up! }));
type Hung = readonly [name: KiteRoofsName, x: number, z: number, turn: number, /** over the paving; what hangs is not solid */ up?: number];
const TIED = ['kite-swallow', 'kite-goldfish', 'kite-hawk', 'kite-butterfly', 'kite-bat', 'kite-eight'] as const;
export const THINGS: readonly Hung[] = [
  // the hall: benches down its middle, what they need beside them, and what is finished along its outer side
  ['kite-bench', 180.5, -198.6, 88], ['spool-rack', 180.4, -200.2, 178], ['kite-bench', 181, -204.6, 86], ['splits-bundle', 181.9, -204.6, 86], ['kite-bench', 182, -209.8, 84], ['spool-rack', 181.6, -211.4, 174],
  ['kite-rack', 176.6, -199.4, -92], ['kite-rack', 178, -210.3, -96], ['line-reel', 185, -198.4, 200], ['kite-rack', 185.9, -209.4, 84], ['paper-line', 184.8, -204.2, 86],
  ['dragon-kite', 181.2, -204.4, -92, 3.7], ...([[177.8, -200.6, 4.3], [183.4, -200.2, 4.6], [178.8, -205.2, 4.6], [184, -209.6, 4.2], [180.2, -210.4, 4.7], [184.6, -214.8, 4.4], [181.6, -215.4, 4.2]] as const).map(([x, z, up], i): Hung => [TIED[i % TIED.length]!, x, z, -92 + i % 3 * 20, up]),
  // sold on the street, before the houses
  ['kite-stall', 173.9, -181.8, -90], ['kite-stall', 174.3, -190, -92],
  // the yard: paper dries in rows
  ['paper-line', 189.4, -198.2, 5], ['paper-line', 193, -198.6, 5], ['paper-line', 189.8, -202, 8], ['paper-line', 193.4, -202.4, 8], ['spool-rack', 196.6, -201.8, -94], ['kite-rack', 187.7, -205.2, 86], ['line-reel', 187.9, -181.2, 30],
  // the flying ground: reels at the lip, and what says where the wind comes from
  ['line-reel', rim(-233.4) + 1.6, -233.4, -90], ['line-reel', rim(-238) + 1.6, -238, -90], ['line-reel', 197, -240.1, 180], ['wind-sock', 181.4, -240.4, 30], ['whirl-pole', 203.1, -240.6, 0], ['whirl-pole', 175.9, -226.1, 0], ['kite-rack', 199.4, -227.2, 180], ['kite-bench', 202.6, -234.6, -90],
];
const LAUNDRY = [[185.3, 4.3, -183, 197, 4.6, -188.6], [185.4, 5.3, -193, 197.2, 5.2, -195.2], [198.2, 4.6, -203.8, 188.4, 5, -206.6], [198.6, 4.8, -209.4, 188.8, 4.6, -212], [191.3, 4.6, -219.4, 201, 5, -216.8]] as const;

function pillars({ walls: s }: Block): void {
  const top = HALL.ceiling - .02;
  for (const [i, [x, z, yaw]] of HALL.pillars.entries()) s.at([x, Y, z], yaw, () => {
    s.box([-1.12, .5, -.72], [1.12, top - Y, .72], RED, { skip: 'yY' }); s.box([-1.26, 0, -.86], [1.26, .5, .86], KERB, { skip: 'y', bevel: .03 }); s.box([-1.18, 4.9, -.78], [1.18, 5.1, .78], GOLD, { bevel: .02 }); s.box([-1.3, top - Y - .5, -.9], [1.3, top - Y, .9], STONE, { skip: 'Y' });
    if (i % 3 === 1) for (const v of [-1, 1]) s.lamp({ at: [v * 2.5, 4.6, 0], colour: WARM, power: 34, reach: 10, kind: 'lamp' });
  });
  // lanterns along both open sides, from pillar to pillar
  for (const row of [0, 2]) for (const i of [0, 3]) { const [ax, az] = HALL.pillars[i + row]!, [bx, bz] = HALL.pillars[i + row + 3]!; lanterns(s, [ax, Y + 5.6, az], [bx, Y + 5.6, bz], { seed: 210 + i + row, count: 4 }); }
}
/** posts, a floor of boards, and a rail of cane on the side where nobody steps on */
function climb({ walls: s }: Block): void {
  for (const { x, z, hx, hz, top } of STEPS) {
    for (const u of [-1, 1]) for (const v of [-1, 1]) s.tube([[x + u * (hx - .08), Y, z + v * (hz - .08)], [x + u * (hx - .08), top - .1, z + v * (hz - .08)]], .05, CANE, 6); s.box([x - hx, top - .12, z - hz], [x + hx, top, z + hz], BOARDS, { bevel: .015 });
    if (top - Y > 2) for (const v of [-1, 1]) s.tube([[x - hx + .08, Y + .2, z + v * (hz - .08)], [x + hx - .08, top - .2, z + v * (hz - .08)]], .035, CANE, 5);
  }
}
/** the flying ground hangs out over the lower roofs: a deck, and beams under it */
function deck({ walls: s }: Block): void {
  const { x1, z0, z1 } = GROUND; s.box([180, Y - .9, z0 + .1], [x1, Y - .06, z1 - 2], UNDER, { skip: 'Y' }); for (let x = 182; x < x1; x += 5) s.box([x - .3, Y - 1.7, z0 + .2], [x + .3, Y - .9, z1 - 2], UNDER, { skip: 'Y' });
}
export const more = (b: Block): void => {
  pillars(b); climb(b); deck(b); sailCourt(b.walls);
  for (const [i, [ax, ay, az, bx, by, bz]] of LAUNDRY.entries()) b.draw('line', [ax, Y + ay, az], 0, { seed: 340 + i * 7, to: [bx - ax, by - ay, bz - az] });
};
const turned = (x: number, y: number, z: number, hx: number, hy: number, hz: number, turn: number): Solid => { const t = turn * Math.PI / 360; return { tone: 'wall', x, y, z, hx, hy, hz, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
export const also = (): Solid[] => [
  ...HALL.pillars.map(([x, z, yaw]) => turned(x, Y + 2, z, 1.2, 2, .8, yaw)), ...STEPS.map(({ x, z, hx, hz, top }): Solid => ({ tone: 'floor', x, y: (Y + top) / 2, z, hx, hy: (top - Y) / 2, hz })),
  ...THINGS.flatMap(([name, x, z, turn, up]) => { if (up !== undefined) return []; const [w, h, d] = KITE_ROOFS[name].size; return [turned(x, Y + h / 2, z, w * .46, h / 2, d * .46, turn)]; }),
];
/** the roof he climbs to */ export const roof = COVER;
