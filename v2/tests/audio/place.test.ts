import { expect, it } from 'vitest';
import { Listener } from '../../src/audio/place';
import { ears } from '../../src/ground/ears';
import { walk } from '../chapter/walk';

it('selects and revisits each district’s bed from the real Stack ground', async () => {
  const { city, phys, game } = await walk('Listen across the Stack');
  const spots = [
    ['dragon-gate-square', 'dragon-gate-square:way-in'],
    ['through-tower-station', 'through-tower-station:dispatch'],
    ['west-market', 'west-market:market-shop'],
    ['eighteen-steps', 'eighteen-steps:fei'],
    ['taiping-ward', 'taiping-ward:battery'],
    ['dragon-vein', 'dragon-vein:return-line'],
  ] as const;
  const hear = new Listener(ears(city), (...args) => phys.cast(...args)?.t ?? null);
  try {
    for (const route of [spots, [...spots].reverse()]) for (const [bed, point] of route) {
      const p = game.at(point), air = hear.tick({ ...p, y: p.y + 1.6 }, 0);
      expect(air.bed, point).toBe(bed);
      expect([air.rain, air.roof, air.beyond], point).toEqual([0, 0, 0]);
      expect(air.echo, point).toBeGreaterThanOrEqual(.1);
    }
  } finally { phys.world.free(); }
}, 15000);
