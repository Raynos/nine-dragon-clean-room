// The river's eastern bank (D10): from Riverside's southern bridge to the Foundry's passage the way is free, nobody gets in between the houses or over the rail, and nobody stands in a thing.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card as foundry } from '../../src/districts/foundry/card';
import { card } from '../../src/districts/river-bank/card';
import { people } from '../../src/districts/river-bank/people';
import { BACKS, DOOR, FENCES, KERB, LANES, LEDGE, LINE, QUAYS, RAIL, RISE, RIVERS, SEATS, STEPS, WIDE, Y, down, guards, pairs } from '../../src/districts/river-bank/plan';
import { bankSolids, shapes } from '../../src/districts/river-bank/shapes';
import { card as riverside } from '../../src/districts/riverside/card';
import { LANE_PROPS } from '../../src/look/catalogue/lane';
import { QUAY } from '../../src/look/catalogue/quay';
import { RIVERSIDE } from '../../src/look/catalogue/riverside';
import { CARDS, whose } from '../../src/zone/city/district';
import { doors, road } from '../../src/zone/city/road';

const ALL = bankSolids(), within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const wall = (x: number, z: number, more: number, y = Y + 1): Solid | undefined => ALL.find((b) => b.tone === 'wall' && y > b.y - b.hy && y < b.y + b.hy && within(b, x, z, more));
const PROPS = [...RIVERS.map(([n, x, z, t]) => [n, x, z, t, RIVERSIDE[n].size] as const), ...LANES.map(([n, x, z, t]) => [n, x, z, t, LANE_PROPS[n].size] as const), ...QUAYS.map(([n, x, z, t]) => [n, x, z, t, QUAY[n].size] as const)];
/** m from a point to a thing's box, less than 0 in it */
const off = (x: number, z: number, [, px, pz, turn, size]: (typeof PROPS)[number]): number => { const a = turn * Math.PI / 180, dx = x - px, dz = z - pz, u = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - size[0]! / 2, v = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - size[2]! / 2; return Math.max(u, v); };
const line = (a: readonly number[], b: readonly number[]): (readonly [number, number])[] => { const n = Math.ceil(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) / .1); return Array.from({ length: n + 1 }, (_, i) => [a[0]! + (b[0]! - a[0]!) * i / n, a[1]! + (b[1]! - a[1]!) * i / n] as const); };

