// The next mission begins from the city: where the place says so, with a mark on the map.
import type { Part } from '../open';

const nth = (id: string): number => Number(id.slice(1));
export default {
  id: 'missions',
  begin(o) {
    const at = o.ground.missions; if (!at) return; const { quests } = o.visit;
    const next = quests.book.quests.filter((q) => /^m[1-6]$/.test(q.id)).sort((a, b) => nth(a.id) - nth(b.id)).find((q) => !quests.done(q.id)); if (!next) return;
    o.marks([{ id: 'mission', kind: 'goal', at, name: next.name, level: next.level, rim: true }]); o.offers([{ id: 'mission', at, word: `Begin: ${next.name}`, press: () => o.mission(next.id) }]);
  },
} satisfies Part;
