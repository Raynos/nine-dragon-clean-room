// What the chain's player says of the streets that show what he did: tools/chain/streets.mjs
import { expect, it } from 'vitest';
import { Book, story } from '../../src/zone/book';
import { SHUTTER } from '../zone/shutter';
import { endings } from '../zone/stage';
// @ts-expect-error a tool without types
import { asks } from '../../tools/chain/streets.mjs';

type Look = { stands: string[]; unlike: string[] };
const inPage = (visit: unknown): Look | null => (new Function('window', `return ${asks as string}`) as (w: unknown) => Look | null)(visit ? { one: { visit } } : {});
const book = new Book([SHUTTER]);

it('names what stands there, and nothing unlike, however the story ended', () => {
  const all = endings(book, SHUTTER).map((e) => { e.stage.street(); return inPage(e.stage)!; });
  expect(all.length).toBeGreaterThan(1); for (const q of all) { expect(q.unlike).toEqual([]); expect(q.stands.length).toBe(1); expect(q.stands[0]).toMatch(/^yard: /); }
});
it('says it when a street shows something else than his story', () => {
  const { stage } = endings(book, SHUTTER)[0]!; stage.street(); const q = inPage({ quests: stage.quests, streets: { at: () => ['a cat'] } })!;
  expect(q.unlike).toHaveLength(1); expect(q.unlike[0]).toMatch(/^yard: stands a cat, his story asks for /);
});
it('agrees with the game on the real stories, one ending of each side story', () => {
  const real = story(), sides = real.quests.filter((q) => q.kind === 'side' && q.street?.length); expect(sides.length).toBeGreaterThan(3);
  for (const q of sides.slice(0, 8)) { const { stage } = endings(real, q)[0]!; stage.street(); const now = inPage(stage)!; expect(now.unlike, q.name).toEqual([]); expect(now.stands.length, q.name).toBeGreaterThan(0); }
}, 60_000);
it('says nothing where there is no game yet', () => { expect(inPage(null)).toBeNull(); });
