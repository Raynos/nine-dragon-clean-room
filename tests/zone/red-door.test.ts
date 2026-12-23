// Red Door on the city's floors: every spot of its card stands inside it and clear of what was put there by hand, and nobody of its people stands in a
// thing, walks through one, or stands on another's feet.
import { expect, test } from 'vitest';
import { card } from '../../src/districts/red-door/card';
import { spots } from '../../src/districts/red-door/fallen';
import { load } from '../../src/districts/red-door/look';
import { people } from '../../src/districts/red-door/people';
import { MORE, TERRACE_PLAN } from '../../src/districts/red-door/shapes';
import { joinRails } from '../../src/look/street/plan';
import { ALONG } from '../../src/look/street/where';
import { inside, settle } from '../../src/zone/city/district';

const looks = await load(), stands = looks.ground!.solids!;
/** m from a point on the ground to a turned box, 0 inside it */
const off = (x: number, z: number, b: (typeof stands)[number]): number => {
  const a = 2 * Math.atan2(b.rot!.y, b.rot!.w), c = Math.cos(a), s = Math.sin(a), dx = x - b.x, dz = z - b.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.hx), Math.max(0, Math.abs(dx * s + dz * c) - b.hz));
};
const low = stands.filter((b) => b.y - b.hy < 193.6);
test('its spots are inside it and clear of its own things', () => {
  for (const [name, { at }] of Object.entries(card.spots)) {
    expect([name, inside({ ...at, hx: 0, hy: 0, hz: 0 }, card.box)]).toEqual([name, true]);
    if (!name.endsWith('-keeper')) for (const b of low) expect(off(at.x, at.z, b), name).toBeGreaterThan(0.45);
  }
});
test('eight hidden things and three viewpoints, each where he may be and has room to stand, with ids the stair street has not', () => {
  const { views, hidden } = looks.zone!.finds!; expect([views.length, hidden.length]).toEqual([3, 8]);
  for (const { id, on } of [...views, ...hidden]) {
    const { at } = on!; expect(id.startsWith('terrace-'), id).toBe(true); expect(card.walk!.some((w) => inside({ ...at, hx: 0, hy: 0, hz: 0 }, w)), id).toBe(true);
    for (const b of stands) if (b.tone !== 'floor' && b.y - b.hy < at.y + 1.7 && b.y + b.hy > at.y + .1) expect(off(at.x, at.z, b), id).toBeGreaterThan(.35);
  }
});
test('its people have room, and those who walk have a free way', () => {
  people.stands.forEach((p, i) => {
    for (const q of people.stands.slice(i + 1)) expect(Math.hypot(p.at.x - q.at.x, p.at.z - q.at.z), `${p.id} and ${q.id}`).toBeGreaterThan(0.7);
    if (p.role !== 'sitter' && p.role !== 'vendor') for (const b of low) expect(off(p.at.x, p.at.z, b), p.id).toBeGreaterThan(0.2);
  });
  for (const { id, along } of people.rounds) along.slice(1).forEach((b, i) => {
    const a = along[i]!; for (let k = 0; k <= 1; k += 0.05) {
      const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; for (const q of low) expect(off(x, z, q), `${id} at ${i} + ${k.toFixed(2)}`).toBeGreaterThan(0.25);
      for (const p of people.stands) expect(Math.hypot(p.at.x - x, p.at.z - z), `${id} past ${p.id}`).toBeGreaterThan(0.55);
    }
  });
});
test('whoever walks from one end to the other stays in what is open', () => {
  const open = (p: { x: number; y: number; z: number }): boolean => card.walk!.some(({ min, max }) => p.x >= min.x - 0.5 && p.x <= max.x + 0.5 && p.y >= min.y && p.y <= max.y && p.z >= min.z - 0.5 && p.z <= max.z + 0.5);
  for (const [name, { at }] of Object.entries(card.spots)) expect(open(at), name).toBe(true);
  for (const { way } of [TERRACE_PLAN, ...MORE]) way.slice(1).forEach((b, i) => { const a = way[i]!.at; for (let k = 0; k <= 1; k += 0.05) { const p = { x: a[0] + (b.at[0] - a[0]) * k, y: a[1] + (b.at[1] - a[1]) * k, z: a[2] + (b.at[2] - a[2]) * k }; expect(open(p), JSON.stringify(p)).toBe(true); } });
});
test('the tower\'s gang stands in its camp, a stride apart, and out of the way of those who live there', () => {
  const [camp] = looks.zone!.camps, { min, max } = camp!.box;
  for (const band of camp!.bands) band.forEach((f, i) => {
    expect(f.at.x > min.x && f.at.x < max.x && f.at.z > min.z && f.at.z < max.z).toBe(true); for (const g of band.slice(i + 1)) expect(Math.hypot(f.at.x - g.at.x, f.at.z - g.at.z)).toBeGreaterThan(1.2);
    for (const p of [...people.stands.map((q) => q.at), ...people.rounds.flatMap((r) => r.along)]) expect(Math.hypot(f.at.x - p.x, f.at.z - p.z)).toBeGreaterThan(8);
  });
});
test('after its mission the theatre is gone from it, and every spot stands clear of the hill and inside what is open', async () => {
  const { mission, card: then } = card.after!; settle((id) => id === mission); const down = await load().finally(() => { settle(() => false); }), hill = down.ground!.solids!.filter((b) => b.y - b.hy < 193.6 && b.tone !== 'floor');
  expect(down.ground!.solids!.length).not.toBe(stands.length); expect(then.spots!['heap-foot']!.at.x).toBeCloseTo(spots['heap-foot'].at.x, 1); expect(then.spots!['heap-top']!.at.y).toBeCloseTo(spots['heap-top'].at.y, 0);
  for (const [name, { at }] of Object.entries(then.spots!)) { expect([name, then.walk!.some(({ min, max }) => at.x >= min.x - .5 && at.x <= max.x + .5 && at.y >= min.y && at.y <= max.y && at.z >= min.z - .5 && at.z <= max.z + .5)]).toEqual([name, true]); if (!name.startsWith('heap')) for (const b of hill) expect(off(at.x, at.z, b), name).toBeGreaterThan(0.3); }
});
test('every find and every man of its gangs lies in its box, or he is somewhere else there and nothing is offered', () => {
  const { min, max } = card.box, holds = ({ x, y, z }: { x: number; y: number; z: number }): boolean => x > min.x && x < max.x && y > min.y && y < max.y && z > min.z && z < max.z;
  for (const h of looks.zone!.finds!.hidden) expect([h.id, typeof h.on === 'string' || holds(h.on!.at)]).toEqual([h.id, true]);
  for (const c of looks.zone!.camps) for (const f of c.bands.flat()) expect([c.id, holds(f.at)]).toEqual([c.id, true]);
});
test('12 m round where a stair from another district comes out nobody waits for him', () => {
  const stairs = card.ways!.filter((w) => w.to !== 'red-door-behind'); expect(stairs.length).toBe(2);
  for (const { to, at } of stairs) for (const c of looks.zone!.camps) for (const f of c.bands.flat()) for (const k of [0, 1]) expect([c.id, to, Math.hypot(f.at.x + (c.walks?.by.x ?? 0) * k - at.x, f.at.z + (c.walks?.by.z ?? 0) * k - at.z) > 11.8]).toEqual([c.id, to, true]);
});
test('nothing solid, seen or not, stands between the men of a gang, or one of them is out of reach and its contract is never paid', () => {
  const walls = stands.filter((b) => b.tone !== 'floor' && !b.edge && b.y - b.hy < 193 && b.y + b.hy > 193.4);
  for (const c of looks.zone!.camps) for (const band of c.bands) for (const f of band.slice(1)) for (let k = 0; k <= 1; k += .02) { const x = band[0]!.at.x + (f.at.x - band[0]!.at.x) * k, z = band[0]!.at.z + (f.at.z - band[0]!.at.z) * k; for (const b of walls) expect(off(x, z, b), `${c.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(.05); }
});
test('nobody stands behind a shut gate, and its gates face away from him', () => {
  for (const w of card.ways!) for (const { at } of Object.values(card.spots)) expect((at.x - w.at.x) * Math.sin(w.facing) + (at.z - w.at.z) * Math.cos(w.facing) < -1 || Math.hypot(at.x - w.at.x, at.z - w.at.z) > 6, JSON.stringify([w.at, at])).toBe(true);
});
/** the terrace's edge towards the gorge, from rail to rail: how far out from the theatre's wall it runs at `s` metres along it */
const inFrame = (x: number, z: number): readonly [number, number] => { const a = x - ALONG.at[0], b = z - ALONG.at[1]; return [a * ALONG.u[0] + b * ALONG.u[1], a * ALONG.out[0] + b * ALONG.out[1]]; };
const joins = joinRails(TERRACE_PLAN), edge = (s: number): number => Math.min(...[...TERRACE_PLAN.fronts, ...joins].filter((f) => f.kind === 'rail' && f.id !== 'the gap beside it').map((f) => [inFrame(...f.left), inFrame(...f.right)] as const).filter(([a, b]) => s <= Math.max(a[0], b[0]) + .01 && s >= Math.min(a[0], b[0]) - .01).map(([a, b]) => Math.min(a[1], b[1])));
test('nobody walks through a rail: each one along the gorge that is drawn and that the city has not stands there', () => {
  const drawn = [...TERRACE_PLAN.fronts.filter((f) => f.id!.startsWith('kerb')), ...joins]; expect(drawn.length).toBeGreaterThan(8);
  for (const { id, left, right } of drawn) for (let k = 0; k <= 1; k += .1) { const x = left[0] + (right[0] - left[0]) * k, z = left[1] + (right[1] - left[1]) * k; expect(stands.some((b) => b.tone === 'wall' && b.y - b.hy < 192.2 && b.y + b.hy > 193 && off(x, z, b) < .05), `${id} at ${k}`).toBe(true); }
});
test('whoever comes by the map is set down inside the rail with 2 m free all round, and no spot of the terrace lies outside it', () => {
  for (const [name, { at }] of [...Object.entries(card.spots), ['stop, after mission 6', card.after!.card.spots!.stop!] as const]) { const [s, q] = inFrame(at.x, at.z), out = edge(s); if (Number.isFinite(out) && q > 0) expect(out - q, name).toBeGreaterThan(name.startsWith('stop') ? 2 : .3); }
  const { at } = card.spots.stop!; expect(card.walk!.some((w) => inside({ ...at, hx: 0, hy: 0, hz: 0 }, w))).toBe(true); expect(at.y - ALONG.foot).toBeCloseTo(.05, 2);
  for (const b of stands) if (b.y + b.hy > 192.25 && b.y - b.hy < 193.8) expect(off(at.x, at.z, b), JSON.stringify(b)).toBeGreaterThan(2);
  for (const p of people.stands) expect(Math.hypot(p.at.x - at.x, p.at.z - at.z)).toBeGreaterThan(2);
});
