// Who once kept a book of odds has written down the strong ones too: with it in his pocket every elite of the city that he has not beaten yet stands on
// his map, in all districts he has been told of. In the district he is in, the camps' own marks do that (src/zone/grounds.ts).
import type { Mark } from '../../mmo/state';
import type { Part } from '../open';
import { eliteOf, type Ground } from '../grounds';
import jobsPart from '../parts/jobs';
import { owns } from '../stories/pays';

/** (one whose ground changes with the story gives it when asked: `zoneNow`) */
const files = import.meta.glob<{ zone?: Ground; zoneNow?: () => Ground }>('../../districts/*/zone.ts'), /** s between two looks */ EVERY = 1.5;
/** the camps with an elite he has never beaten, in districts he may be told of */
export const unbeaten = (all: readonly Ground[], bands: Readonly<Record<string, number>>, told: (district: string) => boolean): Mark[] =>
  all.filter((g) => told(g.id)).flatMap((g) => g.camps.filter((c) => !bands[`${c.id}.strong`] && c.bands.some((b) => b.some(eliteOf))).map((c): Mark => ({ id: `${c.id}/unbeaten`, kind: 'elite', at: c.mark, name: `${c.name}, not beaten yet`, level: c.level, over: null })));
export default {
  id: 'unbeaten', places: ['city'],
  async begin({ mmo, visit }) {
    const { CARDS } = await import('../city/district'), { knows } = await import('../city/known'), done = (id: string): boolean => visit.quests.done(id); let all: readonly Ground[] | null = null, asked = false, t = EVERY, was = '';
    return {
      tick(dt) {
        if ((t += dt) < EVERY) return; t = 0; if (!owns(visit.quests, 'chaus-book')) return;
        if (!asked) { asked = true; void Promise.all(Object.values(files).map((f) => f())).then((x) => { all = x.flatMap((m) => m.zone ?? m.zoneNow?.() ?? []); }); } if (!all) return;
        const here = new Set(mmo.marks.map((m) => m.id)), marks = unbeaten(all, visit.file.hero.get(jobsPart).bands, (d) => !!CARDS.find((c) => c.id === d)?.open && knows(d, done)).filter((m) => !here.has(m.id.replace('/unbeaten', '')));
        const now = marks.map((m) => m.id).join(); if (now !== was) mmo.pin('unbeaten', marks); was = now;
      },
      end() { mmo.pin('unbeaten', []); },
    };
  },
} satisfies Part;
