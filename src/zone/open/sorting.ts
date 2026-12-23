// Post of a place that he sorts against the clock (Ground.sorting; the rules: src/life/sorting.ts): the lens stands straight before nine boxes, the letter that is next leans under them, and it goes
// into the box with the same drawing. Best time and medals lie in the save beside the races'. A blow ends it, and so does half a minute without a letter.
// Where the boxes hang and what it is called is the place's own data; what draws and hears it is loaded only there.
import type { SortingAt } from '../../life/sorting';
import type { Mark } from '../../mmo/state';
import type { Offer, Part } from '../open';

export interface AtBoxes { readonly on: boolean; offer(): Offer | null; pin(): Mark; draw(dt: number): void; end(): void }
export default {
  id: 'sorting',
  async begin(o) {
    const { sorting } = o.ground; if (!sorting?.length) return; const { boxes } = await import('../../life/sorting-play'), all: AtBoxes[] = [];
    const shows = (): void => { /* (not while he plays: the mark would hang before the boxes) */ o.marks(all.flatMap((x) => (x.on ? [] : [x.pin()]))); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...sorting.map((r: SortingAt) => boxes(o, r, shows))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
