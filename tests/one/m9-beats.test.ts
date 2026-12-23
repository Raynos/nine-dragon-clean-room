// The ninth mission's list of beats against the real story file: it opens at every beat, as ?m=9&at= does, and goes through from the first to the last. And the
// buttons under the cup: they lie side by side, or nobody could count them.
import { expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { mission } from '../../src/one/m9';
import { places } from '../../src/one/m9/folk';
import { ROOM } from '../../src/one/m9/room';
import { COUNT, strewn } from '../../src/one/m9/staged';
import { Run, type Place, type Playing } from '../../src/one/run';
import { City, Visit } from '../../src/zone/visit';

const opened = async (at?: string) => {
  const visit = new Visit(new City(null), null), playing: Playing = { tick: () => 'done', stop() { /* nothing */ } }, place: Place = { stop() { /* nothing */ } };
  const run = new Run(mission.id, mission.beats, { visit, starts: Object.fromEntries(mission.beats.map((b) => [b.id, () => playing])), places: Object.fromEntries(Object.keys(mission.places).map((p) => [p, async () => place])) });
  run.begin(at); for (let i = 0; i < 8; i++) await Promise.resolve(); return { run, visit };
};
it.each(mission.beats.map((b) => b.id))('opens at %s', async (id) => { const { run } = await opened(id); expect(run.phase).toBe('on'); expect(run.beat.id).toBe(id); });
it('goes through to its end', async () => {
  const { run, visit } = await opened(); for (let i = 0; i < 40 && !run.over; i++) { run.tick(0.1); for (let k = 0; k < 8; k++) await Promise.resolve(); }
  expect(run.over).toBe(true); expect(visit.quests.done('m9')).toBe(true);
});
it('strews as many buttons as it says, and every number left over comes up', () => {
  const left = new Set<number>(); for (let s = 1; s <= 80; s++) { const rng = new Rng(s), n = COUNT.least + Math.floor(rng.next() * (COUNT.more + 1)), all = strewn(n, rng); expect(all).toHaveLength(n); left.add(n % 4); }
  expect(left.size).toBe(4);
});
it('has nobody standing on the floor where they fight, or in the wall', () => { for (const { x, z } of places()) { expect(Math.abs(x) > ROOM.hx || Math.abs(z) > ROOM.hz).toBe(true); expect(Math.abs(x)).toBeLessThan(ROOM.wide - 0.3); expect(Math.abs(z)).toBeLessThan(ROOM.deep - 0.3); } });
