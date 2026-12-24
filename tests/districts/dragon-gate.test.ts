// Dragon Gate Square: its plan can be dressed, its spots stand on free floor, and it stays within what a district may cost.
import { expect, test } from 'vitest';
import { CARDS, settle } from '../../src/zone/city/district';
import { jobs } from '../../src/districts/dragon-gate/work';
import { zoneNow as redDoorNow } from '../../src/districts/red-door/zone';
import { zone as station } from '../../src/districts/station-road/zone';
import { card } from '../../src/districts/dragon-gate/card';
import { load } from '../../src/districts/dragon-gate/look';
import { DECK, FLOOR, HOUSES, KIOSKS, PLAN, TEMPLE, isHole } from '../../src/districts/dragon-gate/plan';
import { BEAM, openingStops, STEPS } from '../../src/districts/dragon-gate/opening';
import { redDoor, stairwayStops } from '../../src/districts/dragon-gate/stairway';
import { CARD_TABLE, DICE, TERRACE } from '../../src/districts/dragon-gate/south';
import { faults, onWay } from '../../src/look/street/plan';

test('the kit finds no fault in the plan', () => { expect(faults(PLAN)).toEqual([]); });
test('every spot is on the deck, in no house, no hole and not in the temple', () => {
  for (const [name, { at: { x, z } }] of Object.entries(card.spots).filter(([n]) => !n.endsWith('-keeper') && n !== 'stair')) {
    expect(x > DECK[0] && x < DECK[1] && z > DECK[2] && z < TERRACE[3] && !isHole(x, z), name).toBe(true);
    expect(Object.entries(HOUSES).filter(([, [x0, x1, z0, z1]]) => x > x0 - .4 && x < x1 + .4 && z > z0 - .4 && z < z1 + .4).map(([id]) => `${name} in ${id}`)).toEqual([]);
    expect(KIOSKS.filter(([kx, kz, turn]) => { const a = turn * Math.PI / 180, dx = x - kx, dz = z - kz; return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < 1.8 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 1.3; }), `${name} in a kiosk`).toEqual([]);
    expect(Math.abs(x - TEMPLE.x) > TEMPLE.hall[0] || Math.abs(z - TEMPLE.z) > TEMPLE.hall[1], name).toBe(true);
  }
});
test('the plain houses and all that the city paints before them are left out', () => { const { min, max } = card.covers![0]!; for (const [id, [x0, x1, z0, z1, top]] of Object.entries(HOUSES).filter(([n]) => !n.startsWith('south'))) expect(x0 > min.x && x1 < max.x && z0 > min.z && z1 < max.z && top < max.y, id).toBe(true); expect(min.y < 250 && min.y > 249.5, 'what stands on the floor, and not the floor').toBe(true); });
test('out of the ditch round the opening two steps lead up to the landing of the stair, and no rail bars them', () => {
  const all = openingStops().filter((q) => !q.rot), z = (STEPS.z[0] + STEPS.z[1]) / 2, over = (x: number, tone: string) => all.filter((q) => q.tone === tone && Math.abs(q.x - x) <= q.hx && Math.abs(q.z - z) <= q.hz + .3 && q.y + q.hy > BEAM[1] - .5 && q.y + q.hy < FLOOR + 2);
  let y: number = BEAM[1]; for (let x = 10.8; x > 8.2; x -= .1) { const top = Math.max(BEAM[1], ...over(x, 'floor').map((q) => q.y + q.hy)); expect(top - y, x.toFixed(1)).toBeLessThan(.4); expect(top, x.toFixed(1)).toBeGreaterThanOrEqual(y - .001); expect(over(x, 'wall'), x.toFixed(1)).toEqual([]); y = top; }
  expect(y).toBeCloseTo(FLOOR, 5);
});
test('the free way crosses no hole', () => { for (let x = DECK[0]; x < DECK[1]; x += .5) for (let z = DECK[2]; z < DECK[3]; z += .5) { const q = onWay(PLAN.way, x, z); if (q.off < q.free / 2) expect(isHole(x, z), `${x} ${z}`).toBe(false); } });
test('it costs no more than 920,000 triangles, with its half of the bridge', async () => {
  const { look, lamps } = await load(), l = look!, all = [...Object.values(l.shapes), l.green, l.cloth, l.awnings, l.goods, l.wet].reduce((n, s) => n + (s?.triangles ?? 0), 0); console.log(all, 'triangles,', lamps!.length, 'lamps'); expect(all).toBeLessThan(920_000);
}, 40_000);
test('nothing of it is higher than its box or far beside it', async () => {
  const { look } = await load(), g = look!.shapes['dragon-gate']!.build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect([min.y > 225.6 /* (the foot of the iron stairs stands in the market's paving) */ && card.box.min.y < 237, max.y < card.box.max.y + 6, min.x > -137, max.x < 38, min.z > 72, max.z < 166]).toEqual([true, true, true, true, true, true]);
}, 40_000);

