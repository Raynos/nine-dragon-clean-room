// A door that is only his once he has finished a mission.
import { expect, it } from 'vitest';
import type { Zone } from '../../src/zone/open';
import ways from '../../src/zone/open/ways';

it('offers a way with a mission before it only to whoever has finished that mission', () => {
  const seen = (done: readonly string[]): string[] => {
    let ids: string[] = []; const at = { x: 0, y: 0, z: 0 }, ground = { ways: [{ id: 'street', from: at, name: 'Street', to: 'a' }, { id: 'stair', from: at, name: 'Stair', to: 'b', after: 'one' }] };
    void ways.begin({ ground, visit: { quests: { done: (id: string) => done.includes(id) } }, haul: { level: 1 }, marks: () => undefined, offers: (all: readonly { id: string }[]) => { ids = all.map((x) => x.id); }, goes: () => undefined } as unknown as Zone); return ids;
  };
  expect(seen([])).toEqual(['street']); expect(seen(['two'])).toEqual(['street']); expect(seen(['one'])).toEqual(['street', 'stair']);
});
