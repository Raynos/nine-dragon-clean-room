import type { BoxCol } from '../../src/core/physics';
import { LOFT } from '../../src/districts/temple-street/loft';
import { Fight } from '../../src/combat/fight';
import { GridNav } from '../../src/foes/nav';
import { Climber } from '../../src/move/climber';
import { rig } from '../bot';
import { Ring } from '../combat/ring';
import { expect, test } from 'vitest';
import { card } from '../../src/districts/temple-street/card';
import { people } from '../../src/districts/temple-street/people';
import { floors } from '../../src/districts/temple-street/floors';
import { LEANS, held } from '../../src/districts/temple-street/rail';
import { shapes } from '../../src/districts/temple-street/shapes';
import { AT, LEDGE, OVER, edge, toCity, toHollow } from '../../src/districts/temple-street/where';
import { zone } from '../../src/districts/temple-street/zone';
import { CARDS, whose } from '../../src/zone/city/district';
import { Edge, closed, shuts } from '../../src/zone/city/edge';

const feet = [...people.stands.map((s) => ({ id: s.id, p: s.at })), ...people.rounds.flatMap((r) => r.along.map((p, i) => ({ id: `${r.id} ${i}`, p })))].map(({ id, p }) => ({ id, ...toHollow(p) }));
test('the rail holds whoever is in the air over it, and lets him go along it, back, and out on his hook', () => {
  for (let s = -29; s < 53; s += 2) for (const y of [0, 1.5, 4]) {
    if (s > OVER.north && s < OVER.south) continue;
    const to = held(toCity(edge(s) - 0.3, y, s))!, at = toHollow(to); expect(at.q, `s ${s}`).toBeCloseTo(edge(s) - LEANS); expect(at.s).toBeCloseTo(s); expect(at.y).toBeCloseTo(y);
    expect(held(to)).toBeNull(); expect(held(toCity(edge(s) - 1.5, y, s))).toBeNull(); expect(held(toCity(edge(s) + 1, y, s))).toBeNull();
  }
});
test('nobody walks through a gate or over the rail', () => { for (const { id, q, s } of feet) { expect(s, id).toBeGreaterThan(LEDGE[0] + 1.2); expect(s, id).toBeLessThan(50.6); expect(q, id).toBeLessThan(edge(s) - 0.6); } });
test('nobody lives in the robbers\' bay', () => { const { min, max } = zone.camps[0]!.box; for (const { p, id } of people.stands.map((v) => ({ id: v.id, p: v.at }))) expect(p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z && (({ q, s }) => q > -8.4 && q < 3 && s > 27.6 && s < 36.2)(toHollow(p)), id).toBe(false); });

test('it is open: every spot is inside, and both ends are shut', () => {
  const mine = CARDS.find((c) => c.id === card.id)!, e = new Edge([mine]); expect(mine.open).toBe(true);
  for (const [k, { at }] of Object.entries(mine.spots)) expect(e.inside(at), k).toBe(true); expect(mine.ways!.map((w) => w.to).sort()).toEqual(['riverside-street', 'temple-stair-low', 'temple-stair-low', 'temple-yard']); expect(closed([mine], () => true)).toEqual([]);
  expect(e.inside(toCity(0, -20, 20))).toBe(false); expect(e.inside(toCity(-3, 0, 70))).toBe(false);
});

