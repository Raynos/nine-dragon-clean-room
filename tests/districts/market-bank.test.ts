// The bank at the foot of the wall stair (D5): from the market's gate to the stair and to the lampless lane's door there is floor and room, and beside its three ways out it is closed all round.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/market-bank/card';
import { people } from '../../src/districts/market-bank/people';
import { BACKS, CORNER, GATE, GOODS, HOUSE, LANE, NETS, NOOK, UP, X0, X1, Y, Z0, Z1 } from '../../src/districts/market-bank/plan';
import { bankSolids, shapes } from '../../src/districts/market-bank/shapes';
import { DROWNED_MARKET } from '../../src/look/catalogue/drowned-market';
import { LANE_PROPS } from '../../src/look/catalogue/lane';
import { QUAY } from '../../src/look/catalogue/quay';
import { CARDS, whose } from '../../src/zone/city/district';

const ALL = bankSolids(), within = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const wall = (x: number, z: number, more: number, y = Y + 1): boolean => ALL.some((b) => b.tone === 'wall' && y > b.y - b.hy && y < b.y + b.hy && within(b, x, z, more));
const PROPS = [...GOODS.map(([n, x, z]) => [n, x, z, DROWNED_MARKET[n].size] as const), ...[...HOUSE, ...NOOK].map(([n, x, z]) => [n, x, z, LANE_PROPS[n].size] as const), ...NETS.map(([n, x, z]) => [n, x, z, QUAY[n].size] as const)];
/** straight from place to place, every 10 cm */
const line = (a: readonly [number, number], b: readonly [number, number]): (readonly [number, number])[] => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] as const); };

test('from the gate to the stair, to the lane\'s door and into the corner he has .6 m to each side', () => {
  for (const [x, z] of [...line([X0 + .3, GATE.z], [193, UP.z]), ...line([190.6, GATE.z], [LANE.x, Z1 - .3]), ...line([192, 185.6], [195.6, 186]), ...line([X0 + .3, GATE.z - 1.8], [X0 + .3, GATE.z + 1.8])]) {
    expect(ALL.some((b) => b.tone === 'floor' && within(b, x, z)), `floor ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(wall(x, z, .6), `wall ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
    for (const [n, px, pz, size] of PROPS) expect(Math.hypot(px - x, pz - z) - Math.max(size[0]!, size[2]!) / 2, `${n} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.4);
  }
});
test('it is closed all round but for the gate, the stair and the lane\'s door', () => {
  for (let z = Z0 + .1; z < Z1; z += .1) if (Math.abs(z - GATE.z) > GATE.wide / 2 + .05) expect(wall(X0, z, .05), `west ${z.toFixed(1)}`).toBe(true);
  for (let x = X0 + .1; x < 192.9; x += .1) expect(wall(x, Z0 + .1, .05), `north ${x.toFixed(1)}`).toBe(true);
  for (let x = LANE.x + LANE.wide / 2 + .1; x < X1; x += .1) expect(wall(x, Z1 - .1, .05), `south ${x.toFixed(1)}`).toBe(true); for (let z = 183.5; z < Z1; z += .1) expect(wall(X1 + .1, z, .05), `east ${z.toFixed(1)}`).toBe(true);
  for (let x = X0 + .1; x < BACKS.x0; x += .1) expect(wall(x, Z1 - .1, 0, Y + LANE.high + .4), `over the door ${x.toFixed(1)}`).toBe(true);
});
test('things and people stand inside it, and nobody stands in a thing or a wall', () => {
  for (const [n, x, z] of PROPS) { expect(x, n).toBeGreaterThan(X0 + .3); expect(x, n).toBeLessThan(X1); expect(z > CORNER.z0 || (z > 177.5 && z < 179.6 && x > 193.2 && x < 197.4), n).toBe(true); expect(z, n).toBeLessThan(BACKS.z); }
  for (const { id, at, role } of people.stands) { expect(wall(at.x, at.z, .25), id).toBe(false); if (role !== 'sitter') for (const [n, x, z, size] of PROPS) expect(Math.hypot(x - at.x, z - at.z), `${id} and ${n}`).toBeGreaterThan(Math.min(size[0]!, size[2]!) / 2 + .2); }
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { for (const [x, z] of line([along[i]!.x, along[i]!.z], [b.x, b.z])) { expect(wall(x, z, .3), id).toBe(false); for (const [n, px, pz, size] of PROPS) expect(Math.hypot(px - x, pz - z), `${id} and ${n}`).toBeGreaterThan(Math.min(size[0]!, size[2]!) / 2 + .25); } });
});
test('he is on the bank from the gate to the landing, and it is drawn without a hole in its numbers', () => {
  const open = CARDS.map((c) => (c.id === card.id ? { ...c, open: true as const } : c)); for (const [x, y] of [[188.5, Y], [193, Y], [196, Y + 1.7], [198.3, UP.y]] as const) expect(whose({ x, y: y + .05, z: 181.2 }, null, open)?.id, `${x}`).toBe('market-bank');
  const { look, lamps } = shapes({ phone: false }); let n = 0; for (const q of [...Object.values(look.shapes), look.wet!]) n += q.triangles; expect(n).toBeGreaterThan(500); expect(n).toBeLessThan(40_000); expect(lamps.length).toBeLessThan(5);
});
