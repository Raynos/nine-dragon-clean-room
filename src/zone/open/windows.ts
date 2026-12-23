// Dark windows of a district, lit one by one, by hand (src/life/windows.ts). No clock, no pin and no line in the tracker: only how many burn by now,
// said as each one catches. The last one pays, once.
import { Lit, type Windows } from '../../life/windows';
import type { Part } from '../open';
import savePart from '../parts/windows';
import { errand } from '../pay';

const files = import.meta.glob<Windows>('../../districts/*/windows.ts', { import: 'windows' }) as Readonly<Record<string, (() => Promise<Windows>) | undefined>>;
/** s the match takes; m */
const HOLD = 1.1, REACH = 1.5, WAITS = 6;
export default {
  id: 'windows',
  async begin(o) {
    const get = files[`../../districts/${o.place}/windows.ts`]; if (!get) return; const w = await get(), { game, visit, haul, mmo } = o, save = visit.file.mine.get(savePart), kept = save.lit[o.place] ??= [], lit = new Lit(w, kept, (name, how) => game.show(name, how));
    /** he carries somebody: his hands are full */ const laden = (): boolean => !!game.hero.people?.length; let full: boolean | null = null;
    const offers = (): void => { o.offers((full = laden()) ? [] : lit.dark.map((x) => ({ id: `window-${x.id}`, at: x.at, reach: REACH, hold: HOLD, waits: WAITS, word: w.word, press: () => { lights(x); } }))); };
    const lights = (x: (typeof w.all)[number]): void => {
      if (!lit.light(x)) return; game.sound('quest_step', x.at); mmo.note({ type: 'say', text: `${lit.many} of ${w.all.length}` }); offers(); o.soon();
      if (lit.dark.length || save.whole.includes(o.place)) return; save.whole.push(o.place);
      const pay = { xp: errand('job', haul.level).xp * 2, coins: 0 }; visit.earner.take(pay); haul.gives(pay, w.last.name); mmo.note({ type: 'say', text: w.last.text });
    };
    offers(); return { tick(dt) { lit.tick(dt); if (laden() !== full) offers(); } };
  },
} satisfies Part;
