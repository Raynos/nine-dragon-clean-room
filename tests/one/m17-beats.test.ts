// The seventeenth mission's list of beats against the real story file: it opens at every beat, as ?m=17&at= does, and goes through from the first to the last.
import { expect, it } from 'vitest';
import { mission } from '../../src/one/m17';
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
  expect(run.over).toBe(true); expect(visit.quests.done('m17')).toBe(true);
});
