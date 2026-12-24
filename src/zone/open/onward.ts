// Where to go next, while the next part of the main story is not there yet: after a mission the screen names a goal all the same, never an empty line. It stands
// as the main quest in the tracker and the log, and the way there is found as for every other quest. Which goal, and after what, stands in the districts'
// onward.json: this knows no place by name. Nothing is kept. While he is there it says what there is to do, for the line is never empty; it goes for good once that part begins.
//
// Several may follow one mission. One with a `job` leads to whoever gives that side quest: it is silent while he is at it, and makes way for the next one when that is done.
// The last one has no job, but something that never runs out (a camp).
import { CARDS, whose } from '../city/district';
import type { Part } from '../open';

export interface Onward { /** the quest it follows, and the one that takes its place: none after the last mission, for the city is free then */ after: string; before?: string; /** the district he is sent to, and the spot of it */ to: string; spot: string; name: string; says: string; /** the same, once he is in that district */ there: string; level: number; /** the side quest that begins at that spot */ job?: string }
export const ALL = Object.values(import.meta.glob<Onward>('../../../districts/*/onward.json', { eager: true, import: 'default' })).sort((a, b) => Number(!a.job) - Number(!b.job) || a.level - b.level);
/** s between two looks */
const EVERY = 0.25;

export default {
  id: 'onward', places: ['city'],
  begin(o) {
    if (o.inside) return; const { game, mmo, visit: { quests } } = o; let t = 0, on: Onward | null = null, was = false;
    /* (a mission is on in his save as soon as the one before is done, also while nobody can play it here yet) */ const begun = (id: string): boolean => !quests.elsewhere(id) && (!!quests.on(id) || quests.done(id));
    const shows = (): void => {
      const x = ALL.find((g) => quests.done(g.after) && !(g.before && begun(g.before)) && !(g.job && (quests.done(g.job) || /* (nobody can take it any more) */ quests.late(g.job)))) ?? null, now = x?.job && quests.on(x.job) ? null : x, there = !!now && whose(game.hero.pos, null)?.id === now.to; if (now === on && there === was) return; on = now; was = there;
      const at = now && CARDS.find((c) => c.id === now.to)?.spots?.[now.spot]?.at; if (!now || !at) { mmo.log('onward', []); o.marks([]); return; }
      const id = `onward ${now.to}`; mmo.log('onward', [{ id, name: now.name, kind: 'main', state: 'running', area: o.ground.name, lines: [{ text: there ? now.there : now.says }], ...(there && !now.job ? {} : { at }), level: now.level }]); o.marks(there && !now.job ? [] : [{ id, kind: 'goal', at, name: now.name, rim: true }]);
    };
    shows(); return { tick(dt) { if ((t += dt) >= EVERY) { t = 0; shows(); } }, end() { mmo.log('onward', []); o.marks([]); } };
  },
} satisfies Part;