test('the whole way is free, .9 m to each side of its middle', () => {
  for (const [a, b] of pairs(LINE)) for (const [x, z] of line(a, b)) { expect(wall(x, z, .9), `wall ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeUndefined(); for (const p of PROPS) expect(off(x, z, p), `${p[0]} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.9); }
});
test('its two ends lie where the bridge\'s landing and the workshop\'s passage end, and each knows the other', () => {
  const [north, south] = card.ways!, to = (c: typeof card, id: string) => c.ways!.find((w) => w.to === id)!; expect(north!.at).toEqual(to(riverside, card.id).at); expect(LINE[0]![1]).toBeLessThan(north!.at.z);
  // (the passage's way out lies in the workshop's back wall; its deck goes on 2 m, and there the steps begin)
  const out = to(foundry, card.id); expect(Math.hypot(out.at.x - south!.at.x, out.at.z - south!.at.z)).toBeLessThan(2.6); expect(Math.abs(out.at.y - south!.at.y)).toBeLessThan(.1);
});
test('the steps go down from the deck, none higher than a foot\'s step, to where the way begins', () => {
  expect(RISE).toBeLessThan(.2); const tops = ALL.filter((b) => b.tone === 'floor' && Math.abs(b.hx - STEPS.half) < .01).map((b) => b.y + b.hy); expect(tops).toHaveLength(STEPS.n - 1); [DOOR.deck, ...tops, Y].reduce((was, y) => { expect(was - y).toBeCloseTo(RISE); return y; });
  const [x, z] = down(STEPS.n * STEPS.run), [ex, ez] = LINE.at(-1)!; expect(Math.hypot(ex - x, ez - z)).toBeLessThan(1.6);
});
test('the ground reaches to the water all along the kerb', () => { for (const [a, b] of pairs(KERB)) for (const [x, z] of line(a, b)) for (const off of [.1, 1, 2]) expect(ALL.some((s) => s.tone === 'floor' && Math.abs(s.y + s.hy - Y) < .01 && within(s, x + off, z)), `${off} m in at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); });
test('no slab of the way lies out over the water', () => { for (const [x, z] of LINE.filter(([, z]) => z < 6)) { const i = KERB.findIndex(([, kz]) => kz >= z), [a, b] = [KERB[Math.max(0, i - 1)]!, KERB[Math.max(1, i)]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); expect(((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / l, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(WIDE / 2); } });
test('every fence and rail holds from end to end', () => {
  for (const [a, b] of FENCES) for (const [x, z] of line(a, b)) expect(wall(x, z, .02), `fence ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined();
  for (const [a, b] of pairs(RAIL)) for (const [x, z] of line(a, b)) expect(wall(x, z, .02), `rail ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined();
  for (const [a, b] of [...pairs(LEDGE), ...pairs(BACKS)]) for (const [x, z] of line(a, b)) expect(wall(x, z, .02, Y + 2), `deck ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined();
});
test('over the gorge he is held above the rail as well, without a gap, and from the bank\'s side', () => {
  const held = guards(); for (const [a, b] of pairs(RAIL)) for (const [x, z] of line(a, b)) expect(held.some((s) => within(s, x, z, .02)), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
  for (const s of held) { const yaw = 2 * Math.atan2(s.rot!.y, s.rot!.w), [x, z] = s.z < 11 ? [-67, 6] as const : [-60, 30] as const; expect(((x - s.x) * Math.sin(yaw) + (z - s.z) * Math.cos(yaw)) * s.edge!, `${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).toBeLessThan(0); }
});
test('nobody stands or walks in a thing or a wall', () => {
  for (const { id, at, role } of people.stands) { expect(wall(at.x, at.z, .25), id).toBeUndefined(); if (role !== 'sitter') for (const p of PROPS) expect(off(at.x, at.z, p), `${id} and ${p[0]}`).toBeGreaterThan(.2); }
  for (const [x, z] of SEATS) expect(wall(x, z, .3)).toBeUndefined();
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { for (const [x, z] of line([along[i]!.x, along[i]!.z], [b.x, b.z])) { expect(wall(x, z, .3), id).toBeUndefined(); for (const p of PROPS) expect(off(x, z, p), `${id} and ${p[0]} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.25); } });
});
test('he is on the bank all the way, though Riverside\'s box lies over its northern end', () => {
  const open = CARDS.map((c) => (c.id === card.id ? { ...c, open: true as const } : c)); for (const [x, z] of LINE.filter(([, z]) => z > -71.5)) expect(whose({ x, y: Y + .05, z }, null, open)?.id, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(card.id);
});
test('it is drawn without a hole in its numbers, and with few lamps', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const q of [...Object.values(look.shapes), look.wet!]) n += q.triangles; expect(n).toBeGreaterThan(5000); expect(n).toBeLessThan(160_000); /* (the street's eleven; the fishers' landing has a stove and five lanterns) */ expect(lamps.length).toBeLessThan(18); });
test('from the square one comes on foot to Riverside, and by this bank to the Foundry', () => {
  const at = (id: string) => CARDS.find((c) => c.id === id)!.spots.stop!.at, open = CARDS.map((c) => (c.id === card.id ? { ...c, open: true as const } : c)), leads = (cards: typeof CARDS, to: string) => road(at('dragon-gate'), at(to), cards, doors(cards, () => false))?.map((d) => d.to);
  /* (by whichever way is shortest: more of them open all the time) */ expect(leads(CARDS, 'riverside')?.at(-1)).toBe('riverside'); expect(leads(open, 'foundry')?.slice(-2)).toEqual(['river-bank', 'foundry']);
});
