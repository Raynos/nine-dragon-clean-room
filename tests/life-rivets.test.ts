// The round of the rivets: the bad one is dull, it is never near him, and a wrong mark costs time.
import { expect, test } from 'vitest';
import { REACH, Rivets, WRONG, headAt, medalOf, type RoundAt } from '../src/life/rivets';

const R: RoundAt = { id: 'try', name: 'Try', word: 'Try', start: { x: 0, y: 0, z: 1 }, facing: 0, from: { x: 0, y: 0.5, z: 0 }, to: { x: 9, y: 0.5, z: 0 }, heads: 13, finds: 3, medals: { bronze: 90, silver: 60, gold: 40 } };
test('whoever taps from one end to the other finds all of them', () => {
  for (let seed = 1; seed < 40; seed++) {
    let n = seed * 0.137; const q = new Rivets(R, () => (n = (n * 7.13 + 0.31) % 1)); let steps = 0;
    while (!q.over && steps++ < 200) { const was = q.bad, i = steps % R.heads, heard = q.tap(i); expect(heard === 'dull').toBe(i === was); if (heard === 'dull') { expect(q.mark(i)).toBe(true); if (!q.over) expect(Math.abs(q.bad - i)).toBeGreaterThan(2); } }
    expect(q.found).toBe(3); expect(q.wrong).toBe(0);
  }
});
test('a sound one marked costs seconds, and the same one is still bad', () => { const q = new Rivets(R, () => 0.5), sound = q.bad === 0 ? 1 : 0, bad = q.bad; q.tap(sound); expect(q.mark(sound)).toBe(false); expect(q.t).toBe(WRONG); expect(q.bad).toBe(bad); expect(q.found).toBe(0); });
test('a press taps, as often as he likes, and only holding it marks', () => {
  const q = new Rivets(R, () => 0.5); expect(q.hand(0.02, true, 4)).toBeNull(); /* (still down from the beginning) */ for (let k = 0; k < 4; k++) { expect(q.hand(0.02, false, 4)).toBeNull(); expect(q.hand(0.02, true, 4)).toBe('tap'); }
  const did: string[] = []; for (let t = 0; t < 3; t += 0.02) { const d = q.hand(0.02, true, 4); if (d) did.push(d); } expect(did).toEqual(['mark']);
  q.hand(0.02, false, 4); q.hand(0.02, true, 4); q.hand(0.4, true, 4); for (let t = 0; t < 2; t += 0.02) expect(q.hand(0.02, true, 5)).toBeNull();
});
test('he taps what is before him', () => { const q = new Rivets(R, () => 0.5), h = headAt(R, 6); expect(q.before({ x: h.x + 0.1, y: 0, z: 0.8 })).toBe(6); expect(q.before({ x: 4, y: 0, z: REACH + 0.2 })).toBeNull(); });
test('medals go by time', () => { expect(medalOf(R, 39)).toBe('gold'); expect(medalOf(R, 61)).toBe('bronze'); expect(medalOf(R, 91)).toBeNull(); expect(medalOf(R, undefined)).toBeNull(); });