test('the way down to the Night Market is free: with its hall in the city the square puts nothing on that stair, and before that it has walls round its own steps', () => {
  const { x, y, z } = card.spots.stair!.at, walls = stairwayStops(), holds = (px: number, py: number, pz: number): boolean => walls.some((b) => Math.abs(px - b.x) < b.hx && Math.abs(py - b.y) < b.hy && Math.abs(pz - b.z) < b.hz);
  expect(card.ways!.some((w) => w.to === 'night-market'), 'no shutter before it').toBe(false); expect(y).toBeCloseTo(FLOOR - 2.95);
  for (let i = 0; i <= 20; i++) expect(holds(13.2 + (x - 13.2) * i / 20, FLOOR - 3 * Math.max(0, Math.min(1, i / 16)) + 1, z), `free at ${i}`).toBe(false);
  if (CARDS.some((c) => c.id === 'night-market')) { /* its own stair, eight flights of 3 m between the landings, there and back (src/night/stair-house.ts) */
    const turns = [[12.6, 90.6], [19.2, 90.6], [19.2, 87.4], [12.6, 87.4]] as const;
    for (let f = 0; f < 16; f++) { const [ax, az] = turns[f % 4]!, [bx, bz] = turns[(f + 1) % 4]!; for (let i = 0; i <= 10; i++) { const px = ax + (bx - ax) * i / 10, pz = az + (bz - az) * i / 10, py = FLOOR - 3 * (Math.floor(f / 2) + (f % 2 ? 1 : i / 10)) + 1; expect(holds(px, py, pz), `free at ${px}, ${py}, ${pz}`).toBe(false); } }
  } else for (const [px, pz] of [[x, 88.9], [x, 92.5], [19.6, z], [15.5, 88.9], [15.5, 92.4]] as const) expect(holds(px, FLOOR - 1.5, pz), `shut at ${px}, ${pz}`).toBe(true);
});
test('the work on the stand that is done elsewhere is that place\'s own, by id, name and number, and Station Road\'s waits for the road and for level 2', () => {
  const there: Record<string, readonly { id: string; name: string; of: number }[]> = { 'red-door': redDoorNow().jobs, 'station-road': station.jobs };
  for (const j of jobs.filter((x) => x.in)) { const own = there[j.in!]!.find((x) => x.id === j.id); expect(own?.name, j.id).toBe(j.name); expect(own?.of, j.id).toBe(j.of); expect(j.way, j.id).toBeTruthy(); }
  const road = CARDS.find((c) => c.id === 'station-road')!, was = road.open, job = jobs.find((j) => j.in === 'station-road')!;
  try { road.open = undefined; expect(job.when!(3)).toBe(false); road.open = true; expect([job.when!(1), job.when!(2)]).toEqual([false, true]); } finally { road.open = was; }
});
test('the post at the eastern gap names Red Door as long as he may go there, and says so once its theatre has fallen', () => {
  const c = CARDS.find((q) => q.id === 'red-door')!, last = c.after!.mission;
  try { settle(() => false); expect(redDoor()).toBe(c.open ? 'red-door' : null); settle((m) => m === last); expect(redDoor()).toBe(c.open ? 'red-door' : 'closed-collapse'); } finally { settle(() => false); }
});
test('both tables that are drawn may be played at', async () => { const { zone } = await load(); expect(zone!.tables!.map((q) => [q.spot, q.game])).toEqual([[DICE, 'dice'], [CARD_TABLE, 'cards']]); });
