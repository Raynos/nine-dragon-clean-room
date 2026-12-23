// Madam Rain (src/one/m4/rain.ts) for hands that fight as an ordinary player does, and for hands that know only one button. The mission round her: the-show.test.ts, and by keys
// tools/walks/the-show.mjs.
import { describe, expect, it } from 'vitest';
import { rains } from './m4-bare';
import { masher, ordinary } from './m4-player';

describe('Madam Rain', () => {
  it('is beaten by an ordinary player in about a minute, most of them the first time', async () => {
    const all = []; for (let s = 1; s <= 8; s++) all.push(await rains(ordinary(), s)); console.log('ordinary', JSON.stringify(all)); const won = all.filter((a) => a.won).map((a) => a.t).sort((a, b) => a - b);
    expect(won.length).toBeGreaterThanOrEqual(6); expect(won[won.length >> 1]).toBeGreaterThan(45); expect(won[won.length >> 1]).toBeLessThan(100);
  }, 200_000);
  it('is not beaten by one button, pressed over and over', async () => { const all = []; for (let s = 1; s <= 3; s++) all.push(await rains(masher, s, 120)); console.log('masher', JSON.stringify(all)); expect(all.filter((a) => a.won)).toEqual([]); }, 200_000);
});
