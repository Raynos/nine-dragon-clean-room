// The side stories he can begin stand on the map of the city. (Until 24 December 2026 nine were open to a new player of level 3, and nothing told him of one.)
import { expect, it } from 'vitest';
import { middle, SHEETS, talesOf } from '../../src/mmo/hud/city-map';
import type { City, Quest } from '../../src/mmo/state';

const story = (more: Partial<Quest>): Quest => ({ id: 'q', name: 'A story', kind: 'side', state: 'new', lines: [], ...more });
const city = { find: () => 'night-market' } as unknown as City, red = SHEETS['red-door']!;
it('finds its district by where the giver stands', () => { expect(talesOf({ quests: [story({ at: { x: 3, y: 226, z: 90 }, area: red.name })], city })).toEqual([{ name: 'A story', district: 'night-market', at: { x: 3, z: 90 } }]); });
it('or by the name of the district alone, and stands beside its middle then, where the main quest may have its sign', () => { expect(talesOf({ quests: [story({ area: red.name })], city })).toEqual([{ name: 'A story', district: 'red-door', at: { x: middle(red).x + 16, z: middle(red).z } }]); });
it('leaves out what he has begun, what waits, contracts, and what lies nowhere', () => {
  expect(talesOf({ quests: [story({ area: red.name, state: 'running' }), story({ area: red.name, state: 'later' }), story({ area: red.name, state: 'done' }), story({ area: red.name, kind: 'contract' }), story({ area: 'Nowhere' }), story({})], city })).toEqual([]);
});
