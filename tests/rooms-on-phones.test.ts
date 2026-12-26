// A phone has the painted fronts, not the rooms behind them (ROOMS_ON_PHONE), but the city's walls are hollow there for everybody. So each hollow is filled again, and he who walks against the
// picture stays in the street: in what the page itself makes of the district, with everything taken out that lies in a room (withRooms). The two rooms of a card are open on a phone too.
import { expect, it } from 'vitest';
import { shapes as square } from '../src/districts/dragon-gate/shapes';
import { insides as squareInsides } from '../src/districts/dragon-gate/rooms-open';
import { ROPE_BURN, streetRooms } from '../src/districts/the-well/rooms-open';
import { shapes as well } from '../src/districts/the-well/shapes';
import { AT } from '../src/districts/the-well/where';
import { Physics } from '../src/core/physics';
import { Place, type Solid } from '../src/core/place';
import { M } from '../src/metrics';
import { CodePad } from '../src/move/climb-bot';
import { Climber } from '../src/move/climber';
import { ROOMS } from '../src/zone/city/cuts-now';
import { withRooms } from '../src/zone/city/district';
import { ROOMS_ON_PHONE } from '../src/zone/rooms/open/room';

/** m from the front, where he starts; s he walks at it */
const FROM = 1.3, SECS = 2.5;
interface Hole { id: string; foot: readonly [number, number, number]; turn: number }
/** what stops him in a district as a phone has it, in the district's own metres */
const phoneSolids = (id: string, draws: typeof well): readonly Solid[] => withRooms(draws({ phone: true }) as unknown as { solids: Solid[]; ground: { solids: Solid[] }; at: { x: number; y: number; z: number } }, ROOMS.filter((r) => r.group === id)).ground.solids;
/** how far behind the wall's face he gets */
async function gets(all: readonly Solid[], { foot: [x, y, z], turn }: Hole): Promise<number> {
  const a = (turn * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), from = { x: x + s * FROM, y: y + 0.06, z: z + c * FROM }, floor = { tone: 'wall', x, y: y - 0.5, z, hx: 14, hy: 0.5, hz: 14 } as Solid;
  const near = all.filter((b) => Math.hypot(b.x - x, b.z - z) < 14 + Math.hypot(b.hx, b.hz) && Math.abs(b.y - y) < b.hy + 5 && b.y + b.hy > y + 0.12), place = new Place(await Physics.create(), { solids: [floor, ...near], anchors: [], updrafts: [], labels: [], spawn: from }); place.phys.step(); place.phys.refreshQueries();
  const h = new Climber(place, from, 0), pad = new CodePad(), look = { yaw: a, pitch: 0 }; let most = -Infinity;
  for (let t = 0; t < SECS; t += M.tick) { pad.now += M.tick; pad.world(-s, -c, look); h.tick(pad, look); place.phys.step(); most = Math.max(most, -((h.pos.x - x) * s + (h.pos.z - z) * c)); }
  return most;
}
it('stops him at every painted front of The Well', async () => {
  expect(ROOMS_ON_PHONE).toBe(false); const all = phoneSolids('the-well', well), holes = streetRooms().slice(0, -1).map(({ made, foot: [x, y, z], turn }): Hole => ({ id: made.line.id, foot: [x - AT.x, y - AT.y, z - AT.z], turn })), through: string[] = [];
  expect(holes.length).toBe(51); for (const h of holes) { const m = await gets(all, h); if (m > 0.05) through.push(`${h.id}: ${m.toFixed(2)}`); } expect(through).toEqual([]);
}, 100_000);
it('lets him into the two rooms of a card', async () => {
  const { made, foot, turn } = ROPE_BURN; expect(await gets(phoneSolids('the-well', well), { id: made.line.id, foot, turn })).toBeGreaterThan(1.5);
  const eyes = ROOMS.find((r) => r.id === 'dragon-gate black-eyes')!.box, q = eyes.rot!, a = 2 * Math.atan2(q.y, q.w); expect(squareInsides().length).toBeGreaterThan(0);
  expect(await gets(phoneSolids('dragon-gate', square), { id: 'black-eyes', foot: [eyes.x + Math.sin(a) * eyes.hz, 250.02, eyes.z + Math.cos(a) * eyes.hz], turn: (a * 180) / Math.PI })).toBeGreaterThan(1.5);
}, 100_000);
