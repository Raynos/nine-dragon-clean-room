// A script of the city that the server didn't give out at once (503) is asked for again; one that came and is wrong is not.
import { expect, it, vi } from 'vitest';
import { comes } from '../../src/zone/comes';

const lost = new TypeError('Failed to fetch dynamically imported module: next/assets/signposts.js'), slept = (): { all: number[]; sleep(ms: number): Promise<void> } => { const all: number[] = []; return { all, sleep: async (ms) => { all.push(ms); } }; };
it('comes at the second or the fourth time of asking', async () => {
  const { all, sleep } = slept(); expect(await comes(vi.fn().mockRejectedValueOnce(lost).mockResolvedValue('signposts'), [1, 2, 3], sleep)).toBe('signposts'); expect(all).toEqual([1]);
  expect(await comes(vi.fn().mockRejectedValueOnce(lost).mockRejectedValueOnce(lost).mockRejectedValueOnce(lost).mockResolvedValue('late'), [1, 2, 3], sleep)).toBe('late'); expect(all).toEqual([1, 1, 2, 3]);
});
it('gives up after that, and asks only once for a script that is wrong itself', async () => {
  const { all, sleep } = slept(), never = vi.fn().mockRejectedValue(lost), wrong = vi.fn().mockRejectedValue(new Error('x is not defined'));
  await expect(comes(never, [1, 2, 3], sleep)).rejects.toBe(lost); expect(never).toHaveBeenCalledTimes(4); await expect(comes(wrong, [1, 2, 3], sleep)).rejects.toThrow('x is not'); expect(wrong).toHaveBeenCalledTimes(1); expect(all).toEqual([1, 2, 3]);
});
