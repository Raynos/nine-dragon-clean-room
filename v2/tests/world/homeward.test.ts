// The bug this game must not have: down the hole in the middle, and no way to get up. Walked by the real controller.
import { describe, expect, it } from 'vitest';
import { homeward, SLICE, spread } from './sweep';

const floor = spread('throats-foot', 60).filter((s) => s.pos[1] < 12);
describe('home to the square', () => {
  it('from the Throat’s floor, once the nets are cut', async () => {
    expect((await homeward('fallen', floor.slice(0, 8))).bad).toEqual([]);
  }, 180_000);
  it('from the first slice, and from the nets’ grate, while they hang', async () => {
    const grate = { where: 'the grate', pos: [45, 46, -52] as const };
    expect((await homeward('netsUp', [{ ...grate, pos: [...grate.pos] }, ...SLICE.flatMap((d) => spread(d, 1))])).bad).toEqual([]);
  }, 180_000);
});
