// The large things of the washers' bank, drawn and solid out of the same numbers: stone steps into the river, coppers on their fires, sheets on cords, the landing stage with its bell, and the
// drying tower one climbs to 11 m.
import type { Solid } from '../../core/place';
import { WARM, lantern, rail } from '../../look/parts/parts';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape } from '../../look/parts/shape';
import { P } from '../../look/hall/paints';
import { drawTower, towerSolids } from '../boat-yards/turns';
import { COPPERS, CORDS, STAGE, STEPS, TOP, TOWER, Y } from './where';

const STONE: Paint = { scan: 'concrete-stained', tint: [.7, .66, .58], grime: .9, wet: .6 }, WET: Paint = { scan: 'concrete-stained', tint: [.42, .44, .36], grime: 1, wet: .95 }, OLD: Paint = { scan: 'wood-dark', tint: [1, .74, .5], grime: .6, wet: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.42, .4, .38], grime: .8, wet: .5 };
const BRICK: Paint = { scan: 'concrete-boards', tint: [.62, .36, .28], grime: .7, wet: .3 }, SUDS: Paint = { scan: 'plain', tint: [.72, .74, .72], wet: .8 }, FIRE: Paint = { scan: 'plain', tint: [1, .32, .06], glow: 2.2 }, BRASS: Paint = { scan: 'plain', tint: [.7, .46, .14], wet: .8 };
/** the tubs of stone at the head of the steps */ const TUBS = [-187.4, -177].map((z) => [STEPS.x + 1, z] as const);

