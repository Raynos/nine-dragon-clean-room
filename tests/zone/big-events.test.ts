// What all big events share (src/zone/big.ts): when one may come, that it is alone in the street, what the save keeps and what it pays.
import { afterEach, expect, test } from 'vitest';
import { Big, dueIn, type BigEvent, type How, type Staged } from '../../src/zone/big';
import type { Zone } from '../../src/zone/open';
import eventsPart from '../../src/zone/parts/events';
import { street } from '../../src/zone/people';

afterEach(() => { street.event = null; street.soon = null; });
function scene(more: Partial<BigEvent> = {}) {
  const save = eventsPart.fresh(), paid: string[] = [], notes: string[] = [], person = { played: 100 }, now = { calm: true, busy: false, can: true, how: null as How | null, done: false, begun: 0, ended: 0, rests: [] as (How | null)[] };
  const event: BigEvent = { id: 'test', name: 'Test', level: 4, first: 10, again: { won: 600, lost: 1200, left: 60 }, makes: () => Promise.reject(new Error('not asked for')), ...more };
  const staged: Staged = { can: () => now.can, begins() { now.begun++; }, tick: () => now.how, rests(_, been) { now.rests.push(been?.how ?? null); }, leaves: () => 'left', end() { now.ended++; } };
  const o = { get calm() { return now.calm; }, get busy() { return now.busy; }, soon() {}, mmo: { note: (n: { what: string }) => { notes.push(n.what); } }, haul: { level: 5, gives: (_: unknown, from: string, deed: string) => { paid.push(`${from}/${deed}`); } }, visit: { file: { mine: { get: () => save } }, quests: { done: () => now.done }, earner: { person, errand: (kind: string) => { paid.push(kind); return { xp: 1, coins: 1 }; } } } } as unknown as Zone;
  const big = new Big(o, event, staged); return { big, now, save, paid, notes, person, o, event, staged, walk: (secs: number) => { for (let i = 0; i < secs * 10; i++) big.tick(0.1); } };
}
test('it waits its first seconds, and for calm, for an empty street, and for a place he does not see', () => {
  const s = scene(); s.walk(9); expect(s.now.begun).toBe(0); s.now.calm = false; s.walk(5); expect(s.now.begun).toBe(0); s.now.calm = true; s.now.busy = true; s.walk(5); expect(s.now.begun).toBe(0);
  s.now.busy = false; street.event = 'rain'; s.walk(5); expect(s.now.begun).toBe(0); street.event = null; s.now.can = false; s.walk(5); expect(s.now.begun).toBe(0); s.now.can = true; s.walk(2); expect(s.now.begun).toBe(1); expect(street.event).toBe('test'); expect(s.notes).toEqual(['new']);
});
test('nobody below its level sees it, nor before its mission', () => { const low = scene({ level: 6 }); low.walk(30); expect(low.now.begun).toBe(0); const shut = scene({ after: 'm8' }); shut.walk(30); expect(shut.now.begun).toBe(0); shut.now.done = true; shut.walk(2); expect(shut.now.begun).toBe(1); });
test('the first win pays as a side story, the next as an event, and only after its time', () => {
  const s = scene(); s.walk(12); s.now.how = 'won'; s.walk(1); expect(s.paid).toEqual(['side', 'Test/test']); expect(s.save.been['test']).toEqual({ how: 'won', at: 100, won: 1 }); expect(street.event).toBeNull(); expect(s.now.rests.at(-1)).toBe('won');
  s.now.how = null; s.person.played = 699; s.walk(5); expect(s.now.begun).toBe(1); s.person.played = 701; s.walk(5); expect(s.now.begun).toBe(2); s.now.how = 'won'; s.walk(1); expect(s.paid.slice(2)).toEqual(['event', 'Test/test']); expect(s.save.been['test']!.won).toBe(2);
});
test('lost pays nothing and stays, until he puts it right by a job', () => {
  const s = scene(); s.big.mends(); s.walk(12); s.now.how = 'lost'; s.walk(1); expect(s.paid).toEqual([]); expect(s.notes).toEqual(['new', 'failed']); expect(s.save.been['test']!.how).toBe('lost'); s.big.mends(); s.big.mends(); expect(s.paid).toEqual(['job', 'Test/test']); expect(s.save.been['test']).toMatchObject({ how: 'won', won: 0 });
});
test('he leaves in the middle: it ends as it says, once, and the street is free', () => { const s = scene(); s.walk(12); s.big.end(); s.big.end(); expect(s.save.been['test']!.how).toBe('left'); expect(s.now.ended).toBe(1); expect(street.event).toBeNull(); expect(s.paid).toEqual([]); });
test('the save keeps what it knows, and drops what it cannot read', () => {
  expect(eventsPart.read({ been: { a: { how: 'won', at: 5, won: 2 }, b: { how: 'maybe', at: 1 }, c: 7, d: { how: 'lost', at: 'x' } } })).toEqual({ been: { a: { how: 'won', at: 5, won: 2 }, d: { how: 'lost', at: 0, won: 0 } } }); for (const raw of [null, 3, [], { been: [] }]) expect(eventsPart.read(raw).been).toEqual({});
  expect(dueIn({ again: { won: 10, lost: 20, left: 5 } }, null, 0)).toBe(0); expect(dueIn({ again: { won: 10, lost: Infinity, left: 5 } }, { how: 'lost', at: 1, won: 0 }, 1e8)).toBe(Infinity);
});
test('the street is told half a minute ahead, by turns while it cannot begin, and it is taken back', () => {
  const s = scene({ first: 60 }); s.walk(25); expect(street.soon).toBeNull(); s.walk(10); expect(street.soon).toBe('test'); s.now.can = false; s.walk(100); expect(street.soon).toBeNull(); s.walk(90); expect(street.soon).toBe('test');
  s.now.can = true; s.walk(3); expect(street.event).toBe('test'); expect(street.soon).toBeNull(); const t = scene(); street.event = null; t.walk(2); expect(street.soon).toBe('test'); t.big.end(); expect(street.soon).toBeNull();
});
