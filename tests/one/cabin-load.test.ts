import { Scene } from 'three/webgpu';
import { expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Cabin, PLACES } from '../../src/one/cabin';
import { passengers } from '../../src/one/crowds';
import { headed, Standing } from '../../src/one/standing';

vi.mock('../../src/one/crowds', () => ({ passengers: vi.fn(async () => ({ stop() {} })) }));
vi.mock('../../src/one/standing', async load => ({ ...(await load<object>()), headed: vi.fn(async () => {}) }));
vi.mock('../../src/yard/parts', () => ({ partsOf: async () => undefined }));

it('shares the arriving carriage and makes its guards in frame-sized pieces before placing them', async () => {
  const game = { scene: new Scene(), extras: new Set(), hero: { pos: { x: 0, y: 0, z: 3.4 } } } as unknown as Game;
  const preparing = vi.spyOn(Standing, 'making');
  const [first, second] = await Promise.all([Cabin.of(game), Cabin.of(game)]);
  try {
    expect(second).toBe(first);
    expect(passengers).toHaveBeenCalledOnce();
    expect(preparing).toHaveBeenCalledTimes(4);
    expect(game.extras.size).toBe(1);
    expect(first.ho).toBe(first.all[0]);
    expect(headed).toHaveBeenCalledTimes(2);
    expect(headed).toHaveBeenCalledWith(first.ho.body, 'ho');
    expect(headed).toHaveBeenCalledWith(first.all[1].body, 'officer', true, false);
    expect(first.all.map(s => [s.pos.x, s.pos.z])).toEqual([PLACES.ho[0], PLACES.sergeant[0], ...PLACES.doors].map(p => [p.x, p.z]));
  } finally { preparing.mockRestore(); first.stop(); }
  expect(game.extras.size).toBe(0);
});
