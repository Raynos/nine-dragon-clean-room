// The terrace before Red Door as mission 6's first scenes have it: the city's own, dressed by the street kit (src/look/street/terrace.ts), on a dry late
// afternoon, with the plain red door open that they hung in mission 3. A place of its own, in the city's metres: the climb and the roof are the block's
// (ground.ts). Its second deck breaks through later, so nothing of the story is fixed to it.
//
//   show('supper', 'none' | 'out' | 'creeps')    the table at the foot of the steps with four bowls; and they slide, all the same way, but for Kang's
import * as THREE from 'three/webgpu';
import type { BuildPlace, Game, Mark } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { openHomes, openStreet } from '../catalogue/red-door';
import { Green } from '../green/green';
import { Shape } from '../parts/shape';
import { neighbours as cityRound } from '../stand/neighbours';
import { terraceFolk, type Neighbour } from '../street/folk';
import { streetLook } from '../street/look';
import { joinRails, type Front, type StreetPlan } from '../street/plan';
import { theatreOf, withTheatre } from '../street/terrace';
import { ALONG, TERRACE, spot } from '../street/where';
import { airAt } from './city';
import { painted } from './furnish';

const rail = (id: string, left: Front['left'], right: Front['right']): Front => ({ id, kind: 'rail', left, right, foot: [192, 192], top: 192, deep: 0, doors: [] });
const house = (id: string, left: Front['left'], right: Front['right'], foot: Front['foot'], top: number, deep: number, ground?: Front['ground']): Front => ({ id, left, right, foot, top, deep, doors: [], ground });
/** as the join's list of streets has it (15.s90) */
export const PLAN: StreetPlan = withTheatre({
  id: TERRACE, seed: 12774, day: true,
  way: [{ at: [175.38, 192, 64.3], free: 2.36 }, { at: [170.58, 192, 57.54], free: 6.68 }, { at: [166.35, 192, 50.31], free: 6.48 }, { at: [161.81, 192, 43.3], free: 5.25 }, { at: [157.32, 192, 36.17], free: 4.98 }, { at: [152.31, 192, 29.51], free: 4.98 }],
  fronts: [
    house('15.88', [177.14, 60.62], [178.5, 62.09], [192.08, 192.6], 248.5, 12, 'shops'), house('15.89', [176.06, 59.44], [176.8, 60.25], [192.08, 192.08], 248.5, 12, 'shops'), { ...house('15.296', [155.5, 25.99], [156.63, 27.88], [191.65, 192], 223, 14), /* (it carries the roof homes too: a cistern stood there, and Fei in it at nine o'clock) */ walked: true }, house('15.298', [146.58, 27.13], [149.52, 25.24], [192, 192], 197.9, 3.35), house('15.299', [160.05, 35.56], [173.98, 50.6], [192.56, 192.7], 242, 0.62),
    rail('15.300', [172.41, 66.16], [171.64, 65.5]), rail('15.301', [165.95, 56.55], [163.07, 53.62]), rail('15.302', [162.43, 50.24], [159.85, 47.17]), rail('15.303', [159.38, 44.6], [154.36, 39.45]), rail('15.304', [155.2, 37.51], [153.81, 36.08]), rail('15.305', [152.42, 34.64], [150.23, 32.57]),
  ],
});
/** the door, metres along the theatre's wall; the sill's height over the paving; the steps, as terrace.ts builds them */
const CLOCK = 17.4, DOOR = 16.34, SILL = 0.7, STEPS = { half: 1.6, n: 5, first: 1.16, deep: 0.36 } as const;
const { u, out, foot, turn } = ALONG, RAD = Math.PI / 180, TO = Math.atan2(out[0], out[1]), IN = TO + Math.PI, RIGHT = Math.atan2(u[0], u[1]);
const at = (s: number, q: number, up: number, facing: number): Mark => { const [x, y, z] = spot(s, q, up + 0.03); return { at: { x, y, z }, facing }; };
/** an upright box in the wall's own frame: from s0 to s1 along it, q0 to q1 out from it */
const along = (s0: number, s1: number, q0: number, q1: number, y0: number, y1: number, tone: Solid['tone'] = 'wall'): Solid => { const [x, y, z] = spot((s0 + s1) / 2, (q0 + q1) / 2, (y0 + y1) / 2); return { x, y, z, hx: (s1 - s0) / 2, hy: (y1 - y0) / 2, hz: (q1 - q0) / 2, rot: { x: 0, y: Math.sin(turn * RAD / 2), z: 0, w: Math.cos(turn * RAD / 2) }, tone }; };
/** the same between two points on the ground */
const between = ([ax, az]: Front['left'], [bx, bz]: Front['left'], thick: number, high: number): Solid => { const yaw = Math.atan2(-(bz - az), bx - ax) / 2; return { x: (ax + bx) / 2, y: foot + high / 2, z: (az + bz) / 2, hx: Math.hypot(bx - ax, bz - az) / 2, hy: high / 2, hz: thick / 2, rot: { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) }, tone: 'wall' }; };

