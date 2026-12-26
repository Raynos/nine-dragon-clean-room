// The long run's player (tools/walks/the-chain.mjs) on his way: he stops only for what he will press, and whoever goes round in a circle is noticed.
import { expect, it } from 'vitest';

interface At { x: number; y: number; z: number }
const { MOST, presses, REACH, rounds } = (await import('../../tools/chain/rounds.mjs' as string)) as { MOST: number; REACH: number; presses(s: object, near?: number): string | null; rounds(most?: number): { n: number; round(clock: number): boolean; begins(clock: number): void } };
const cart: At = { x: 78.5, y: 250.1, z: 119.9 }, corner: At = { x: 79, y: 250, z: 119 }, far: At = { x: 160, y: 281, z: 70 };
const at = (here: At, word: string, to: At = corner, goal: At = far): object => ({ ...here, use: word, prompt: null, goal: { at: goal, to } });

it('on his way he stops for nothing that he will not press: food, seats, shops, side jobs, travel stops, games', () => {
  for (const word of ['Go in', 'Eat', 'Eat a bowl of noodles', 'Sit down', 'Talk to the keeper', 'Buy', 'Look at the wares', 'Take the job', 'Travel', 'Play', 'Read', 'Look out', 'Hang here', 'Pick up', 'Search']) for (const near of [REACH, REACH - 0.7]) expect(presses(at(cart, word), near), word).toBeNull();
});
it('but for what takes him on, and at the goal for whatever it is', () => {
  for (const word of ['Open', 'Go to Roof homes', 'Go up', 'Ride up', 'Climb', 'Call the lift', 'Step aboard']) expect(presses(at(cart, word)), word).toBe(word);
  expect(presses(at(cart, 'Eat', corner, corner))).toBe('Eat'); expect(presses(at(cart, 'Go in', corner, corner))).toBe('Go in'); expect(presses({ ...at(cart, ''), use: null, prompt: { press: 'jump', text: 'Jump', hold: 0 } })).toBe('Jump');
});
it('nor at the goal for a telescope or a tailor, unless the step asks for them', () => {
  for (const word of ['Look out', 'Clothes']) { const s = at(cart, word, corner, corner) as { goal: object }; expect(presses(s), word).toBeNull(); expect(presses({ ...s, goal: { ...s.goal, says: 'Be on the ridge by nine. Shing said no' } }), word).toBeNull(); }
  const s = at(cart, 'Clothes', corner, corner) as { goal: object }; expect(presses({ ...s, goal: { ...s.goal, says: 'Put on the grey coat' } })).toBe('Clothes');
});
it('not for a word on another floor, nor far from the arrow', () => { expect(presses(at({ ...cart, y: 256 }, 'Open'))).toBeNull(); expect(presses(at({ ...cart, x: 60 }, 'Open'))).toBeNull(); expect(presses({ ...cart, use: 'Open', prompt: null, goal: null })).toBeNull(); });
it('whoever ends a step for a word ends it only where he would press it', () => { for (const word of ['Eat', 'Open']) for (let d = 0; d < 5; d += 0.1) { const s = at({ ...corner, x: corner.x + d }, word); if (presses(s, REACH - 0.7)) expect(presses(s)).toBe(word); } });
/** the head of the player's loop, with a clock of its own; `body` says how many ms each round waited */
function plays(body: (k: number) => number, most: number): number | null { const turns = rounds(); let clock = 0; for (let k = 0; k < most; k++) { if (turns.round(clock)) return k; if (turns.n) clock += 100; turns.begins(clock); clock += body(k); } return null; }
it('a circle is noticed after fifty rounds, although the loop itself waits a little in each', () => { expect(plays(() => 0, 1000)).toBe(MOST); });
it('and whoever waits now and then goes round in none', () => { expect(plays((k) => (k % 10 ? 0 : 50), 1000)).toBeNull(); expect(plays(() => 16, 1000)).toBeNull(); expect(plays((k) => (k < 100 ? 16 : 0), 1000)).toBe(100 + MOST); });
it('from a ledge, with somebody after him, he climbs up twice and then lets go; a new place or a while later begins anew', async () => {
  interface Ledge extends At { t: number; n: number; up: boolean } const { offLedge } = (await import('../../tools/chain/rounds.mjs' as string)) as { offLedge(last: Ledge | null, s: At, now: number): Ledge };
  let last: Ledge | null = null; const ups: boolean[] = []; for (let k = 0; k < 6; k++) { last = offLedge(last, corner, k * 1000); ups.push(last.up); } expect(ups).toEqual([true, true, false, true, true, false]);
  expect(offLedge(last, far, 6000)).toMatchObject({ n: 0, up: true }); expect(offLedge(last, corner, 60_000)).toMatchObject({ n: 0, up: true });
});

it('says so when the arrow changes its mind twice within a minute, once, and not for two changes far apart', async () => {
  const { minds } = (await import('../../tools/chain/rounds.mjs' as string)) as { minds(within?: number): (by: string, now: number) => string[] | null }, one = minds();
  expect([one('Drowned Market', 0), one('Drowned Market', 20_000), one('Riverside', 30_000), one('', 85_000)]).toEqual([null, null, null, ['Drowned Market', 'Riverside', '']]); expect(one('', 86_000)).toBeNull();
  const slow = minds(); expect([slow('a', 0), slow('b', 1000), slow('c', 70_000), slow('c', 71_000)]).toEqual([null, null, null, null]);
});
it('and when its point lies in the pocket beside Drowned Market, on the way there and on no other', async () => {
  const { inPocket } = (await import('../../tools/chain/rounds.mjs' as string)) as { inPocket(goal: string, p: At): boolean };
  expect(inPocket('Drowned Market', { x: 81, y: 64, z: 111.5 })).toBe(true); expect(inPocket('Drowned Market', { x: 100, y: 64, z: 89.5 })).toBe(false); expect(inPocket('The Foundry', { x: 81, y: 64, z: 111.5 })).toBe(false);
});