/** the ledge with all that is solid on it, over a bare floor, and he on his own feet */
async function feetOn(q: number, s: number) {
  const { ground } = shapes({ phone: false }) as unknown as { ground: { solids: BoxCol[] } }, mid = toCity(-2, 0, -12), solids = ground.solids.map((b) => ({ ...b, x: b.x + AT.x, y: b.y + AT.y, z: b.z + AT.z }));
  const place = await rig([{ x: mid.x, y: mid.y - 0.5, z: mid.z, hx: 40, hy: 0.5, hz: 40 }, ...solids]), hero = new Climber(place, toCity(q, 0.1, s), 0); hero.umbrella = false;
  const r = new Ring(new Fight({ level: 8, seed: 7, place, hero, nav: new GridNav(place.phys, { min: { x: mid.x - 20, y: mid.y - 2, z: mid.z - 20 }, max: { x: mid.x + 20, y: mid.y + 9, z: mid.z + 20 } }) })); r.run(0.1); const here = () => toHollow(r.hero.pos);
  const to = (q1: number, s1: number, secs = 12, each?: () => void): boolean => { const goal = toCity(q1, 0, s1); r.hand.move.y = 1; const there = r.run(secs, () => { const { pos } = r.hero; r.look.yaw = Math.atan2(goal.x - pos.x, goal.z - pos.z) + Math.PI; each?.(); return Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.35; }); r.hand.move.y = 0; return there; };
  return { r, here, to };
}
test('he walks from the hollow through the court to the end of the shelf, into the arcade, and to every find on the ledge', async () => {
  const { to, here } = await feetOn(3.5, 6); for (const [q, s] of [[3.2, -1], [2.6, -9], [2, -14], [2.2, -28.2], [2.4, -17], [-3.4, -17], [-3.4, -14.3], [-2.4, -12.4]] as const) expect(to(q, s), `to ${q}, ${s}: he is at ${JSON.stringify(here())}`).toBe(true);
}, 30000);
test('the street\'s own hold at the rail lets him over the slab, and nowhere beside it', () => {
  for (let s = OVER.north + .3; s < OVER.south - .3; s += .1) for (let q = 3.5; q < 6.6; q += .1) expect(held(toCity(q, 0.1, s)), `${q}, ${s}`).toBeNull();
  for (const s of [LEDGE[0] + .2, OVER.south + .3, -18, 0]) expect(held(toCity(edge(s) - 0.5, 0.1, s)), `${s}`).not.toBeNull();
});
test('over the slab he comes to Lady Sung\'s terrace and back, and beside it the rail holds him', async () => {
  const { to, here } = await feetOn(3, -27.3); expect(to(6.4, -27.3), JSON.stringify(here())).toBe(true); expect(to(2.4, -27.3)).toBe(true);
  for (const s of [-29.3, -18]) { const it = await feetOn(edge(s) - 1, s); it.to(edge(s) + 2, s, 2); expect(it.here().q, `${s}`).toBeLessThan(edge(s) - 0.2); }
}, 30000);
test('a leap at the wall takes him up to the loft, and he comes down again by himself', async () => {
  const up = async (from: number) => { const { r, here, to } = await feetOn(from, -12); let t = 0; if (from > -2) to(-1, -12, 1); r.hand.press('jump'); to(-7, -12, 2.6, () => { if (++t === 24) r.hand.release('jump'); }); r.run(1); return { ...here(), to }; };
  const on = await up(1.4); expect(on.y).toBeGreaterThan(LOFT.y - 0.1); expect(on.q).toBeLessThan(LOFT.front); const { to } = on; expect(to(0.8, -11.6, 6)).toBe(true);
}, 30000);
// (two of three grave robbers had no floor within 4 m on their map and were gone before he saw them, and the third never took a step)
test('every man of a gang has floor on his map, and so has the whole lane between them and him', () => {
  const { ground } = shapes({ phone: false }) as unknown as { ground: { solids: Parameters<typeof shuts>[0][] } }, all = ground.solids.filter((b) => !b.edge).map((b) => { const at = { ...b, x: b.x + AT.x, y: b.y + AT.y, z: b.z + AT.z }; return { of: toHollow(at), ...shuts(at) }; });
  const by = (p: { x: number; y: number; z: number }) => all.filter(({ min, max, on }) => p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y && p.z >= min.z && p.z <= max.z && (!on || on(p.x, p.y, p.z))).map((b) => b.of), shut: unknown[] = [];
  for (const c of zone.camps) for (const f of c.bands.flat()) for (const o of by(f.at)) shut.push([c.id, toHollow(f.at), o]);
  for (let s = 6; s < 50; s += 0.5) for (const o of by(toCity(-2.6, 0.05, s))) shut.push(['lane', s, o]);
  expect(shut).toEqual([]);
});

// (a wedge at the rail was nobody's floor, so Lady Sung's street had it: the quest's road took him for through the gate already, turned him round, and he went to and fro for good)
test('whoever comes down the stair is in Temple Street until he goes over the slab', () => {
  const from = card.ways!.filter((w) => w.to === 'temple-stair-low').map((w) => w.at), over = card.ways!.find((w) => w.to === 'riverside-street')!.at, wrong: string[] = [];
  for (const a of from) for (let k = 0; k <= 1; k += 0.02) for (const side of [-0.6, 0, 0.6]) {
    const dx = over.x - a.x, dz = over.z - a.z, l = Math.hypot(dx, dz), left = (1 - k) * l; if (left < 1) continue;
    const p = { x: a.x + dx * k - (dz / l) * side, y: a.y, z: a.z + dz * k + (dx / l) * side }, is = whose(p, null)?.id; if (is === 'riverside-street' || is === undefined) wrong.push(`${p.x.toFixed(1)}, ${p.z.toFixed(1)}: ${is}`);
  }
  expect(wrong).toEqual([]);
});
// (they knew only the city's own floor, with a gap where the slab lies: the quest's arrow went round by the stair, and he ran to and fro before it)
test('the enemies\' floors know the slab: in the city it lies where the look has it, from the ledge to the terrace', () => {
  const slab = floors().filter((b) => b.tone === 'floor'), h = 2 * Math.atan2(slab[0]!.rot!.y, slab[0]!.rot!.w); expect(slab.length).toBe(1);
  const over = (q: number, s: number): boolean => { const p = toCity(q, 0, s), x = p.x - slab[0]!.x, z = p.z - slab[0]!.z; return Math.abs(x * Math.cos(h) - z * Math.sin(h)) <= slab[0]!.hx + 1e-6 && Math.abs(x * Math.sin(h) + z * Math.cos(h)) <= slab[0]!.hz + 1e-6; };
  for (const s of [OVER.north + 0.1, (OVER.north + OVER.south) / 2, OVER.south - 0.1]) { expect(over(edge(s) + 0.1, s), `at the edge, ${s}`).toBe(true); expect(over(OVER.far[1], s), `at the terrace, ${s}`).toBe(true); } expect(over(5.5, OVER.south + 0.5)).toBe(false);
  expect(slab[0]!.y + slab[0]!.hy).toBeCloseTo(110, 1);
});
