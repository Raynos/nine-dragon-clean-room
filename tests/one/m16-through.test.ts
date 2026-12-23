// Mission 16 in one go, from the first roof to the ledge he looks back from, on the page's own runner and with every beat's real code. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import { mission } from '../../src/one/m16';
import { thinks16 } from './m16-player';
import { through } from './m10-walks';

it('goes from the first roof to the look back in one go', { timeout: 170_000 }, async () => {
  const r = await through(mission, 16, { thinks: thinks16, keys: true });
  const text = `THROUGH ${JSON.stringify(r.took)} tries ${JSON.stringify(r.tries)}`; console.log(text); expect(r.over, text).toBe(true); expect(r.order).toEqual(mission.beats.map((b) => b.id)); expect(r.done).toBe(true);
});
