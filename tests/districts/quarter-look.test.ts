import { expect, test, vi } from 'vitest';
import { Mesh } from 'three/webgpu';
import { QUARTER } from '../../src/districts/lantern-hoist/plan';
import { edge } from '../../src/districts/lantern-hoist/shapes';
import { zone } from '../../src/districts/lantern-hoist/zone';
import { lookOf } from '../../src/districts/quarter-look';
import { openWestMarket } from '../../src/look/catalogue/west-market';

vi.mock('../../src/zone/city/shapes', () => ({ shapesOf: async () => ({ prints: [] }) }));
vi.mock('../../src/look/catalogue/west-market', async (all) => ({
  ...await all<typeof import('../../src/look/catalogue/west-market')>(),
  openWestMarket: vi.fn(async () => ({ put: vi.fn(), mesh: () => new Mesh() })),
}));

test('the hoist has no market to fetch or draw on the way down, a single bench still brings it', async () => {
  const bare = await lookOf(zone.id, QUARTER, edge, zone)();
  expect(bare.things).toHaveLength(0);
  expect(openWestMarket).not.toHaveBeenCalled();
  const bench = await lookOf(zone.id, { ...QUARTER, benches: [[0, 0, 0]] }, edge, zone)();
  expect(bench.things).toHaveLength(1);
  expect(openWestMarket).toHaveBeenCalledOnce();
});
