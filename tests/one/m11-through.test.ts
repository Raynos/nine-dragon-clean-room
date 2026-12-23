// Mission 11 in one go, from the lamp in the dark to the warm wall, on the page's own runner and with every beat's real code: he goes by the flame, fights the pump
// pit, the droppers, the lamp breakers and the iron door with the keys, and ties the four ropes down the shaft. No beat is skipped. How it looks, this doesn't say.
import { expect, it } from 'vitest';
import { mission } from '../../src/one/m11';
import { through } from './m10-walks';
import { thinks11 } from './m11-player';
import { noCanvas } from './no-canvas';

noCanvas(); { const d = document as unknown as { body?: unknown; createElement: (t: string) => object }, made = d.createElement; d.body ??= { append() {} }; d.createElement = (t) => Object.assign(made(t), { remove() {} }); }
it('goes from the lamp in the dark to the warm wall in one go', { timeout: 170_000 }, async () => {
  const r = await through(mission, 11, { thinks: thinks11, keys: true });
  const text = `THROUGH ${JSON.stringify(r.took)} tries ${JSON.stringify(r.tries)}`; console.log(text); expect(r.over, text).toBe(true); expect(r.order).toEqual(mission.beats.map((b) => b.id)); expect(r.done).toBe(true);
});