/** at the foot of the steps, where the four of them eat */
export const SUPPER = { s: 15.75, q: 3.3, high: 0.798 } as const;
/** the stools: his, Yun's and Fei's. The side towards the steps is Kang's, who stands */
const SEATS = [[-0.8, 0.28], [0.18, 0.84], [0.84, 0.12]] as const, seat = (i: number): Mark => { const [s, q] = SEATS[i]; return at(SUPPER.s + s, SUPPER.q + q, 0, Math.atan2(-s * u[0] - q * out[0], -s * u[1] - q * out[1])); };
const BOWLS = [[-0.24, 0.02], [0.02, 0.25], [0.26, 0.04], [0.03, -0.24]] as const;
/** the one nearest to his step is Kang's, and stays */
const KANGS = 3, CREEP = { far: 0.13, secs: 4 } as const;
/** The table with four bowls and three stools, at the foot of the steps, in the city's own metres: `show('none' | 'out' | 'creeps')`. The bowls go by themselves (`bowls`), the rest is `group` */
export async function supperThings(): Promise<{ group: THREE.Group; bowls: { shape: Shape; at(now: number, m: THREE.Matrix4): void }[]; show(how: string): void }> {
  const supper = new THREE.Group(), state = { how: 'none', since: -1 };
  if (painted()) {
    const props = await openStreet(), g = new Green(); for (const [name, s, q, up, yaw] of [['round-table', 0, 0, 0, 20], ['teapot', 0.02, 0.02, SUPPER.high, -40]] as const) g.at(spot(SUPPER.s + s, SUPPER.q + q, up), turn + yaw, () => props.put(g, name));
    const homes = await openHomes(), h = new Green(); for (const [i, [s, q]] of SEATS.entries()) h.at(spot(SUPPER.s + s, SUPPER.q + q), turn + 25 + i * 50, () => homes.put(h, 'wood-stool', { dirt: 0.4 }));
    for (const m of [props.mesh(g), homes.mesh(h)]) { m.frustumCulled = false; supper.add(m); }
  }
  supper.visible = false;
  const bowls = BOWLS.map(([a, b], i) => {
    const s = new Shape(); s.tube([[0, 0, 0], [0, 0.014, 0]], 0.034, { scan: 'plain', tint: [0.6, 0.62, 0.6], wet: 0.7 }, 16, true); s.tube([[0, 0.012, 0], [0, 0.058, 0]], 0.066, { scan: 'plain', tint: [0.72, 0.75, 0.72], wet: 0.7 }, 18, true); s.tube([[0, 0.056, 0], [0, 0.0595, 0]], 0.058, { scan: 'plain', tint: [0.5, 0.34, 0.14], wet: 0.5 }, 18, true);
    return { shape: s, at(now: number, m: THREE.Matrix4): void {
      if (state.how === 'none') { m.makeTranslation(0, -4000, 0); return; } if (state.how === 'creeps' && state.since < 0) state.since = now;
      const k = i === KANGS || state.how !== 'creeps' ? 0 : Math.min(1, (now - state.since) / CREEP.secs), far = CREEP.far * k * k * (3 - 2 * k), [x, y, z] = spot(SUPPER.s + a + far, SUPPER.q + b, SUPPER.high); m.makeTranslation(x, y, z);
    } };
  });
  return { group: supper, bowls, show(how) { state.how = how; state.since = -1; supper.visible = how !== 'none'; } };
}
/** where he stands and sits there, and whoever is with him */
const marksOf = (): Readonly<Record<string, Mark>> => ({
  start: at(5.6, 3.3, 0, RIGHT + 0.12), door: at(DOOR - 0.1, 3.5, 0, IN), kang: at(DOOR + 0.25, 0.62, SILL, TO), table: seat(0),
  supper: seat(1), fei: seat(2),
  // where the pictures of the talks are taken from, and what they look at (way.ts)
  middle: at(SUPPER.s, SUPPER.q, 0, 0), 'middle-eye': at(SUPPER.s - 0.5, SUPPER.q - 0.8, 0, 0), 'supper-eye': at(SUPPER.s - 2.7, SUPPER.q + 2.5, 0, 0), 'bowls-eye': at(SUPPER.s - 0.3, SUPPER.q - 1.05, 0, 0), 'bowls-at': at(SUPPER.s + 0.12, SUPPER.q + 0.3, 0, 0), 'house-eye': at(DOOR - 4.4, 6.2, 0, 0), 'house-at': at(DOOR, 1.4, 0, 0),
});
export const MARKS = marksOf();
export const terrace: BuildPlace = async () => {
  const { look, solids, lens, lamps, things } = streetLook(PLAN, theatreOf(PLAN, { leaves: 'new', open: true })), { group: supper, bowls, show } = await supperThings();
  // the city's own towers across the gorge and at both ends, in the same low sun
  const round = new THREE.Group(); if (painted()) round.add(await cityRound('terrace', PLAN, lamps, airAt(CLOCK)));
  const rails = [...PLAN.fronts, ...joinRails(PLAN)].filter((f) => f.kind === 'rail'), low = foot + 0.2;
  return {
    things: [...things, supper, round], look: { ...look, movers: bowls }, solids, /* (the bulbs under the canopy, on whoever stands or sits before the door) */ lamps: [...lamps, { at: spot(DOOR - 0.5, 2.1, 2.7), colour: [1, 0.68, 0.38], power: 15, reach: 7, kind: 'lamp' }], lights: { clock: CLOCK, open: 0.14 }, lens: lens.map((b) => ({ ...b, tone: 'wall' as const })), gone: foot - 5,
    ground: { solids: [
      along(-22, 40, -4, 13, -1, 0, 'floor'), ...solids.filter((b) => b.y + b.hy > low).map((b): Solid => ({ ...b, tone: 'wall' })), ...rails.map((f) => between(f.left, f.right, 0.12, 1.12)),
      // the steps with their low walls, the uppermost one under Kang's mat; and the hall behind the door, where nobody goes just now
      ...Array.from({ length: STEPS.n }, (_, i) => along(DOOR - STEPS.half, DOOR + STEPS.half, 0, STEPS.first + i * STEPS.deep, -0.1, SILL * (1 - i / STEPS.n), 'floor')), ...[-1, 1].map((a) => along(DOOR + a * (STEPS.half + 0.15) - 0.15, DOOR + a * (STEPS.half + 0.15) + 0.15, 0, 2.72, 0, SILL + 0.37)), along(DOOR - 1.4, DOOR + 1.4, -0.5, -0.1, 0, 4),
      // (the two ends: the next streets aren't here)
      along(-9.4, -9, -4, 13, 0, 5, 'pass'), along(29.4, 29.8, -4, 14, 0, 5, 'pass'),
    ] },
    marks: MARKS,
    box: { min: { x: 158, y: 191, z: 38 }, max: { x: 174, y: 194, z: 58 } },
    states: { show(name, how) { if (name !== 'supper') return false; show(how); return true; } },
  };
};
/** who is about while it is dry: the cook and somebody who eats, an old woman by the bills, two who talk at the railing, one who looks out */
const DRY: readonly Neighbour[] = [
  { s: 10.4, q: 7.72, face: 135, who: 'bun', pose: null }, { s: 9.9, q: 5.75, face: -45, who: 'porter', pose: 'eat', sits: 0.45 }, { s: 11.6, q: 2.3, face: 120, who: 'granny', pose: 'bag', holds: ['bag'] },
  { s: 20.9, q: 8.4, face: 80, who: 'shop', pose: 'talk' }, { s: 21.9, q: 8.9, face: -110, who: 'tiles', pose: 'listen' }, { s: 3.4, q: 6.1, face: -50, who: 'skewer', pose: 'pockets' },
];
export async function neighbours(game: Game): Promise<void> { if (!painted()) return; const all = await terraceFolk(game.scene, game.camera, DRY); game.extras.add({ draw: (dt) => all.draw(dt), stop: () => all.stop() }); }
