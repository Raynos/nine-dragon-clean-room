// After the theatre has fallen nobody stays in the room over it: a save may still say that he stood there last.
import { expect, it } from 'vitest';
import { GROUND } from '../../src/rooms/ground';
import { GROUND as STAIR } from '../../src/rooms/stair-room';
import home from '../../src/zone/open/home';
import type { Zone } from '../../src/zone/open';

it('sends him to the room on the stair once, and leaves that one alone', async () => {
  const went: string[] = [], o = { ground: GROUND, visit: { quests: { done: (id: string) => id === GROUND.home!.moved!.after } }, goes: (place: string, spot?: string) => { went.push(`${place} ${spot}`); } } as unknown as Zone;
  const runs = await home.begin(o); expect(went).toEqual([]); for (let i = 0; i < 3; i++) (runs as { tick(dt: number): void }).tick(1 / 60);
  expect(went).toEqual([`${STAIR.id} in`]); expect(STAIR.spots!.in).toBeDefined(); expect(STAIR.home!.moved).toBeUndefined();
});
