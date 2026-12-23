// Levers that he pulls and lets go again, held for a moment: a brake, a sluice. A place has them where its Ground lists `levers`; what one does is the
// place's own (`game.show`), and so are its words. Nothing is kept: whoever leaves the place finds it as it was.
import type { Part } from '../open';

export default {
  id: 'levers',
  begin(o) {
    const { levers } = o.ground; if (!levers?.length) return; const on = new Set<string>();
    const pulls = (l: (typeof levers)[number]): void => { const to = !on.has(l.id); if (!o.game.show(l.show, to ? 'on' : 'off')) return; if (to) on.add(l.id); else on.delete(l.id); offers(); };
    const offers = (): void => { o.offers(levers.map((l) => ({ id: `lever-${l.id}`, at: l.at, reach: l.reach ?? 1.6, hold: l.hold ?? 1.2, word: on.has(l.id) ? l.off : l.on, shut: 'Not while they\'re after you', press: () => { pulls(l); } }))); };
    offers(); return { end() { for (const l of levers) if (on.has(l.id)) o.game.show(l.show, 'off'); } };
  },
} satisfies Part;
