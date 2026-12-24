// The letter walk (D21): there is floor under all of it, nothing stands in the way of whoever walks there, and the people, the gang and the finds stand free.
import { expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { card } from '../../src/districts/letter-walk/card';
import { people } from '../../src/districts/letter-walk/people';
import { ABOVE } from '../../src/districts/tower-stair/stands';
import { EDGE, FIRST, LAST, ROOM, SLICES, UP, WIDE, on, rails, side, solids } from '../../src/districts/letter-walk/plan';
import { shapes } from '../../src/districts/letter-walk/shapes';
import { zone } from '../../src/districts/letter-walk/zone';
import { pointsOf } from '../../src/zone/works';
import { EDGES } from '../../src/districts/station-road-bridge/plan';
import { solids as foot } from '../../src/districts/new-tower/foot';

// (the tower's foot opens its railing and the two bays only while this is open, and that is for a mission to say)
Object.assign(card, { open: true });
const ALL = solids(), away = (q: Solid, x: number, z: number): number => { const t = 2 * Math.atan2(q.rot?.y ?? 0, q.rot?.w ?? 1), dx = x - q.x, dz = z - q.z; return Math.hypot(Math.max(0, Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) - q.hx), Math.max(0, Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) - q.hz)); };
/** how near the next thing is that would stop him. The tower's own foot counts as well */
const WALLS = [...ALL, ...foot(true, true)].filter((q) => q.tone !== 'floor' && q.y + q.hy > UP + .2 && !q.edge), clear = (x: number, z: number): number => Math.min(...WALLS.map((q) => away(q, x, z)));
const floor = (x: number, z: number): boolean => ALL.some((q) => q.tone === 'floor' && Math.abs(q.y + q.hy - UP) < .001 && away(q, x, z) === 0);

