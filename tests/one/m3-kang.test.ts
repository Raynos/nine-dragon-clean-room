// Kang's rules (src/one/m3/kang.ts): what a cut, a dash and an empty breath cost, when he begins, and when he says what to do.
import movesPart from '../../src/zone/parts/moves';
import { School } from '../../src/moves/school';
import { expect, it } from 'vitest';
import { every, fights, near, stands } from './kang-stair';

let breath = false;
it('says "Feet first." after the second throw, shows then what to do, and begins', async () => {
  const seen: string[] = []; const r = await fights((s) => { near(s, 2); if (s.d < 2.6 && s.n % 60 === 0) s.hand.tap('attack'); }, { cap: 12, each: (k) => { const is = `${k.thrown} ${k.hints}`; if (seen.at(-1) !== is) seen.push(is); } });
  expect(r.cues).toEqual(['again']); expect(seen.slice(0, 3)).toEqual(['0 false', '1 false', '2 true']);
}, 60_000);
it('the same hands without the Stop do not move him either', async () => { const r = await fights(stands(0.35), { knows: false, cap: 60 }); expect(r.heel).toBe(0); expect(r.is).not.toBe('done'); }, 60_000);
it('whoever comes on foot through the city beats him too: there the school has set what he knows before', async () => {
  const school = new School(movesPart.fresh()); expect(school.does('stop')).toBe(false); const r = await fights(stands(0.35), { school }); expect(r.is).toBe('done'); expect(r.back).toBe(true);
  // (it was only lent: he learns it where the story says, and on a loss it is taken back as well)
  expect(school.does('stop')).toBe(false); const lost = await fights(() => {}, { school, cap: 5 }); expect(lost.is).not.toBe('done'); expect(lost.back).toBe(true); school.step('m3', 'one-step'); expect(school.does('stop')).toBe(true);
}, 60_000);
it('a cut costs six steps, and a dash twelve', async () => {
  const c = await fights((s) => { near(s, 2); if (s.n > 40 && s.n < 60) every(s, 10, 'attack'); if (s.n > 60) s.hand.move.y = 0; }, { cap: 3 }), d = await fights((s) => { if (s.n < 45) near(s, 1.9); else if (s.n < 60) { s.hand.move.y = 1; if (s.n === 46) s.hand.tap('dodge'); } }, { cap: 4 });
  console.log('STAIRS', c.low.toFixed(2), d.low.toFixed(2)); expect(c.low).toBeGreaterThan(4.8); expect(c.low).toBeLessThan(6.2); expect(d.low).toBeGreaterThan(6.8); expect(d.low).toBeLessThan(8.6);
}, 60_000);
it('he breathes in and there is nothing in it: whoever moves then goes down the stair', async () => {
  const stood = stands(0.35); let moved = 0;
  const r = await fights((s) => { stood(s); if (s.hand.now > 0 && breath && !moved++) { s.hand.release('parry'); s.hand.move.x = 1; s.hand.tap('dodge'); } }, { cap: 90, each: (k) => { breath = k.f.act?.tell.attack.feint === true; } });
  expect(moved).toBeGreaterThan(0); expect(r.is).toBe('done'); expect(r.throws).toBeGreaterThan((await fights(stands(0.35))).throws);
}, 60_000);
it('nobody has to find out that nothing works: he begins by himself, and at once after a retry', async () => {
  const idle = await fights((s) => near(s, 2.2), { cap: 30 }); expect(idle.began).toBeGreaterThan(15); expect(idle.began).toBeLessThan(25); expect(idle.hurts).toBeGreaterThan(0);
  const again = await fights((s) => near(s, 2.2), { cap: 6, tries: 1 }); expect(again.began).toBeLessThan(0.1); expect(again.hurts).toBeGreaterThan(0);
}, 60_000);
