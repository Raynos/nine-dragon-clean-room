// Any beat from a save of its own (src/zone/stories/from.ts): how the missions are built and walked, so that one beat that stops hides nothing of the rest.
import { expect, it } from 'vitest';
import { story } from '../../src/zone/book';
import beatPart from '../../src/zone/parts/beat';
import { behind, fromOf, sets } from '../../src/zone/stories/from';
import { City, Visit } from '../../src/zone/visit';

const visit = (): Visit => new Visit(new City(null), null), of = (s: string) => fromOf(new URLSearchParams(s));
it('is asked for in the address, and only together with stories=all', () => {
  expect(of('?city=city&from=m2.king.king')).toBeNull(); expect(of('?stories=all')).toBeNull();
  expect(of('?stories=all&from=m2.king.king&stand=187,285.05,-3.4')).toEqual({ quest: 'm2', step: 'king', beat: 'king', at: { x: 187, y: 285.05, z: -3.4 } }); expect(of('?stories=all&from=m6.eat&stand=1,2')).toEqual({ quest: 'm6', step: 'eat', beat: null, at: null });
});
it('has all missions before it behind him, his own steps up to there, its level, and the beat he is in the middle of', () => {
  const v = visit(), { quests } = v; quests.start('m1'); sets(v, of('?stories=all&from=m6.exchange.exchange&stand=1,2,3')!); const m6 = story().get('m6')!;
  for (const id of ['m1', 'm2', 'm3', 'm4', 'm5']) { expect(quests.done(id), id).toBe(true); expect(quests.on(id), id).toBe(false); }
  expect(quests.step('m6')!.id).toBe('exchange'); expect(quests.live().map((l) => l.quest.id)).toContain('m6'); expect(quests.past('m6', 'roof')).toBe(true); expect(quests.past('m6', 'exchange')).toBe(false); expect(v.earner.person.level).toBeGreaterThanOrEqual(m6.level!);
  expect(v.file.mine.get(beatPart).at).toMatchObject({ m6: 'exchange', 'm6 amid': 'yes' }); expect(v.spot).toMatchObject({ on: 'city', at: { x: 1, y: 2, z: 3 } });
});
it('begins every step of every quest there is, and again over one that is done', () => {
  for (const q of story().quests) for (const s of q.steps) { const v = visit(); sets(v, { quest: q.id, step: s.id, beat: null, at: null }); expect(v.quests.step(q.id)?.id, `${q.id}.${s.id}`).toBe(s.id); }
  const v = visit(); v.quests.save.over.push({ id: 'm2', how: 'done' }); sets(v, { quest: 'm2', step: '', beat: null, at: null }); expect(v.quests.done('m2')).toBe(false); expect(v.quests.step('m2')!.id).toBe('climb');
});
it('says which steps there are to whoever mistypes one', () => { expect(() => sets(visit(), { quest: 'm2', step: 'kings', beat: null, at: null })).toThrow(/climb, tea/); expect(() => sets(visit(), { quest: 'm99', step: '', beat: null, at: null })).toThrow('m99'); });
it('knows the missions before one in their order', () => { expect(behind(story().quests, 'm4')).toEqual(['m1', 'm2', 'm3']); expect(behind(story().quests, 'm1')).toEqual([]); });
