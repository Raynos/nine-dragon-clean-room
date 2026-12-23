// Where to go next, while the next part of the main story is not there yet: after a mission the screen names a goal all the same, never an empty line. It stands
// as the main quest in the tracker and the log, and the way there is found as for every other quest. Which goal, and after what, stands in the districts'
// onward.json: this knows no place by name. Nothing is kept: it goes while he is there, and for good once that part begins.
import { CARDS, whose } from '../city/district';
import type { Part } from '../open';

export interface Onward { /** the quest it follows, and the one that takes its place */ after: string; before: string; /** the district he is sent to, and the spot of it */ to: string; spot: string; name: string; says: string; level: number }
export const ALL = Object.values(import.meta.glob<Onward>('../../../districts/*/onward.json', { eager: true, import: 'default' }));
/** s between two looks */
const EVERY = 0.25;

export default {
  id: 'onward', places: ['city'],
  begin(o) {
    if (o.inside) return; const { game, mmo, visit: { quests } } = o; let t = 0, on: Onward | null = null;
    const shows = (): void => {
      const x = ALL.find((g) => quests.done(g.after) && !quests.on(g.before) && !quests.done(g.before)) ?? null, now = x && whose(game.hero.pos, null)?.id !== x.to ? x : null; if (now === on) return; on = now;
      const at = now && CARDS.find((c) => c.id === now.to)?.spots?.[now.spot]?.at; if (!now || !at) { mmo.log('onward', []); o.marks([]); return; }
      const id = `onward ${now.to}`; mmo.log('onward', [{ id, name: now.name, kind: 'main', state: 'running', area: o.ground.name, lines: [{ text: now.says }], at, level: now.level }]); o.marks([{ id, kind: 'goal', at, name: now.name, rim: true }]);
    };
    shows(); return { tick(dt) { if ((t += dt) >= EVERY) { t = 0; shows(); } }, end() { mmo.log('onward', []); o.marks([]); } };
  },
} satisfies Part;
