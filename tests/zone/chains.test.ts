// The chains of contracts through several districts: every link is there, each knows the next, the last pays a thing with a name, and no contract is taken
// up where another button stands.
import { expect, it } from 'vitest';
import { card as station } from '../../src/districts/first-station/card';
import { parts } from '../../src/districts/first-station/hall';
import { UNIQUE_REWARDS } from '../../src/game/items';
import { Set4 } from '../../src/one/m4/build';
import { CARDS } from '../../src/zone/city/district';
import type { Ground, Job } from '../../src/zone/grounds';
import { knows } from '../../src/zone/city/known';
import { pointsOf } from '../../src/zone/works';

const zones = Object.values(import.meta.glob<{ zone?: Ground }>('../../src/districts/*/zone.ts', { eager: true })).flatMap((m) => (m.zone ? [m.zone] : [])), all = zones.flatMap((z) => z.jobs.map((j) => ({ j, z })));
it('leads from its first link to a thing with a name, through the districts that it says', () => {
  const first = all.filter(({ j }) => j.chain && !j.chain.after); expect(first.length).toBeGreaterThan(0);
  for (const { j, z } of first) {
    const been = [z.id], goes = (at: Job): void => {
      const to = [at.chain!.next ?? []].flat(); if (!to.length) { expect(Object.keys(UNIQUE_REWARDS), `${at.id} pays something`).toContain(at.chain!.reward); return; } expect(at.chain!.says, at.id).toBeTruthy();
      for (const id of to) { const next = all.find((x) => x.j.id === id); expect(next, `${at.id} leads to ${id}`).toBeTruthy(); expect(next!.j.chain!.after).toBe(at.id); /* (whoever wants the same thing knows of the others) */ expect([...(next!.j.chain!.or ?? [])].sort()).toEqual(to.filter((x) => x !== id).sort()); been.push(next!.z.id); goes(next!.j); }
    }; goes(j);
    expect([...new Set(been)].filter((d) => d !== z.id).sort()).toEqual([...(j.chain!.through ?? [])].sort()); for (const d of been) expect(CARDS.some((c) => c.id === d), d).toBe(true);
  }
});
it('can be ended at the warm wall: from the felt floor of the hall to it there is a floor under each step, and nothing in the way', () => {
  const all = parts(true).flatMap((f) => { const s = new Set4(); f(s); return s.solids; }), { at } = station.spots['warm-wall']!; for (let z = -1; z <= at.z + 0.01; z += 0.25) {
    expect(all.some((b) => Math.abs(at.x - b.x) <= b.hx && Math.abs(z - b.z) <= b.hz && Math.abs(b.y + b.hy - at.y) < 0.2), `floor at z ${z}`).toBe(true); expect(all.some((b) => Math.abs(at.x - b.x) < b.hx + 0.35 && Math.abs(z - b.z) < b.hz + 0.35 && Math.abs(at.y + 0.95 - b.y) < b.hy + 0.7), `free at z ${z}`).toBe(false);
  }
});
it('names no district before he has been told of it', () => {
  const before = () => false, after = () => true; for (const { j } of all) for (const d of j.chain?.through ?? []) expect(knows(d, after), d).toBe(true); expect(knows('first-station', before)).toBe(false); expect(knows('red-door', after)).toBe(true);
});
it('has no contract taken up or handed over on the very point of a counter: only one of two buttons there can be pressed', () => {
  const near: string[] = []; for (const { j, z } of all) if (j.work) for (const p of pointsOf(j.work)) for (const name of ['trader', 'noodles', 'smith', 'tea']) { const s = z.spots?.[name]?.at; if (s && Math.hypot(s.x - p.x, s.z - p.z) < 0.8 && Math.abs(s.y - p.y) < 1.5) near.push(`${j.id} at ${name}`); } expect(near).toEqual([]);
});
