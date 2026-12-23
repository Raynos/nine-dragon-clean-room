// Up a stair as the city builds them (steps 17 cm high and 27 cm deep), on foot, with no leap: under a slab that leaves less over his head than the highest step
// wants, and from a place a little inside the rail beside it. He hung there with "forward" held, until he leapt. And what no foot gets up stays so.
import { expect, it } from 'vitest';
import { Physics, type BoxCol } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { CodePad } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';

const RISE = .1735, TREAD = .27, N = 9, TALL = 2 * (M.bodyHalfHeight + M.bodyRadius);
type Kind = { rise?: number; tread?: number; /** m of air over his head, all the way up */ air?: number; /** a rail along the right side: its near face (m from the middle) */ rail?: number };
/** a floor, N steps towards -z, a floor on top */
function boxes({ rise = RISE, tread = TREAD, air, rail }: Kind): BoxCol[] {
  const out: BoxCol[] = [{ x: 0, y: -.1, z: 2, hx: 3, hy: .1, hz: 2 }, { x: 0, y: N * rise - .1, z: -(N * tread + 2), hx: 3, hy: .1, hz: 2 }];
  for (let i = 0; i < N; i++) out.push({ x: 0, y: (i + 1) * rise - .2, z: -(i + .5) * tread, hx: 3, hy: .2, hz: tread / 2 });
  // (the slab over it is a stair as well, seen from below: the same air over every step)
  if (air !== undefined) for (let i = -3; i < N + 3; i++) out.push({ x: 0, y: Math.min(N, Math.max(0, i + 1)) * rise + TALL + air + .1, z: -(i + .5) * tread, hx: 3, hy: .1, hz: tread / 2 });
  if (rail !== undefined) for (let i = -6; i < N + 6; i++) out.push({ x: rail + .06, y: Math.min(N, Math.max(0, i + 1)) * rise + .5, z: -(i + .5) * tread, hx: .06, hy: .5, hz: tread / 2 });
  return out;
}
/** how high he gets in four seconds, from so far before the first step, so far off the middle, leaning so much to the right */
async function climbs(kind: Kind, tries: readonly (readonly [z: number, x: number, lean: number])[]): Promise<number[]> {
  const phys = await Physics.create(), place = new Place(phys, { solids: boxes(kind).map((b) => ({ ...b, tone: 'floor' as const })), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 1 } }), got: number[] = []; phys.step(); phys.refreshQueries();
  for (const [z, x, lean] of tries) {
    const h = new Climber(place, { x, y: M.bodySkin, z }, 0), pad = new CodePad(), look = { yaw: Math.atan2(lean, -1) + Math.PI, pitch: 0 };
    for (let k = 0; k < 240 && h.pos.z > -(N * TREAD + .8); k++) { pad.now += M.tick; pad.world(lean, -1, look); h.tick(pad, look); phys.step(); } got.push(h.pos.y);
  }
  return got;
}
const FROM = [.33, .36, .4, .47, .6, .8], ALL = FROM.flatMap((z) => [0, .08].map((lean) => [z, 0, lean] as const)), top = N * RISE;
// (the city's stairs leave 40 to 46 cm. Under 35 he still hangs now and then: none is built so)
it.each([.46, .43, .42, .41, .4])('with %s m of air over his head he goes up it', async (air) => { for (const y of await climbs({ air }, ALL)) expect(y).toBeGreaterThan(top - .05); }, 60_000);
it.each([.3, .28, .25])('a little inside the rail, its face %s m from his middle, he comes out beside it and goes up', async (rail) => { for (const y of await climbs({ rail }, ALL)) expect(y).toBeGreaterThan(top - .05); }, 60_000);
it('under the slab and in the rail at once', async () => { for (const y of await climbs({ rail: .28, air: .42 }, ALL)) expect(y).toBeGreaterThan(top - .05); }, 60_000);
it('a step higher than his is still none, with air over him and without', async () => { for (const kind of [{ rise: .58, tread: 1 }, { rise: .58, tread: 1, air: .45 }]) for (const y of await climbs(kind, ALL)) expect(y).toBeLessThan(.1); }, 60_000);
it('nor is a stair that is steeper than any slope he climbs, under a low slab', async () => { for (const y of await climbs({ rise: .3, tread: .12, air: .42 }, ALL)) expect(y).toBeLessThan(.7); }, 60_000);
