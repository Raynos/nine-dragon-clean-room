// Names on the big city's maps: at every way out of a district stands where it leads. Pale: closed as yet, for the district behind it is not
// open (src/zone/city/edge.ts). Only those near him, so that the map stays clear.
import type { Mark } from '../../mmo/state';
import type { Part } from '../open';

/** m, and s between two looks */
const NEAR = 160, EVERY = 1;
/** The dungeons lie in a district of another name, and their ways in looked like any stair: who had not read of them never knew. Name and level, at the first of the card's `joins` */
const DUNGEONS: Readonly<Record<string, readonly [name: string, level: number]>> = { 'the-drains': ['The Drains', 12], 'golden-carp': ['The Golden Carp', 15], 'last-roof': ['Under the Last Roof', 20] };
export default {
  id: 'signposts', places: ['city'],
  async begin({ game, mmo, visit }) {
    const { CARDS, away } = await import('../city/district'), { closed, locked } = await import('../city/edge'), done = (id: string): boolean => visit.quests.done(id), shut = new Set([...closed(CARDS, done), ...CARDS.flatMap((c) => (c.ways ?? []).filter((w) => locked(w, done)))]), of = new Map(CARDS.map((c) => [c.id, c.name])); let t = EVERY, was = '';
    return {
      tick(dt) {
        if ((t += dt) < EVERY) return; t = 0;
        const marks: Mark[] = CARDS.filter((c) => away(game.hero.pos, c.box) < NEAR).flatMap((c) => (c.ways ?? []).flatMap((w, i) => { const name = of.get(w.to); return name ? [{ id: `${c.id}/way ${i}`, kind: 'door' as const, at: w.at, name, over: null, done: shut.has(w) }] : []; }));
        for (const c of CARDS) { const is = DUNGEONS[c.id], at = c.joins?.[0]?.at; if (is && at && c.open && away(game.hero.pos, c.box) < NEAR) marks.push({ id: `${c.id}/mouth`, kind: 'door', at, name: is[0], level: is[1], over: 2.1 }); }
        const now = marks.map((m) => m.id).join(); if (now !== was) mmo.pin('signposts', marks); was = now;
      },
      end() { mmo.pin('signposts', []); },
    };
  },
} satisfies Part;
