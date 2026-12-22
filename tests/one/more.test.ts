// The counter in the corner of the mission page: which counts are figures on its wheels.
import { describe, expect, it } from 'vitest';
import { wheels } from '../../pages/one/more';

describe('the counter in the corner', () => {
  it('turns a number of up to three digits into its three wheels', () => { expect(wheels('611')).toEqual([6, 1, 1]); expect(wheels('7')).toEqual([0, 0, 7]); expect(wheels('0')).toEqual([0, 0, 0]); });
  it('leaves everything else in words', () => { for (const n of ['1000', 'Kang 212', '', '-3', '4.5', ' 12']) expect(wheels(n)).toBeNull(); });
});
