import { expect, test } from 'vitest';
import { artStops } from '../../src/districts/dragon-gate/art';
import { propStops } from '../../src/districts/dragon-gate/props';
import { people } from '../../src/districts/dragon-gate/people';
import { card } from '../../src/districts/dragon-gate/card';
import { DECK, FLOOR, HOUSES, isHole, KIOSKS, TEMPLE } from '../../src/districts/dragon-gate/plan';
import { stops } from '../../src/districts/dragon-gate/square';
import { openStops } from '../../src/districts/dragon-gate/rooms-open';

interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; rot?: { y: number; w: number; x: number; z: number } }
const all: Box[] = [...(propStops() as Box[]), ...(artStops() as Box[]), ...(stops() as Box[]).filter((b) => (b as { tone?: string }).tone !== 'floor'), ...KIOSKS.map(([x, z, t]) => { const a = t * Math.PI / 360; return { x, y: FLOOR + 1.3, z, hx: 1.5, hy: 1.3, hz: 1, rot: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }; }),
  ...Object.values(HOUSES).map(([x0, x1, z0, z1, top]) => ({ x: (x0 + x1) / 2, y: (FLOOR + top) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (top - FLOOR) / 2, hz: (z1 - z0) / 2 })), { x: TEMPLE.x, y: FLOOR + 3, z: TEMPLE.z, hx: TEMPLE.hall[0], hy: 3, hz: TEMPLE.hall[1] }];
/** the room in a house that one walks into: whoever is in it has its walls and its furniture round them, and not the house */
const own: Box[] = openStops(), [EYES] = own, inside = (p: { x: number; z: number }): boolean => Math.abs(p.x - EYES!.x) < EYES!.hz && Math.abs(p.z - EYES!.z) < EYES!.hx;
const room = (p: { x: number; y: number; z: number }): number => Math.min(...(inside(p) ? own : all).filter((b) => b.y - b.hy < p.y + 1.7 && b.y + b.hy > p.y + 0.1).map((b) => { const a = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, x = p.x - b.x, z = p.z - b.z, u = Math.abs(x * Math.cos(a) - z * Math.sin(a)) - b.hx, v = Math.abs(x * Math.sin(a) + z * Math.cos(a)) - b.hz; return u < 0 && v < 0 ? Math.max(u, v) : Math.hypot(Math.max(u, 0), Math.max(v, 0)); }));
/** whoever sits is over the bench: there it is the place before their knees that has to be free */
const before = (s: (typeof people.stands)[number]): typeof s.at => (s.role === 'sitter' ? { ...s.at, x: s.at.x + Math.sin(s.facing) * 0.75, z: s.at.z + Math.cos(s.facing) * 0.75 } : s.at);
const feet = [...people.stands.map((s) => ({ id: s.id, p: before(s) })), ...people.rounds.flatMap((r) => r.along.map((p, i) => ({ id: `${r.id} ${i}`, p })))];

test('everybody has a floor under them and room round them', () => {
  for (const { id, p } of feet) { if (p.y > FLOOR) expect([id, isHole(p.x, p.z), p.x > DECK[0] && p.x < DECK[1] && p.z > DECK[2] && p.z < DECK[3]]).toEqual([id, false, true]); expect(room(p), id).toBeGreaterThan(0.2); }
  for (const r of people.rounds) r.along.slice(1).forEach((b, i) => { const a = r.along[i]!; for (let k = 0; k <= 20; k++) expect(room({ x: a.x + (b.x - a.x) * k / 20, y: a.y, z: a.z + (b.z - a.z) * k / 20 }), `${r.id} after ${i}`).toBeGreaterThan(0.35); });
});
test('nobody stands in another, nor in the line from the start to the temple', () => {
  const s = people.stands, { at: a } = card.spots.start!, b = TEMPLE, l = Math.hypot(b.x - a.x, b.z - a.z);
  s.forEach((p, i) => { for (const q of s.slice(i + 1)) if (Math.abs(p.at.y - q.at.y) < 2) expect(Math.hypot(p.at.x - q.at.x, p.at.z - q.at.z), `${p.id} and ${q.id}`).toBeGreaterThan(0.6); if (p.at.y > FLOOR && p.at.z > a.z) expect(Math.abs((p.at.x - a.x) * (b.z - a.z) - (p.at.z - a.z) * (b.x - a.x)) / l, p.id).toBeGreaterThan(1.2); });
  expect(s.length + people.rounds.length).toBeLessThan(36);
});
test('they leave the shops\' counters, the stair and the ways in free', () => {
  const free = ['smith', 'noodles', 'tea', 'tailor', 'smith-keeper', 'noodles-keeper', 'tea-keeper', 'tailor-keeper', 'stair', 'from market', 'rise', 'start', 'stop'].map((id) => ({ id, at: card.spots[id]!.at }));
  for (const [who, p] of [...people.stands.map((s) => [s.id, s.at] as const), ...people.rounds.flatMap((r) => r.along.map((q) => [r.id, q] as const))]) for (const { id, at } of free) if (Math.abs(at.y - p.y) < 2) expect(Math.hypot(at.x - p.x, at.z - p.z), `${who} at ${id}`).toBeGreaterThan(id === 'stair' || id === 'from market' ? 1.5 : 1.2);
});
test('where he comes out at the travel stop nothing stands before him, nor where its post is set up', () => {
  const { at, facing: a } = card.spots.stop!, on = (ahead: number, right: number) => ({ x: at.x + Math.sin(a) * ahead - Math.cos(a) * right, y: at.y, z: at.z + Math.cos(a) * ahead + Math.sin(a) * right });
  for (const ahead of [0, 1, 2, 3]) expect(room(on(ahead, 0)), `${ahead} m ahead`).toBeGreaterThan(.8); expect(room(on(0, 1.2)), 'the post').toBeGreaterThan(.6);
});