function steps(s: Shape): void {
  const { x, z0, z1, n, run, rise } = STEPS; for (let i = 0; i < n; i++) s.box([x - (i + 1) * run, Y - (i + 1) * rise - .6, z0], [x - i * run + .04, Y - (i + 1) * rise, z1], i < 3 ? STONE : WET, { bevel: .03 });
  for (const z of [z0 - .22, z1 + .22]) { s.box([x - n * run, Y - 2.6, z - .22], [x + .3, Y + .5, z + .22], STONE, { bevel: .05 }); s.at([x - .3, Y + .8, z], 0, () => lantern(s, { size: .22, colour: WARM })); } s.lamp({ at: [x - .8, Y + 2.2, (z0 + z1) / 2], colour: WARM, power: 26, reach: 10, kind: 'lamp' });
  for (const [a, b] of TUBS) { s.box([a - .55, Y, b - .5], [a + .55, Y + .62, b + .5], STONE, { bevel: .06 }); s.box([a - .43, Y + .6, b - .38], [a + .43, Y + .635, b + .38], SUDS); }
}
function coppers(s: Shape): void {
  for (const [i, [x, z]] of COPPERS.entries()) { s.box([x - .75, Y, z - .75], [x + .75, Y + .8, z + .75], BRICK, { bevel: .04 }); s.box([x - .77, Y + .12, z - .26], [x - .74, Y + .5, z + .26], FIRE); s.tube([[x, Y + .7, z], [x, Y + 1.06, z]], .6, BRASS, 14, true); s.tube([[x, Y + 1.04, z], [x, Y + 1.075, z]], .54, SUDS, 14, true); if (i !== 1) s.lamp({ at: [x - 1.2, Y + .5, z], colour: [1, .42, .12], power: 18, reach: 6, kind: 'lamp' }); }
  const [x, z] = COPPERS[1]; s.tube([[x + .5, Y + .7, z], [x + .5, Y + 4.6, z]], .16, IRON, 8, true);
}
function stage(s: Shape): void {
  const { x0, x1, z0, z1 } = STAGE, mid = (z0 + z1) / 2; for (let x = x0; x < x1 - .05; x += .3) s.box([x + .01, Y - .07, z0], [x + .29, Y, z1], P.planks, { bevel: .01 }); for (const z of [z0 + .15, z1 - .15]) { s.box([x0, Y - .28, z - .1], [x1 + .4, Y - .07, z + .1], OLD); for (const x of [x0 + .2, (x0 + x1) / 2]) s.tube([[x, 59.8, z], [x, Y + (x < x0 + 1 ? 2.6 : .5), z]], .11, OLD, 7); }
  rail(s, [[x1, Y, z0 + .1], [x0 + .2, Y, z0 + .1]], { high: 1, paint: OLD }); s.box([x0 + .1, Y + 2.5, z0], [x0 + .3, Y + 2.64, z1], OLD, { bevel: .02 }); s.tube([[x0 + .2, Y + 2.5, mid], [x0 + .2, Y + 2.2, mid]], .015, IRON, 5); s.tube([[x0 + .2, Y + 2.2, mid], [x0 + .2, Y + 1.98, mid]], .13, BRASS, 10, true);
  for (const z of [z0 + .5, z1 - .5]) s.at([x0 + .2, Y + 2.2, z], 0, () => lantern(s, { size: .19, colour: WARM })); s.lamp({ at: [x0 + .6, Y + 2, mid], colour: WARM, power: 24, reach: 10, kind: 'lamp' });
}
export function drawn(b: Block): void {
  const s = b.walls; steps(s); coppers(s); stage(s); drawTower(s, TOWER, OLD, STONE, OLD, 2.4); for (const [k, up] of [[1, 3.4], [-1, 7.6]] as const) s.lamp({ at: [TOWER.x + k * 2.3, Y + up, TOWER.z - k * 2.3], colour: WARM, power: 18, reach: 8, kind: 'lamp' }); s.lamp({ at: [TOWER.x, TOP + 2.2, TOWER.z], colour: WARM, power: 24, reach: 9, kind: 'lamp' });
  for (const [i, [ax, az, bx, bz]] of CORDS.entries()) { for (const [x, z] of [[ax, az], [bx, bz]] as const) { s.tube([[x, Y, z], [x, Y + 3.1, z]], .055, OLD, 6); s.box([x - .16, Y, z - .16], [x + .16, Y + .14, z + .16], STONE); } b.draw('line', [ax, Y + 3, az], 0, { seed: 31 + i * 7, to: [bx - ax, 0, bz - az] }); }
  // sheets from the tower's head, on all four sides
  const { x, z, core } = TOWER; for (const [i, [ax, az, bx, bz]] of ([[-core, core, core, core], [core, core, core, -core], [core, -core, -core, -core], [-core, -core, -core, core]] as const).entries()) b.draw('line', [x + ax, TOP + 2.3, z + az], 0, { seed: 81 + i, to: [bx - ax, 0, bz - az] });
}
const box = (tone: Solid['tone'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid => ({ tone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 });
export function also(): Solid[] {
  const { x, z0, z1, n, run, rise } = STEPS, S = STAGE;
  return [
    ...Array.from({ length: n }, (_, i) => box('floor', x - (i + 1) * run, x - i * run + .02, Y - (i + 1) * rise - .6, Y - (i + 1) * rise, z0, z1)), ...[z0 - .22, z1 + .22].map((z) => box('wall', x - n * run, x + .3, Y - 2.6, Y + .5, z - .22, z + .22)),
    ...TUBS.map(([a, b]) => box('wall', a - .55, a + .55, Y, Y + .62, b - .5, b + .5)), ...COPPERS.map(([a, b]) => box('wall', a - .75, a + .75, Y, Y + 1.06, b - .75, b + .75)),
    box('floor', S.x0, S.x1 + .1, Y - .3, Y, S.z0, S.z1), box('wall', S.x0 + .2, S.x1, Y, Y + 1, S.z0 + .04, S.z0 + .16), ...towerSolids(TOWER, 2.4), ...CORDS.flatMap(([ax, az, bx, bz]) => [[ax, az], [bx, bz]].map(([a, b]) => box('wall', a! - .06, a! + .06, Y, Y + 3.1, b! - .06, b! + .06))),
  ];
}
