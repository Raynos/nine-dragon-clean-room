// The heads of the districts on the maps: from his first step into a district on he sees where its head stands, and at what level. Pale: not for him yet.
import type { Mark } from '../../mmo/state';
import type { Part } from '../open';
import wardensPart from '../parts/wardens';
import { WARDENS, comes, fits, levelOf, standsAt, type Known } from '../wardens';

/** s between two looks */
const EVERY = 0.5;
export const pinOf = (w: Known, his: number, beaten: boolean): Mark => ({ id: w.id, kind: 'boss', at: standsAt(w), name: w.name, level: levelOf(w, his), over: null, district: w.district, ...(beaten ? { done: true } : fits(w, his) ? {} : { pale: true }) });
/** Who of them is newly beaten: told large, once, when all is calm again (after a duel there is mostly a talk). `had`: whom he had beaten when he came in, and from then on everybody told; nobody of those is told again */
export function told(had: Set<string>, heads: readonly string[], calm: boolean): Known[] { if (!calm) return []; const all = WARDENS.filter((x) => heads.includes(x.id) && !had.has(x.id)); for (const x of all) had.add(x.id); return all; }
export default {
  id: 'wardens', places: ['city'],
  async begin(o) {
    const { game, haul, mmo, soon, visit } = o, had = new Set(visit.won.heads), { CARDS, whose } = await import('../city/district'), save = visit.file.mine.get(wardensPart); let t = EVERY, was = '', here: string | null = null;
    return {
      tick(dt) {
        if ((t += dt) < EVERY) return; t = 0; here = whose(game.hero.pos, here)?.id ?? null;
        const w = here && WARDENS.find((x) => x.district === here); if (w && !save.seen.includes(w.district)) { save.seen.push(w.district); soon(); }
        for (const x of told(had, visit.won.heads, o.calm)) mmo.note({ type: 'found', word: 'Boss beaten', name: x.name });
        const pins = WARDENS.filter((x) => save.seen.includes(x.district) && comes(x, (m) => visit.quests.behind(m)) && CARDS.some((c) => c.id === x.district && c.open)).map((x) => pinOf(x, haul.level, visit.won.heads.includes(x.id)));
        const now = JSON.stringify(pins); if (now !== was) mmo.pin('wardens', pins); was = now;
      },
      end() { mmo.pin('wardens', []); },
    };
  },
} satisfies Part;
