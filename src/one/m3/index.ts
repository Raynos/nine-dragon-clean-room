// What the city's page still takes from a mission: a name for its words, its log and its bed of sounds (pages/one/missions.ts, PLACES). There is no level behind it:
// The Door is played in the city (src/one/stories/city/the-door.ts). A beat for each step of its story, and a place for them, for the runner refuses a mission without (src/one/run.ts).
import type { Mission } from '../../../pages/one/types';
import quest from '../../../story/quests/m3.json';

export const mission: Mission = { id: 'm3', beats: quest.steps.map(({ id }) => ({ id, place: 'stair', step: id })), places: { stair: { open: () => Promise.reject(new Error('The Door is played in the city')) } }, starts: {}, after: 'street-after' };
