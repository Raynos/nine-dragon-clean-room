// Houses that are worked out one by one may share nothing that carries (B10a). The broken example: one new joint between two of them, which nobody would notice in the picture.
import { describe, expect, it } from 'vitest';
import { houseOf, shared, split, starred } from '../../tools/fall/split.mjs';

const HOUSES = ['d.block', 'd.low'], piece = (id: string, kind = 'wall') => ({ id, kind }), joint = (a: string, b: string, type = 'cast') => ({ a, b, type });
const city = (more: ReturnType<typeof joint>[] = []) => ({ base: 'rock', seam: ['d.block.1'], pieces: [piece('d.block.0'), piece('d.block.1'), piece('d.low.0'), piece('d.lowest.0'), piece('rock:d.block.0:7', 'ground'), piece('cliff.d', 'ground')], joints: [joint('d.block.0', 'd.block.1'), joint('d.block.0', 'd.low.0', 'none'), joint('d.block.0', 'rock:d.block.0:7'), joint('d.low.0', 'rock:d.block.0:7'), ...more] });

describe('a city taken apart into houses', () => {
  it('gives each house its own pieces and joints, and all the ground', () => {
    const { 'd.block': a, 'd.low': b } = split(city(), HOUSES); expect(a.pieces.map((p) => p.id)).toEqual(['d.block.0', 'd.block.1', 'rock:d.block.0:7', 'cliff.d']); expect(a.joints).toHaveLength(2); expect(a.seam).toEqual(['d.block.1']); expect(b.pieces.map((p) => p.id)).toEqual(['d.low.0', 'rock:d.block.0:7', 'cliff.d']); expect(b.joints).toHaveLength(1); expect(b.seam).toBeUndefined();
    expect(houseOf('d.lowest.0', HOUSES)).toBeNull(); expect(houseOf('rock:d.block.0:7', HOUSES)).toBe('d.block');
  });
  it('refuses a joint written with a star, which the tester would leave out without a word (the broken example: as the Red Door was tried for a day)', () => {
    expect(starred(city())).toEqual(city()); for (const type of ['pin', 'none']) { expect(() => split(city([joint('d.block.1', 'd.block.0.*', type)]), HOUSES)).toThrow(`d.block.1 to d.block.0.* (${type})`); expect(() => starred(city([joint('d.block.*', 'd.block.0', type)]))).toThrow('1 joints are written with a star'); }
  });
  it('refuses as soon as one joint carries from one to the other, and says which', () => {
    expect(shared(city(), HOUSES)).toEqual([]); for (const type of ['cast', 'pin', 'rest', 'bolt']) expect(() => split(city([joint('d.block.1', 'd.low.0', type)]), HOUSES)).toThrow(`d.block.1 to d.low.0 (${type})`);
    // also into something that is neither: a stair or a terrace that would hold the house up
    expect(() => split(city([joint('d.block.1', 'd.lowest.0')]), HOUSES)).toThrow('d.lowest.0'); expect(() => split(city(), ['d.block', 'nobody'])).toThrow('nobody');
  });
});
