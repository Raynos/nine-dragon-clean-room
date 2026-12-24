// Some steps of the missions are over only with a beat. Their places lie in the air, so that nobody is done with them by strolling past; and while such a beat plays and names no goal of its own, the arrow stood at
// that point over his head. The story names them (`told`), and then there is no arrow. A place that is real is shown as before.
import { expect, it } from 'vitest';
import { Run } from '../../src/zone/stories/run';
import type { Story } from '../../src/zone/stories/story';

const UP = { x: 1, y: 40, z: 2 }, STREET = { x: 3, y: 0, z: 4 }, HIS = { x: 5, y: 0, z: 6 };
const goal = (at: string, to: object | null): unknown => Object.getOwnPropertyDescriptor(Run.prototype, 'goal')!.get!.call({ later: false, step: 'go', quest: { id: 'm9' }, quests: { step: () => ({ id: 'go', text: '', goal: { do: 'go', at } }) }, act: { to: () => to }, cast: { has: () => false }, story: { places: { rail: UP, street: STREET }, told: ['rail'] } });
it('shows no arrow for a place that only a beat ends, unless the beat says where', () => { expect(goal('rail', null)).toBeNull(); expect(goal('rail', HIS)).toBe(HIS); expect(goal('street', null)).toBe(STREET); });
it('every place so named is one of the story', async () => {
  let many = 0; for (const load of Object.values(import.meta.glob<{ story?: Story }>('../../src/one/stories/city/*.ts'))) { const { story } = await load(); for (const n of story?.told ?? []) { many++; expect(story!.places[n], `${story!.quest} ${n}`).toBeTruthy(); } } expect(many).toBeGreaterThan(8);
}, 60_000);
