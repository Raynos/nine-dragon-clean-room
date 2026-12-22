// Names on the big city's maps: at every way out of a district stands where it leads. Pale: closed as yet, for the district behind it is not
// open (src/zone/city/edge.ts). Only those near him, so that the map stays clear.
import type { Mark } from '../../mmo/state';
import type { Part } from '../open';

/** m, and s between two looks */
const NEAR = 160, EVERY = 1;
export default {
  id: 'signposts', places: ['city'],
  async begin({ game, mmo, visit }) {
    const { CARDS, away } = await import('../city/district'), { closed, locked } = await import('../city/edge'), done = (id: string): boolean => visit.quests.done(id), shut = new Set([...closed(CARDS, done), ...CARDS.flatMap((c) => (c.ways ?? []).filter((w) => locked(w, done)))]), of = new Map(CARDS.map((c) => [c.id, c.name])); let t = EVERY, was = '';
    return {
      tick(dt) {
        if ((t += dt) < EVERY) return; t = 0;
        const marks: Mark[] = CARDS.filter((c) => away(game.hero.pos, c.box) < NEAR).flatMap((c) => (c.ways ?? []).flatMap((w, i) => { const name = of.get(w.to); return name ? [{ id: `${c.id}/way ${i}`, kind: 'door' as const, at: w.at, name, over: null, done: shut.has(w) }] : []; }));
        const now = marks.map((m) => m.id).join(); if (now !== was) mmo.pin('signposts', marks); was = now;
      },
      end() { mmo.pin('signposts', []); },
    };
  },
} satisfies Part;
