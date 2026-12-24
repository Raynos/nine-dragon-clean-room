// Mission 1, One Hand, with every fight lost once on purpose, and then won, and the page opened again in the middle: the walk is tools/walks/one-hand.mjs, the losing tools/zone/loses.mjs.
import { loses } from '../zone/loses.mjs';
import * as walk from './one-hand.mjs';
export const { brings } = walk;
const beat = (w) => w.p.evaluate(() => { const o = window.one; return { beat: o?.visit?.file.mine.live.get('beat')?.at.m1 ?? null, step: o?.visit?.quests.step('m1')?.id ?? null, plays: !!o?.playing }; });
const again = ['again', 150, async (w) => {
  await w.wait(2500); const was = await beat(w); if (!(await w.open('?city=city'))) return; let s = await beat(w); for (const end = Date.now() + 60_000; Date.now() < end && !(s.plays && s.beat);) { await w.wait(500); s = await beat(w); }
  w.check('the page is opened again, and he goes on where he was', s.plays && !!s.beat && s.beat === was.beat && s.step === was.step, `${JSON.stringify(was)} then ${JSON.stringify(s)} ${w.text(await w.is())}`);
}];
const at = walk.default.findIndex(([name]) => name === 'ten to fight');
export default loses([...walk.default.slice(0, at + 1), again, ...walk.default.slice(at + 1)], { id: 'm1', hands: 'tests/one/m1-keys.ts', plays: 'plays' });
