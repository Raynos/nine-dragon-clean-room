// One person with a day (`is` in src/zone/people.ts): at every hour the same one, and never in two places at once. For all districts that have such people.
import { expect, it } from 'vitest';
import type { Ground } from '../../src/zone/grounds';
import { planOf, type People } from '../../src/zone/people';

const at = (x: number) => ({ x, y: 0, z: 0 }), zones = import.meta.glob<{ zone?: Ground }>('../../src/districts/*/zone.ts', { eager: true }), lists = import.meta.glob<{ people?: People }>('../../src/districts/*/people.ts', { eager: true });
it('whoever has the same `is` looks and speaks the same at every hour, and others do not change by it', () => {
  const plain = { stands: [{ id: 'a', at: at(0), facing: 0 }, { id: 'b', at: at(5), facing: 0 }], rounds: [] } satisfies People, day = { ...plain, stands: [...plain.stands, { id: 'c', is: 'ann', at: at(9), facing: 0, hours: [6, 12] as const }, { id: 'd', is: 'ann', at: at(20), facing: 0, hours: [12, 18] as const }, { id: 'e', is: 'ben', at: at(30), facing: 0 }] } satisfies People;
  const [a, b, c, d, e] = planOf(day, 'here').plan.residents, [a0, b0] = planOf(plain, 'here').plan.residents;
  expect([c!.seed, c!.voice]).toEqual([d!.seed, d!.voice]); expect(e!.seed).not.toBe(c!.seed); expect([a!.seed, b!.seed]).toEqual([a0!.seed, b0!.seed]);
});
it('nobody with a day is there twice at one hour', () => {
  const twice: string[] = [];
  for (const [file, { people }] of Object.entries(lists)) for (const is of new Set([...people?.stands ?? [], ...people?.rounds ?? []].flatMap((p) => p.is ?? []))) for (let h = 0; h < 24; h += .5) {
    const there = [...people!.stands, ...people!.rounds].filter((p) => p.is === is && (!p.hours || (p.hours[0] <= p.hours[1] ? h >= p.hours[0] && h < p.hours[1] : h >= p.hours[0] || h < p.hours[1]))); if (there.length > 1) twice.push(`${file}: ${is} at ${h}`);
  }
  expect(twice).toEqual([]);
});
it('whoever a contract sends him to is there at every hour', () => {
  /** every place in what a contract asks for */ const places = (x: unknown): { x: number; y: number; z: number }[] => (!x || typeof x !== 'object' ? [] : 'x' in x && 'y' in x && 'z' in x ? [x as { x: number; y: number; z: number }] : Object.values(x).flatMap(places));
  const gone: string[] = []; let asked = 0;
  for (const [file, { zone }] of Object.entries(zones)) { const people = lists[file.replace('zone.ts', 'people.ts')]?.people; if (!zone?.jobs || !people) continue;
    for (const job of zone.jobs) for (const p of places(job.work)) { const who = people.stands.filter((s) => Math.hypot(s.at.x - p.x, s.at.y - p.y, s.at.z - p.z) < .05); if (!who.length) continue; asked++;
      for (let h = 0; h < 24; h += .5) if (!who.some(({ hours: q }) => !q || (q[0] <= q[1] ? h >= q[0] && h < q[1] : h >= q[0] || h < q[1]))) { gone.push(`${job.id}: ${who.map((s) => s.id).join(', ')} is not there at ${h}`); break; } } }
  expect(gone).toEqual([]); expect(asked).toBeGreaterThan(3);
});
