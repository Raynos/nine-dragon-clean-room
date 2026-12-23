// Mission 10 in one go, from the hot floor to the gate that shuts behind him, on the page's own runner and with every beat's real code: he jumps the ladles, fights
// two torch men, Master Lo and all three parts of Zhen with the keys, lowers his sword at the lip and slides. No beat is skipped. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import { mission } from '../../src/one/m10';
import { thinks10 } from './m10-player';
import { through } from './m10-walks';

it('goes from the hot floor to the shut gate in one go', { timeout: 170_000 }, async () => {
  const r = await through(mission, 10, { thinks: thinks10, keys: true });
  const text = `THROUGH ${JSON.stringify(r.took)} tries ${JSON.stringify(r.tries)}`; console.log(text); expect(r.over, text).toBe(true); expect(r.order).toEqual(mission.beats.map((b) => b.id)); expect(r.done).toBe(true);
});
