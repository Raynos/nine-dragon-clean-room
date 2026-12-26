// The wall stair's head, between the bridge and Sparrow Town's stairs: the city laid a platform there, 39 m over the gorge, and no rail round it. Iron rails on all its open
// sides, over each an unseen edge (edges.ts), and two lamps. The places in the city's metres, read off its slabs; built in the hall's (x = 140 - z, z = x - 120).
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { COLD, WARM } from '../../look/parts/parts';
import { post } from './climb';
import { edge, upright } from './edges';
import { RING } from './where';

type At = readonly [x: number, z: number];
/** along the open sides, each with a place on the floor behind it: he is held from there, and whoever glides in gets over it */
const LINES: readonly { on: At; line: readonly At[] }[] = [
  // the platform: north, and the short piece down to the bridge; south as far as the stair, and on from it to the corner; down to the bridge there
  { on: [192, 145], line: [[183.8, 143.75], [183.65, 142.9], [199.1, 140.15]] }, { on: [192, 145], line: [[184.6, 148.7], [184.8, 149.55], [194.75, 147.8]] }, { on: [192, 145], line: [[197.05, 147.4], [200.3, 146.85]] },
  // from the platform's rails on to the first flight's own, which begin 0.8 m farther down: on the east side one ran out there, 11 m down
  { on: [196, 150], line: [[197.05, 147.4], [196.84, 148.35]] }, { on: [196, 150], line: [[194.75, 147.8], [194.86, 148.6]] },
  // the two landings below it: their side over the gorge, and the gap at the end before the next flight
  { on: [198, 156], line: [[195.4, 152.45], [195.72, 153.2], [196.24, 156.85], [196.4, 158.75]] }, { on: [197.4, 158], line: [[197.15, 160.62], [198.7, 160.42]] },
];
/** the first flight has rails of the city's: only the edge over them */
const FLIGHT: readonly { on: At; line: readonly [At, At] }[] = [{ on: [196, 150], line: [[194.78, 148.0], [195.42, 152.5]] }, { on: [196, 150], line: [[196.82, 147.6], [197.42, 152.2]] }];
/** Between the two landings the city's slabs leave a finger's breadth open, 0.15 m at the rail: whoever walks steps over it, but the felt floors ended there, and the arrow led round by the gorge.
 *  An iron sheet lies over it; from, to, in the city's metres */
export const SHEET = { min: [196.3, 156.25], max: [198.6, 156.9], thick: .02 } as const;
const RAD = Math.PI / 180, HIGH = 1.1, HOLDS = 8;
const hall = ([x, z]: At): readonly [number, number] => [140 - z, x - 120];

export function head(s: Set4): void {
  const y = RING.y, { shape } = s;
  const pieces = (line: readonly At[], on: At) => line.slice(1).map((q, i) => {
    const [ax, az] = hall(line[i]!), [bx, bz] = hall(q), [ox, oz] = hall(on), long = Math.hypot(bx - ax, bz - az); let nx = (bz - az) / long, nz = (ax - bx) / long; if ((ox - ax) * nx + (oz - az) * nz > 0) { nx = -nx; nz = -nz; }
    return { ax, az, bx, bz, long, x: (ax + bx) / 2, z: (az + bz) / 2, yaw: Math.atan2(nx, nz) / RAD };
  });
  for (const { on, line } of LINES) for (const { ax, az, bx, bz, long, x, z, yaw } of pieces(line, on)) {
    for (const [h, q] of [[HIGH - 0.02, 0.028], [0.62, 0.016], [0.2, 0.016]] as const) shape.tube([[ax, y + h, az], [bx, y + h, bz]], q, P.iron);
    const posts = Math.max(1, Math.round(long / 1.4)); for (let k = 0; k <= posts; k++) { const t = k / posts, u = ax + (bx - ax) * t, v = az + (bz - az) * t; shape.tube([[u, y - 0.25, v], [u, y + HIGH, v]], 0.024, P.iron); }
    s.solids.push(upright(x, z, yaw, long / 2 + 0.05, y - 0.3, y + HIGH), edge(x, z, yaw, long / 2 + 0.25, y + HIGH, y + HOLDS));
  }
  for (const { on, line } of FLIGHT) for (const { x, z, yaw, long } of pieces(line, on)) s.solids.push(edge(x, z, yaw, long / 2, y + HIGH + 0.2, y + HOLDS));
  { const [ax, az] = hall([SHEET.min[0], SHEET.max[1]]), [bx, bz] = hall([SHEET.max[0], SHEET.min[1]]), top = y + .02 + SHEET.thick; shape.box([ax, y - .05, az], [bx, top, bz], P.iron, { bevel: .008 }); s.solids.push({ tone: 'floor', x: (ax + bx) / 2, y: top - .04, z: (az + bz) / 2, hx: (bx - ax) / 2, hy: .04, hz: (bz - az) / 2 }); }
  for (const [at, deg, colour] of [[[190.5, 142.0], -90, WARM], [[198.4, 144.6], 180, COLD]] as const) { const [x, z] = hall(at); shape.at([x, y, z], deg, () => post(s, colour, 26, 13)); }
}
