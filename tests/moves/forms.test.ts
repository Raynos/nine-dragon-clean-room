// The second forms and the finishers. Whichever he can be taught and can wear has to do something: worn, it takes its lesson's
// place, and with nothing behind it he would have lost the lesson and got nothing for it.
import { expect, it } from 'vitest';
import { BOOK, MADE, School } from '../../src/moves/school';
import movesPart from '../../src/zone/parts/moves';
import { BLOW, ground, knowing, man } from './ground';

/** each one: does he do it, knowing this and nothing else? */
const PROOF: Record<string, (ids: string[]) => Promise<boolean>> = {
  /** a charge stops at his blade */
  sink: async (ids) => {
    const charge = { ...BLOW, heavy: true, strike: 'dash' as const, reach: 0.7, speed: 12, far: 6, from: [0, 6] as const }, g = await ground(knowing(...ids)), f = g.put(man([charge]), 0, -2.4);
    g.look.yaw = 0; g.warned(f, 0.3); g.hand.press('parry'); g.run(0.5);
    return g.of('hurt').length === 0;
  },
  /** out of a fall he comes down on them sword first */
  stoop: async (ids) => {
    const g = await ground(knowing(...ids)); g.put(man([{ ...BLOW, from: [9, 10] }]), 0, -1);
    g.hero.teleport({ x: 0, y: 56, z: 0 }); g.run(0.1); g.hand.tap('attack'); g.run(1.2);
    return g.of('drop_strike').length > 0;
  },
};
/** what is wrong with the forms, if these are the ones that are made */
async function wrong(made: ReadonlySet<string>): Promise<string[]> {
  const out: string[] = [];
  for (const f of BOOK.forms) {
    const s = new School(movesPart.fresh(), () => true, BOOK, made), told: string[] = [];
    s.onLearn((e) => told.push(e.move.id));
    if (f.of) s.teach(f.of);
    s.head(f.head); s.catchUp({ past: () => false, done: () => false, heads: [f.head] });
    const worn = f.of ? s.wear(f.of, f.id) === null : s.does(f.id);
    if (s.knows(f.id) || told.includes(f.id) || worn) {
      if (!PROOF[f.id]) out.push(`"${f.id}" can be had, and nothing shows that there is a move behind it`);
      else if (!(await PROOF[f.id]([f.id])) || (await PROOF[f.id]([]))) out.push(`"${f.id}" makes no difference`);
    }
    if (f.of && !s.does(f.of) && !s.does(f.id)) out.push(`with "${f.id}" he has lost "${f.of}"`);
  }
  return out;
}
it('can be had only with a move behind them', async () => { expect(await wrong(MADE)).toEqual([]); }, 30_000);
it('and one without is found out (the pommel, before there was one)', async () => { expect(await wrong(new Set([...MADE, 'short']))).toEqual(['"short" can be had, and nothing shows that there is a move behind it']); }, 30_000);
it('a save that has one in from before gives the lesson back, and the form once it is made', () => {
  const save = movesPart.read({ learned: ['inch', 'short'], worn: { inch: 'short' }, shown: [] }), now = new School(save), then = new School(save, () => true, BOOK, new Set([...MADE, 'short']));
  expect([now.does('inch'), now.does('short'), now.forms('inch').length]).toEqual([true, false, 0]);
  expect([then.does('inch'), then.does('short')]).toEqual([false, true]);
});