test('there is floor from the west gate to the bridge in the east, and a way of two metres through the middle of it', () => {
  for (const n of SLICES) for (let x = side(n, 2.8)[0]; x <= side(n, 2.8)[1] - (n === FIRST ? 1.2 : 0); x += .4) { const [a, , c] = on(n, x, 2.9); expect(floor(a, c), `${n} ${x}`).toBe(true); expect(clear(a, c), `${n} ${x.toFixed(1)}`).toBeGreaterThan(.95); }
});
test('from the platform before the gate he fits through on to it, once it is open', () => {
  const [bx, , bz] = on(FIRST, -1.2, 2.4), way = [[75.5, 138.6], [75.3, 135.6], [bx, bz]] as const;
  way.slice(1).forEach((b, k) => { const a = way[k]!; for (let i = 0; i <= 20; i++) { const x = a[0] + (b[0] - a[0]) * i / 20, z = a[1] + (b[1] - a[1]) * i / 20; expect(clear(x, z), `leg ${k}, step ${i}`).toBeGreaterThan(.45); } });
});
test('its edge over the drop has a railing all the way, and over each an unseen edge; only where the stair from the market comes up it is open', () => {
  for (const n of SLICES) for (let x = side(n, EDGE)[0] + .1; x < side(n, EDGE)[1] - .1; x += .4) { if (n === FIRST && x > ABOVE[0] - .1 && x < ABOVE[1] + .1) continue; const [a, , c] = on(n, x, EDGE); expect(ALL.some((q) => q.tone === 'wall' && !q.edge && q.hy < 1 && away(q, a, c) === 0), `${n} ${x.toFixed(1)}`).toBe(true); expect(ALL.some((q) => q.edge && away(q, a, c) < .02), `edge ${n} ${x.toFixed(1)}`).toBe(true); }
  // in the east it meets the railing of Station Road's bridge, which begins there as soon as this is open
  const [ex, , ez] = on(LAST, side(LAST, EDGE)[0], EDGE); expect(Math.min(...EDGES.north.PIECES.map((p) => Math.hypot(p.at[0] - ex, p.at[2] - ez)))).toBeLessThan(3);
  expect(rails(FIRST).at(-1)!.length).toBe(3); expect(rails(LAST)[0]!.length).toBe(2);
  // it holds towards the drop, and not towards the walk
  for (const q of ALL.filter((e) => e.edge)) { const t = 2 * Math.atan2(q.rot!.y, q.rot!.w), out = [Math.sin(t) * q.edge!, Math.cos(t) * q.edge!] as const, [x, z] = [q.x + out[0] * .5, q.z + out[1] * .5]; expect(floor(x, z), `edge at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`).toBe(false); expect(floor(q.x - out[0] * .5, q.z - out[1] * .5)).toBe(true); }
});
test('everybody stands on the floor and in nobody\'s way, and the rounds are free', () => {
  const own = (x: number, z: number, r: number, who: string): void => { expect(floor(x, z) || clear(x, z) > 0, who).toBe(true); expect(clear(x, z), who).toBeGreaterThan(r); };
  for (const { id, at, role } of people.stands) if (role !== 'sitter') own(at.x, at.z, .22, id);
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => { const a = along[i]!; for (let k = 0; k <= 30; k++) own(a.x + (b.x - a.x) * k / 30, a.z + (b.z - a.z) * k / 30, .3, `${id} ${i} ${k}`); });
  for (const camp of zone.camps) for (const band of camp.bands) for (const { at } of band) { own(at.x, at.z, .4, camp.id); expect(at.x > camp.box!.min.x && at.x < camp.box!.max.x && at.z > camp.box!.min.z && at.z < camp.box!.max.z).toBe(true); }
});
test('what he looks for and works at can be reached, and lies inside the ground he may walk on', () => {
  const inWalk = (x: number, z: number): boolean => card.walk!.some((b) => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z);
  for (const [name, { at }] of Object.entries(card.spots)) if (!name.endsWith('-keeper')) { expect(clear(at.x, at.z), name).toBeGreaterThan(.33); expect(inWalk(at.x, at.z), name).toBe(true); }
  for (const h of zone.finds!.hidden) { const { x, z } = h.on!.at; expect(clear(x, z), h.id).toBeGreaterThan(.1); expect(inWalk(x, z)).toBe(true); }
  // (from the middle of the walk straight to where he takes the letter, and to where he hands it in: no floor is felt here for tests/zone/camps-reached.test.ts)
  for (const job of zone.jobs) if (job.work) for (const p of pointsOf(job.work)) { const [ax, , az] = SLICES.map((n) => on(n, 0, 2.9)).sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z))[0]!; for (let k = 0; k <= 30; k++) { const x = ax + (p.x - ax) * k / 30, z = az + (p.z - az) * k / 30; expect(clear(x, z), `${job.id}, step ${k}`).toBeGreaterThan(.36); } }
  for (const n of SLICES.slice(0, -2)) for (const z of [.6, WIDE - .6]) { const [x, , c] = on(n, -1.5, z); expect(inWalk(x, c)).toBe(true); }
});
test('the counters stand between him and whoever serves, and the shapes come out of a worker', () => {
  for (const [a, b] of [['tea', 'tea-keeper'], ['letters', 'letters-keeper']] as const) { const p = card.spots[a]!.at, q = card.spots[b]!.at; expect(clear((p.x + q.x) / 2, (p.z + q.z) / 2), a).toBeLessThan(.35); expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(2.4); expect(clear(q.x, q.z), b).toBeGreaterThan(.2); }
  const s = shapes({ phone: false }), flat = JSON.stringify({ lamps: s.lamps, solids: s.ground.solids }); expect(flat).not.toContain('null'); expect(s.look.shapes['letter-walk']!.triangles).toBeGreaterThan(5000); console.log(`letter walk: ${s.look.shapes['letter-walk']!.triangles} triangles, ${s.lamps!.length} lamps`); expect(ROOM).toBe(22);
});
