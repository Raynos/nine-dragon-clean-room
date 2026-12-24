// The small work of the streets where nobody fights: whoever has something to do asks him himself (Grounds.askers), so there has to be somebody, and the way between has to be one.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import type { Ground } from '../../src/zone/grounds';
import type { People } from '../../src/zone/people';
import { pointsOf } from '../../src/zone/works';

const zones = import.meta.glob<{ zone?: Ground }>('../../src/districts/*/zone.ts', { eager: true }), folk = import.meta.glob<{ people?: People }>('../../src/districts/*/people.ts', { eager: true });
const streets = Object.entries(zones).flatMap(([path, { zone }]) => (zone && !zone.camps.length && zone.jobs.length && !zone.board ? [{ zone, people: folk[path.replace('zone.ts', 'people.ts')]?.people }] : []));
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
describe.each(streets.map((s) => [s.zone.id, s] as const))('%s', (id, { zone, people }) => {
  it('asks him at people and places that are there, in words that fit a phone', () => {
    const there = [...(people?.stands ?? []).map((p) => p.at), ...(people?.rounds ?? []).flatMap((r) => r.along), ...Object.values(zone.spots ?? {}).map((m) => m.at)]; expect(new Set(zone.jobs.map((j) => j.id)).size).toBe(zone.jobs.length);
    for (const j of zone.jobs) {
      const w = j.work!, all = pointsOf(w); expect(j.id.startsWith(`${id}.`), j.id).toBe(true); expect(w, j.id).toBeTruthy(); expect(j.text.length, j.text).toBeLessThan(42); expect(j.name.length, j.name).toBeLessThan(30);
      for (const p of all) { expect([p.x, p.y, p.z].every(Number.isFinite), j.id).toBe(true); expect(Math.min(...there.map((q) => far(p, q))), `${j.id} at ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`).toBeLessThan(7); }
      // (nobody asks from two metres beside another one who asks)
      for (const o of zone.jobs) if (o !== j) expect(far(o.at, j.at), `${j.id} and ${o.id}`).toBeGreaterThan(2.5);
      if (w.kind === 'bring') expect(far(w.take.at, w.give.at), j.id).toBeGreaterThan(8);
    }
  });
});
