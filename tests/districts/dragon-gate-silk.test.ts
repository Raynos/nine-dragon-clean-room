import { expect, it } from 'vitest';
import { keepSilk, keeperIn, type Keeper, type Silk } from '../../src/zone/neighbourhood/dragon-gate/silk';

it('carries each silk to the right market even while the district is being replaced', () => {
  const home = {}, away = {};
  function stall(): Keeper {
    const brought = new Set<Silk>();
    return {
      available: k => !brought.has(k),
      take: k => { brought.add(k); },
      hook: k => brought.has(k) ? { at: { x: 1, y: 253, z: 110 }, yaw: .6 } : null,
    };
  }
  const old = keepSilk(home, stall());
  const newMarket = stall(), stop = keepSilk(home, newMarket), other = keepSilk(away, stall());
  old();
  keeperIn(home)!.take('jade');
  expect(newMarket.hook('jade')?.at.y).toBe(253);
  expect(keeperIn(home)!.available('jade')).toBe(false);
  expect(keeperIn(home)!.available('red')).toBe(true);
  expect(keeperIn(away)!.hook('jade')).toBeNull();
  stop();
  expect(keeperIn(home)).toBeUndefined();
  expect(keeperIn(away)).toBeDefined();
  other();
  expect(keeperIn(away)).toBeUndefined();
});
